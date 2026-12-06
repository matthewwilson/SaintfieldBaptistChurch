import { safePathSegment } from './site.js';

export const sermonPath = (sermon) => `/sermon/${sermon.id}-${encodeURIComponent(safePathSegment(sermon.title))}.html`;
export const sermonPage = (sermon) => ({
  path: sermonPath(sermon),
  title: sermon.title,
  description: `${sermon.title}${sermon.speaker ? ` by ${sermon.speaker}` : ''}${sermon.scripture ? `, ${sermon.scripture}` : ''}. Watch or listen at Saintfield Baptist Church.`,
  image: sermon.video && sermon.thumbnail ? sermon.thumbnail : undefined,
});
