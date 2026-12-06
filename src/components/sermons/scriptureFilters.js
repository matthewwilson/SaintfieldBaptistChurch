const singleChapterBooks = new Set(['Obadiah', 'Philemon', '2 John', '3 John', 'Jude']);

export function scripturePassages(text) {
  return (text || '').split(';').flatMap((reference) => {
    const match = reference
      .trim()
      .match(/^((?:[1-3]\s+)?[a-z]+(?:\s+[a-z]+)*)(?:\s+(\d+)(?::(\d+))?(?:\s*[-–—]\s*(\d+)(?::(\d+))?)?)?$/i);
    if (!match) return [];

    const [, name, chapter, verse, rangeEnd, endVerse] = match;
    const book = name
      .toLowerCase()
      .replace(/\s+/g, ' ')
      .replace(/^psalm$/, 'psalms')
      .replace(/\b(?!of\b)[a-z]/g, (letter) => letter.toUpperCase());
    const start = singleChapterBooks.has(book) ? 1 : Number(chapter);
    const end = !singleChapterBooks.has(book) && rangeEnd && (!verse || endVerse) ? Number(rangeEnd) : start;
    return [{ book, start, end }];
  });
}

export function scriptureOptions(sermons) {
  const books = new Map();
  for (const { scripture } of sermons) {
    for (const { book, start, end } of scripturePassages(scripture)) {
      if (!books.has(book)) books.set(book, new Set());
      for (let chapter = start; chapter > 0 && chapter <= end && chapter <= 150; chapter++) {
        books.get(book).add(chapter);
      }
    }
  }
  return new Map(
    [...books]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([book, chapters]) => [book, [...chapters].sort((a, b) => a - b)]),
  );
}
