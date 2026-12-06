import { useEffect, useState } from 'react';
import { sermonPath } from '../../seo/sermon.js';
import { safePathSegment } from '../../seo/site.js';
import { scripturePassages } from './scriptureFilters';

let archivePromise;
let initialArchive;
export function primeArchive(sermons) {
  initialArchive = sermons;
  archivePromise = Promise.resolve(sermons);
}
export function loadArchive() {
  if (!archivePromise) {
    archivePromise = fetch('/sermon-data/index.json')
      .then((response) => {
        if (!response.ok) throw new Error('Archive unavailable');
        return response.json();
      })
      .catch((error) => {
        archivePromise = undefined;
        throw error;
      });
  }
  return archivePromise;
}
export function useArchive() {
  const [state, setState] = useState(() => ({
    sermons: initialArchive || [],
    loading: !initialArchive,
    error: false,
  }));
  useEffect(() => {
    let active = true;
    loadArchive()
      .then((sermons) => {
        if (active) setState({ sermons, loading: false, error: false });
      })
      .catch(() => {
        if (active) setState({ sermons: [], loading: false, error: true });
      });
    return () => {
      active = false;
    };
  }, []);
  return state;
}
export function sermonUrl(sermon) {
  return sermonPath(sermon);
}
export function formatDate(date) {
  if (!date) return 'Date not available';
  return new Date(`${date}T12:00:00Z`).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function matchesFilters(sermon, { speaker, book, chapter, from, to, video }) {
  const scriptureMatches =
    !book ||
    scripturePassages(sermon.scripture).some(
      (passage) => passage.book === book && (!chapter || (chapter >= passage.start && chapter <= passage.end)),
    );
  return (
    (!speaker || sermon.speaker === speaker) &&
    scriptureMatches &&
    (!from || Boolean(sermon.date && sermon.date >= from)) &&
    (!to || Boolean(sermon.date && sermon.date <= to)) &&
    (!video || sermon.video)
  );
}

export function sermonsInSeries(sermons, seriesTitle) {
  if (!seriesTitle) return sermons;
  return sermons.filter(
    (sermon) =>
      sermon.series && safePathSegment(sermon.series).toLowerCase() === safePathSegment(seriesTitle).toLowerCase(),
  );
}
