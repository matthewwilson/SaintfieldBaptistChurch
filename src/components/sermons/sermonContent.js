import { sermonPath } from '../../seo/sermon.js';

const cache = new Map();

export function parseSermonContent(doc, id) {
  const main = doc.querySelector('main[data-sermon-id]');
  if (!main || main.getAttribute('data-sermon-id') !== id) throw new Error('Sermon content does not match the page');
  const passages = [...main.querySelectorAll('[data-scripture-reference]')].map((article) => ({
    reference: article.getAttribute('data-scripture-reference'),
    verses: [...article.querySelectorAll('p[data-chapter][data-verse]')].map((verse) => ({
      chapter: Number(verse.getAttribute('data-chapter')),
      number: Number(verse.getAttribute('data-verse')),
      text: [...verse.querySelector('[data-verse-text]').childNodes]
        .map((part) => (part.nodeType === 1 && part.nodeName === 'EM' ? `_${part.textContent}_` : part.textContent))
        .join(''),
    })),
  }));
  const transcript = main.querySelector('[data-transcript-text]')?.textContent ?? null;
  return { passages, transcript };
}

export function rememberInitialSermonContent(doc) {
  const id = doc.querySelector('main[data-sermon-id]')?.getAttribute('data-sermon-id');
  if (id) cache.set(id, Promise.resolve(parseSermonContent(doc, id)));
}

export function loadSermonContent(sermon) {
  if (!cache.has(sermon.id)) {
    const request = import.meta.env.DEV
      ? loadDevelopmentContent(sermon)
      : fetch(sermonPath(sermon))
          .then((response) => {
            if (!response.ok) throw new Error('Sermon content unavailable');
            return response.text();
          })
          .then((html) => parseSermonContent(new DOMParser().parseFromString(html, 'text/html'), sermon.id));
    cache.set(
      sermon.id,
      request.catch((error) => {
        cache.delete(sermon.id);
        throw error;
      }),
    );
  }
  return cache.get(sermon.id);
}

async function loadDevelopmentContent(sermon) {
  const get = async (url) => {
    const response = await fetch(url);
    if (!response.ok) throw new Error('Content unavailable');
    return response;
  };
  const [reading, transcript] = await Promise.all([
    sermon.scripture ? get(`/sermon-data/scripture/${sermon.id}.json`).then((response) => response.json()) : null,
    sermon.transcript ? get(`/sermon-data/transcripts/${sermon.id}.txt`).then((response) => response.text()) : null,
  ]);
  return { passages: reading?.passages || [], transcript };
}
