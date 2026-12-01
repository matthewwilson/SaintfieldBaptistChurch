export type CatalogueSermon = {
  sermonID: string;
  fullTitle: string;
  preachDate: string | null;
  bibleText: string | null;
  hasVideo: boolean;
  hasAudio: boolean;
  speaker: { displayName: string } | null;
};

export type ServiceType = 'Sunday Morning' | 'Sunday Evening' | 'Bible Study';

export function serviceTypeForEvent(eventType: string | null | undefined): ServiceType | null {
  switch (eventType) {
    case 'Sunday - AM':
      return 'Sunday Morning';
    case 'Sunday - PM':
      return 'Sunday Evening';
    case 'Midweek Service':
    case 'Bible Study':
    case 'Prayer Meeting':
      return 'Bible Study';
    default:
      return null;
  }
}

export type CachedSermon = {
  title: string;
  date: string | null;
  scripture: string | null;
  speaker: string | null;
  series: string | null;
  video: boolean;
  audio: boolean;
};

function normaliseScripture(reference: string | null): string {
  return (reference ?? '')
    .split(';')
    .map((part) => part.trim().toLowerCase())
    .filter(Boolean)
    .sort()
    .join(';');
}

export function shouldFetchDetails(
  item: CatalogueSermon,
  cached: CachedSermon | undefined,
  series: string | null,
  full: boolean,
): boolean {
  if (full || !cached) return true;
  if (
    item.fullTitle !== cached.title ||
    item.preachDate !== cached.date ||
    normaliseScripture(item.bibleText) !== normaliseScripture(cached.scripture) ||
    (item.speaker?.displayName ?? null) !== cached.speaker ||
    series !== cached.series ||
    item.hasVideo !== cached.video ||
    item.hasAudio !== cached.audio
  )
    return true;
  return false;
}
