import { describe, expect, it, vi } from 'vitest';
import { START_HASH, startInOffice } from './start';

const fakeWin = (hash: string) => {
  const replaceState = vi.fn();
  return { win: { location: { hash }, history: { state: null, replaceState } } as unknown as Window, replaceState };
};

describe('startInOffice', () => {
  it('opens in Lemonade Stand’s office when there is no hash', () => {
    for (const hash of ['', '#']) {
      const { win, replaceState } = fakeWin(hash);
      startInOffice(win);
      expect(replaceState).toHaveBeenCalledWith(null, '', START_HASH);
    }
    expect(START_HASH).toBe('#office/lemonade');
  });

  it('leaves a link to another screen alone', () => {
    const { win, replaceState } = fakeWin('#cast');
    startInOffice(win);
    expect(replaceState).not.toHaveBeenCalled();
  });
});
