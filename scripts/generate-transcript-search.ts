import { readFile, rm } from 'node:fs/promises';
import path from 'node:path';
import { sermonPath } from '../src/seo/sermon.js';

type Sermon = { id: string; title: string; transcript: boolean };

async function main() {
  const pagefind = await import('pagefind');
  try {
    const { index, errors } = await pagefind.createIndex();
    if (!index || errors.length) throw new Error(errors.join('\n') || 'Could not create Pagefind index');

    const archive = 'public/sermon-data';
    const sermons = JSON.parse(await readFile(path.join(archive, 'index.json'), 'utf8')) as Sermon[];
    let count = 0;
    for (const sermon of sermons) {
      if (!sermon.transcript) continue;
      const content = await readFile(path.join(archive, 'transcripts', `${sermon.id}.txt`), 'utf8');
      if (!content.trim()) continue;
      const { errors: recordErrors } = await index.addCustomRecord({
        url: sermonPath(sermon),
        content,
        language: 'en',
        meta: { title: sermon.title, sermonId: sermon.id },
        filters: { sermon: [sermon.id] },
      });
      if (recordErrors.length) throw new Error(recordErrors.join('\n'));
      count++;
    }
    const outputPath = 'public/pagefind';
    await rm(outputPath, { recursive: true, force: true });
    const { errors: writeErrors } = await index.writeFiles({ outputPath });
    if (writeErrors.length) throw new Error(writeErrors.join('\n'));
    console.log(`Indexed ${count} sermon transcripts`);
  } finally {
    await pagefind.close();
  }
}

main().catch((error: unknown) => {
  console.error('Transcript index generation failed:', error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
