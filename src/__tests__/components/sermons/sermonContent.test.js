import { describe, expect, it } from 'vitest';
import { parseSermonContent } from '../../../components/sermons/sermonContent';

describe('static sermon content', () => {
  it('reads Scripture and transcripts from the generated HTML, preserving italics', () => {
    const doc = new DOMParser().parseFromString(
      `<main data-sermon-id="123">
      <section data-sermon-scripture><article data-scripture-reference="John 3:16">
        <p data-chapter="3" data-verse="16"><sup>3:16</sup><span data-verse-text>God <em>so</em> loved &amp; gave.</span></p>
      </article></section><details><p data-transcript-text>First line\nSecond line</p></details></main>`,
      'text/html',
    );
    expect(parseSermonContent(doc, '123')).toEqual({
      passages: [{ reference: 'John 3:16', verses: [{ chapter: 3, number: 16, text: 'God _so_ loved & gave.' }] }],
      transcript: 'First line\nSecond line',
    });
    expect(() => parseSermonContent(doc, '456')).toThrow();
  });
  it('supports sermons with no reading or transcript', () => {
    const doc = new DOMParser().parseFromString('<main data-sermon-id="1"></main>', 'text/html');
    expect(parseSermonContent(doc, '1')).toEqual({ passages: [], transcript: null });
  });
});
