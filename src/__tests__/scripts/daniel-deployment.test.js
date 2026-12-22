import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildDanielFileState, matchesDeployment, partitionRootState } from '../../../scripts/check-daniel-deployment';

describe('Daniel deployment state', () => {
  it('compares the production files with the last successful deployment', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'daniel-deploy-test-'));
    try {
      await writeFile(path.join(directory, 'index.html'), 'Daniel');
      await mkdir(path.join(directory, 'assets'));
      const bible = path.join(directory, 'assets/kjv.json');
      await writeFile(bible, 'original');
      const original = await buildDanielFileState(directory);
      const state = { data: original };

      expect(matchesDeployment(original)).toBe(false);
      expect(matchesDeployment([...original].reverse(), state)).toBe(true);

      // Generated Scripture changes must trigger a deployment even if the
      // checked-in standalone distribution has not changed.
      await writeFile(bible, 'changed!');
      const updated = await buildDanielFileState(directory);
      expect(matchesDeployment(updated, state)).toBe(false);
      expect(matchesDeployment(original, { data: updated })).toBe(false);

      await writeFile(path.join(directory, 'assets/new.jpg'), 'new');
      expect(matchesDeployment(await buildDanielFileState(directory), { data: updated })).toBe(false);
      await rm(path.join(directory, 'assets/new.jpg'));
      await rm(bible);
      expect(matchesDeployment(await buildDanielFileState(directory), { data: updated })).toBe(false);
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  });

  it('transfers only the Daniel subtree from an existing root deployment', () => {
    const site = [
      { type: 'file', name: 'index.html', hash: 'home', size: 4 },
      { type: 'folder', name: 'sermons' },
      { type: 'folder', name: 'daniel-other' },
    ];
    const rootState = {
      version: '1.0.0',
      data: [
        ...site,
        { type: 'folder', name: 'daniel' },
        { type: 'file', name: 'daniel/index.html', hash: 'study', size: 5 },
        { type: 'folder', name: 'daniel/assets' },
      ],
    };
    const partition = partitionRootState(rootState);
    expect(partition.root.data).toEqual(site);
    expect(partition.daniel.data).toEqual([
      { type: 'file', name: 'index.html', hash: 'study', size: 5 },
      { type: 'folder', name: 'assets' },
    ]);
    expect(partitionRootState(partition.root).daniel.data).toEqual([]);
  });
});
