import { readFile } from 'node:fs/promises';
import { Client, FileType } from 'basic-ftp';
import { isGeneratedSermonAsset } from './sermon-cleanup-policy';

type Entry = { id: string };
async function main() {
  const { FTP_HOST: host, FTP_USER: user, FTP_PASSWORD: password } = process.env;
  if (!host || !user || !password) throw new Error('FTP credentials are required');
  const entries = JSON.parse(await readFile('public/sermon-data/index.json', 'utf8')) as Entry[];
  const ids = new Set(entries.map((entry) => entry.id));
  if (!ids.size || [...ids].some((id) => !/^\d+$/.test(id))) throw new Error('Invalid archive');
  const client = new Client(30000);
  try {
    await client.access({
      host,
      user,
      password,
      port: 21,
      secure: true,
      secureOptions: { servername: process.env.FTP_TLS_SERVER_NAME || host },
    });
    const root = await client.list();
    if (!root.some((item) => item.name === 'sermon-data' && item.type === FileType.Directory)) return;
    const children = await client.list('sermon-data');
    let removed = 0;
    for (const [folder, ext] of [
      ['scripture', 'json'],
      ['transcripts', 'txt'],
    ] as const) {
      if (!children.some((item) => item.name === folder && item.type === FileType.Directory)) continue;
      const directory = `sermon-data/${folder}`;
      const files = await client.list(directory);
      for (const file of files) {
        if (file.type !== FileType.File || !isGeneratedSermonAsset(file.name, ext, ids)) continue;
        await client.remove(`${directory}/${file.name}`);
        removed++;
        if (removed % 100 === 0) console.log(`Removed ${removed} duplicate sermon data files`);
      }
    }
    console.log(`Removed ${removed} duplicate sermon data files`);
  } finally {
    client.close();
  }
}
main().catch((error: unknown) => {
  console.error('Unable to clean duplicate sermon data:', error instanceof Error ? error.message : 'unknown error');
  process.exitCode = 1;
});
