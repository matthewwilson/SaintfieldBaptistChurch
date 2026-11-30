// Adapted from QuietTime's BibleKit data model and KJV resource, copyright Matthew Wilson.
export type Bible = { books: Book[] };
type Book = { name: string; chapters: Chapter[] };
type Chapter = { number: string; paragraphs: { contents: { type: string; number?: string; text: string }[] }[] };
export type ScriptureVerse = { chapter: number; number: number; text: string };
export type ScripturePassage = { reference: string; verses: ScriptureVerse[] };
export type ScriptureReading = { passages: ScripturePassage[]; unavailable: string[] };

export function resolveScripture(bible: Bible, text: string | null | undefined): ScriptureReading {
  const result: ScriptureReading = { passages: [], unavailable: [] };
  if (!text) return result;
  for (const raw of text.split(';')) {
    const reference = raw.trim();
    if (!reference) continue;
    const singleChapter = bible.books.find(
      (item) => item.name.toLowerCase() === reference.toLowerCase() && item.chapters.length === 1,
    );
    const match = (singleChapter ? `${reference} 1` : reference).match(
      /^(.+?)\s+(\d+)(?::(\d+))?(?:\s*[-–—]\s*(\d+)(?::(\d+))?)?$/,
    );
    if (!match) {
      result.unavailable.push(reference);
      continue;
    }
    const name = match[1].trim().toLowerCase();
    const book = bible.books.find(
      (item) => item.name.toLowerCase() === name || (item.name === 'Psalms' && name === 'psalm'),
    );
    if (!book) {
      result.unavailable.push(reference);
      continue;
    }
    let startChapter = Number(match[2]);
    let startVerse = match[3] ? Number(match[3]) : null;
    let endChapter = match[4] && (!startVerse || match[5]) ? Number(match[4]) : startChapter;
    let endVerse = match[5] ? Number(match[5]) : startVerse && match[4] ? Number(match[4]) : startVerse;
    // References to one-chapter books commonly use "Jude 4-16" for verses.
    if (book.chapters.length === 1 && !startVerse && (startChapter !== 1 || match[4])) {
      startVerse = startChapter;
      endVerse = match[4] ? Number(match[4]) : startVerse;
      startChapter = 1;
      endChapter = 1;
    }
    if (
      startChapter < 1 ||
      endChapter < startChapter ||
      endChapter > book.chapters.length ||
      (startVerse !== null && startVerse < 1) ||
      (endVerse !== null && endVerse < 1)
    ) {
      result.unavailable.push(reference);
      continue;
    }
    const verses: ScriptureVerse[] = [];
    let valid = true;
    for (let number = startChapter; number <= endChapter; number++) {
      const chapter = book.chapters.find((item) => Number(item.number) === number);
      if (!chapter) {
        valid = false;
        break;
      }
      const all = chapter.paragraphs
        .flatMap((paragraph) => paragraph.contents)
        .filter((content) => content.type === 'VERSE' && content.number)
        .map((content) => ({ chapter: number, number: Number(content.number), text: content.text.trim() }));
      const lower = number === startChapter ? (startVerse ?? 1) : 1;
      const upper = number === endChapter ? (endVerse ?? all.length) : all.length;
      if (
        lower > upper ||
        !all.some((verse) => verse.number === lower) ||
        !all.some((verse) => verse.number === upper)
      ) {
        valid = false;
        break;
      }
      verses.push(...all.filter((verse) => verse.number >= lower && verse.number <= upper));
    }
    if (!valid || !verses.length) result.unavailable.push(reference);
    else result.passages.push({ reference, verses });
  }
  return result;
}
