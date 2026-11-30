import { useEffect, useState } from 'react';
import './ScriptureReading.css';

function VerseText({ text }) {
  const parts = text.split(/(_[^_]+_)/g);
  return parts.map((part, index) =>
    part.startsWith('_') && part.endsWith('_') ? <em key={`${index}-${part}`}>{part.slice(1, -1)}</em> : part,
  );
}

function Passage({ passage }) {
  const [expanded, setExpanded] = useState(false);
  return (
    <article className="scripture-passage">
      <h3>{passage.reference}</h3>
      <div className="scripture-verses">
        {passage.verses.map((verse, index) => (
          <p key={`${verse.chapter}-${verse.number}`} hidden={!expanded && index >= 8}>
            <sup>
              {passage.verses[0].chapter !== passage.verses[passage.verses.length - 1].chapter && verse.number === 1
                ? `${verse.chapter}:`
                : ''}
              {verse.number}
            </sup>{' '}
            <VerseText text={verse.text} />
          </p>
        ))}
      </div>
      {passage.verses.length > 8 && (
        <button
          className="scripture-toggle"
          type="button"
          aria-expanded={expanded}
          onClick={() => setExpanded((value) => !value)}
        >
          {expanded ? 'Show less' : `Read all ${passage.verses.length} verses`}
        </button>
      )}
    </article>
  );
}

const ScriptureReading = ({ sermonId, reference }) => {
  const [reading, setReading] = useState(null);
  useEffect(() => {
    setReading(null);
    if (!reference) return undefined;
    const controller = new AbortController();
    fetch(`/sermon-data/scripture/${sermonId}.json`, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error('Scripture unavailable');
        return response.json();
      })
      .then((data) => setReading(data))
      .catch((error) => {
        if (error.name !== 'AbortError') setReading(null);
      });
    return () => controller.abort();
  }, [sermonId, reference]);
  if (!reference || !reading?.passages?.length) return null;
  return (
    <section className="scripture-reading" aria-labelledby="scripture-reading-heading">
      <div className="scripture-reading-header">
        <div>
          <p className="scripture-label">KING JAMES VERSION</p>
          <h2 id="scripture-reading-heading">Scripture reading</h2>
        </div>
      </div>
      {reading.passages.map((passage) => (
        <Passage key={passage.reference} passage={passage} />
      ))}
    </section>
  );
};
export default ScriptureReading;
