export const e = (s: unknown) =>
  String(s).replace(
    /[&<>"']/g,
    (c) =>
      ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
      })[c] ?? c,
  );
const bookNames = [
  'Genesis',
  'Exodus',
  'Leviticus',
  'Numbers',
  'Deuteronomy',
  'Joshua',
  'Judges',
  'Ruth',
  '1 Samuel',
  '2 Samuel',
  '1 Kings',
  '2 Kings',
  '1 Chronicles',
  '2 Chronicles',
  'Ezra',
  'Nehemiah',
  'Esther',
  'Job',
  'Psalms',
  'Psalm',
  'Proverbs',
  'Ecclesiastes',
  'Song of Solomon',
  'Isaiah',
  'Jeremiah',
  'Lamentations',
  'Ezekiel',
  'Daniel',
  'Hosea',
  'Joel',
  'Amos',
  'Obadiah',
  'Jonah',
  'Micah',
  'Nahum',
  'Habakkuk',
  'Zephaniah',
  'Haggai',
  'Zechariah',
  'Malachi',
  'Matthew',
  'Mark',
  'Luke',
  'John',
  'Acts',
  'Romans',
  '1 Corinthians',
  '2 Corinthians',
  'Galatians',
  'Ephesians',
  'Philippians',
  'Colossians',
  '1 Thessalonians',
  '2 Thessalonians',
  '1 Timothy',
  '2 Timothy',
  'Titus',
  'Philemon',
  'Hebrews',
  'James',
  '1 Peter',
  '2 Peter',
  '1 John',
  '2 John',
  '3 John',
  'Jude',
  'Revelation',
];
const aliases: Record<string, string> = {
  '1 Thess.': '1 Thessalonians',
  '2 Thess.': '2 Thessalonians',
  'Zech.': 'Zechariah',
  'Rev.': 'Revelation',
};
const bookP = [...bookNames, ...Object.keys(aliases)]
  .sort((a, b) => b.length - a.length)
  .map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
  .join('|');
const refP = '\\d{1,3}(?::\\d{1,3})?(?:[–—-]\\d{1,3}(?::\\d{1,3})?)?';
const tailP = '(?:,\\s*' + refP + '(?![\\w]|\\s+[A-Z])|\\s+and\\s+' + refP + '(?![\\w]|\\s+[A-Z]))*';
const explicitRefP = '\\d{1,3}:\\d{1,3}(?:[–—-]\\d{1,3}(?::\\d{1,3})?)?';
const rx = new RegExp(
  '(?<![\\w])(?:(?<book>' +
    bookP +
    ')\\s+(?<full>' +
    refP +
    tailP +
    ')|(?<short>' +
    explicitRefP +
    tailP +
    ')|(?<verse>vv?\\.\\s*\\d{1,3}(?:[–—-]\\d{1,3})?))(?![\\w])',
  'g',
);
export function resolveGroup(book: string, group: string, defaultChapter = 1) {
  let chap = defaultChapter;
  return group
    .split(/,\s*|\s+and\s+/)
    .map((p, i) => {
      const m = p.match(/^(\d+):(\d+)/);
      if (m) {
        chap = Number(m[1]);
        return book + ' ' + p;
      }
      if (i === 0 && /^\d+(?:[–—-]\d+)?$/.test(p)) {
        chap = Number(p.match(/^\d+/)?.[0]);
        return book + ' ' + p;
      }
      return book + ' ' + chap + ':' + p;
    })
    .join('; ');
}
export function linkify(str: string, defaultChapter = 1, defaultBook = 'Daniel') {
  let out = '',
    cursor = 0,
    book = defaultBook,
    chapter = defaultChapter;
  for (const m of str.matchAll(rx)) {
    const g = m.groups ?? {},
      raw = m[0];
    if (g.book) {
      book = aliases[g.book] || g.book;
      chapter = Number(g.full.match(/^\d+/)?.[0]);
    } else if (g.short) {
      // Explicit chapter-and-verse after a named reference in the same clause inherits that book.
      const intervening = str.slice(cursor, m.index);
      if (intervening && !/^\s*[,;]?\s*(?:and\s+|with\s+)?$/i.test(intervening)) book = defaultBook;
      chapter = Number(g.short.match(/^\d+/)?.[0]);
    }
    const ref = g.verse
      ? defaultBook + ' ' + defaultChapter + ':' + g.verse.replace(/^vv?\.\s*/, '')
      : resolveGroup(book, g.full || g.short, chapter);
    out +=
      e(str.slice(cursor, m.index)) +
      '<button type="button" class="ref" data-ref="' +
      e(ref) +
      '" title="Read ' +
      e(ref) +
      ' (KJV)">' +
      e(raw) +
      '</button>';
    cursor = m.index + raw.length;
  }
  return out + e(str.slice(cursor));
}
