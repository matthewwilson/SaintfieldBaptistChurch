import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { type Bible, resolveScripture } from './biblekit';

async function main() {
  const bible = JSON.parse(await readFile('data/bible/kjv.json', 'utf8')) as Bible;
  const sermons = JSON.parse(await readFile('public/sermon-data/index.json', 'utf8')) as {
    id: string;
    scripture: string | null;
  }[];
  const target = 'public/sermon-data/scripture';
  await rm(target, { force: true, recursive: true });
  await mkdir(target, { recursive: true });
  let missing = 0;
  for (const sermon of sermons) {
    if (!/^\d+$/.test(sermon.id)) throw new Error('Invalid sermon ID');
    if (!sermon.scripture) continue;
    const reading = resolveScripture(bible, sermon.scripture);
    if (reading.unavailable.length) missing++;
    await writeFile(path.join(target, `${sermon.id}.json`), JSON.stringify(reading));
  }
  console.log(
    `Generated scripture for ${sermons.length} sermons; ${missing} have references that could not be resolved`,
  );
}
main().catch((error: unknown) => {
  console.error('Scripture generation failed:', error instanceof Error ? error.message : 'unknown error');
  process.exitCode = 1;
});
