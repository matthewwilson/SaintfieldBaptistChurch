import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

// Use the same authoritative BibleKit data as the sermon archive.
const bible = JSON.parse(readFileSync('data/bible/kjv.json', 'utf8'));
if (bible.id !== 'kjv' || !Array.isArray(bible.books) || bible.books.length !== 66) {
  throw new Error('The Daniel microsite requires the complete KJV BibleKit dataset');
}

const directory = path.join('microsites', 'daniel', 'public', 'assets');
mkdirSync(directory, { recursive: true });
writeFileSync(path.join(directory, 'kjv.json'), JSON.stringify(bible));
console.log('Generated Daniel KJV Scripture data');
