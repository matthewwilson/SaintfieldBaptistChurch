import { createHash } from 'node:crypto';
import { mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { Client, FileType, FTPError } from 'basic-ftp';

const rootStatePath = '/.sermon-site-deploy-state.json';
const danielStatePath = '/daniel/.daniel-deploy-state.json';

type DeploymentEntry = { type: 'folder'; name: string } | { type: 'file'; name: string; hash: string; size: number };
type DeploymentState = { description: string; version: string; generatedTime: number; data: DeploymentEntry[] };

// Match the SHA-256 file records used by FTP-Deploy-Action@4.1.0.
export async function buildDanielFileState(directory: string): Promise<DeploymentEntry[]> {
  const entries: DeploymentEntry[] = [];
  async function visit(relativeDirectory: string) {
    const children = await readdir(path.join(directory, relativeDirectory), { withFileTypes: true });
    for (const child of children) {
      const name = path.posix.join(relativeDirectory, child.name);
      if (child.isDirectory()) {
        entries.push({ type: 'folder', name });
        await visit(name);
      } else if (child.isFile()) {
        const bytes = await readFile(path.join(directory, name));
        entries.push({
          type: 'file',
          name,
          size: bytes.length,
          hash: createHash('sha256').update(bytes).digest('hex'),
        });
      } else {
        throw new Error(`Unsupported Daniel deployment entry: ${name}`);
      }
    }
  }
  await visit('');
  if (!entries.some((entry) => entry.type === 'file' && entry.name === 'index.html')) {
    throw new Error('Daniel production entry point is missing');
  }
  return entries;
}

export function matchesDeployment(local: DeploymentEntry[], remote?: DeploymentState): boolean {
  if (!remote || local.length !== remote.data.length) return false;
  const deployed = new Map(remote.data.map((entry) => [entry.name, entry]));
  return local.every((entry) => {
    const previous = deployed.get(entry.name);
    return (
      previous?.type === entry.type &&
      (entry.type === 'folder' || (previous.type === 'file' && previous.hash === entry.hash))
    );
  });
}

// Earlier versions tracked Daniel under the root state. Remove those entries
// from the root manifest before excluding Daniel, since the pinned action
// otherwise interprets them as files to delete.
export function partitionRootState(state: DeploymentState) {
  const isDaniel = (entry: DeploymentEntry) => entry.name === 'daniel' || entry.name.startsWith('daniel/');
  return {
    root: { ...state, data: state.data.filter((entry) => !isDaniel(entry)) },
    daniel: {
      ...state,
      data: state.data
        .filter((entry) => entry.name.startsWith('daniel/'))
        .map((entry) => ({ ...entry, name: entry.name.slice('daniel/'.length) })),
    },
  };
}

async function main() {
  const { FTP_HOST: host, FTP_USER: user, FTP_PASSWORD: password, GITHUB_OUTPUT: output } = process.env;
  if (!host || !user || !password || !output) throw new Error('FTP credentials and GITHUB_OUTPUT are required');
  const local = await buildDanielFileState('dist/daniel');
  const tempDirectory = await mkdtemp(path.join(tmpdir(), 'sbc-daniel-deploy-'));
  const tempFile = path.join(tempDirectory, 'state.json');
  const client = new Client(30000);
  async function readState(remotePath: string): Promise<DeploymentState | undefined> {
    try {
      await client.downloadTo(tempFile, remotePath);
    } catch (error) {
      if (error instanceof FTPError && error.code === 550) return undefined;
      throw error;
    }
    const state = JSON.parse(await readFile(tempFile, 'utf8')) as DeploymentState;
    if (state.version !== '1.0.0' || !Array.isArray(state.data))
      throw new Error(`Invalid deployment state: ${remotePath}`);
    return state;
  }
  async function saveState(remotePath: string, state: DeploymentState) {
    await writeFile(tempFile, JSON.stringify(state));
    await client.uploadFrom(tempFile, `${remotePath}.tmp`);
    await client.rename(`${remotePath}.tmp`, remotePath);
  }
  try {
    await client.access({
      host,
      user,
      password,
      port: 21,
      secure: true,
      secureOptions: { servername: process.env.FTP_TLS_SERVER_NAME || host },
    });
    const rootState = await readState(rootStatePath);
    let danielState = await readState(danielStatePath);
    if (rootState) {
      const partition = partitionRootState(rootState);
      if (partition.root.data.length !== rootState.data.length) {
        // Transfer ownership before changing the root state. A retry can
        // safely finish the migration if either state write fails.
        if (
          !danielState &&
          partition.daniel.data.length &&
          (await client.list('/')).some((entry) => entry.name === 'daniel' && entry.type === FileType.Directory)
        ) {
          await saveState(danielStatePath, partition.daniel);
          danielState = partition.daniel;
        }
        await saveState(rootStatePath, partition.root);
        console.log('Moved Daniel entries out of the root deployment state');
      }
    }
    const changed = !matchesDeployment(local, danielState);
    await writeFile(output, `changed=${changed}\n`, { flag: 'a' });
    console.log(changed ? 'Daniel deployment required' : 'Daniel output unchanged; skipping deployment');
  } finally {
    client.close();
    await rm(tempDirectory, { recursive: true, force: true });
  }
}

if (require.main === module) {
  main().catch((error: unknown) => {
    console.error('Unable to check Daniel deployment:', error instanceof Error ? error.message : 'unknown error');
    process.exitCode = 1;
  });
}
