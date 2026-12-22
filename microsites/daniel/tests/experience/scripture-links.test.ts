import { describe, expect, it } from 'vitest';
import { linkify, resolveGroup } from '../../src/experience/scripture-links';

describe('Scripture link rendering', () => {
  it('escapes notes while preserving the displayed reference', () => {
    const element = document.createElement('div');
    element.innerHTML = linkify('<Daniel> Daniel 1:1–2 & v. 4');
    expect(element.textContent).toBe('<Daniel> Daniel 1:1–2 & v. 4');
    expect([...element.querySelectorAll('button')].map((b) => b.dataset.ref)).toEqual(['Daniel 1:1–2', 'Daniel 1:4']);
  });
  it('resolves grouped references and aliases', () => {
    expect(resolveGroup('Daniel', '1:1, 3 and 2:4')).toBe('Daniel 1:1; Daniel 1:3; Daniel 2:4');
    expect(linkify('1 Thess. 1:9–10')).toContain('data-ref="1 Thessalonians 1:9–10"');
  });
});
