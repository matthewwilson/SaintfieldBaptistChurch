type SermonReference = {
  id: string;
  series?: string | null;
  speaker?: string | null;
  scripture?: string | null;
};

function passages(text: string | null | undefined): { book: string; chapter: string | null }[] {
  if (!text) return [];
  return text.split(';').flatMap((reference) => {
    const match = reference.trim().match(/^((?:[1-3]\s*)?[a-z]+(?:\s+[a-z]+)*)(?:\s+(\d+))?/i);
    return match ? [{ book: match[1].replace(/\s+/g, ' ').toLowerCase(), chapter: match[2] ?? null }] : [];
  });
}

export function relatedSermons<T extends SermonReference>(sermon: T, archive: T[], limit = 3): T[] {
  const candidates = archive.filter((item) => item.id !== sermon.id);
  if (sermon.series?.trim()) {
    const series = sermon.series.trim().toLowerCase();
    return candidates.filter((item) => item.series?.trim().toLowerCase() === series).slice(0, limit);
  }
  const source = passages(sermon.scripture);
  const speaker = sermon.speaker?.trim().toLowerCase();
  return candidates
    .map((item, index) => {
      const references = passages(item.scripture);
      const sameBook = source.some((a) => references.some((b) => a.book === b.book));
      const sameChapter = source.some(
        (a) => a.chapter && references.some((b) => a.book === b.book && a.chapter === b.chapter),
      );
      const sameSpeaker = speaker && item.speaker?.trim().toLowerCase() === speaker;
      return { item, index, score: (sameChapter ? 4 : sameBook ? 2 : 0) + (sameSpeaker ? 1 : 0) };
    })
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .slice(0, limit)
    .map(({ item }) => item);
}
