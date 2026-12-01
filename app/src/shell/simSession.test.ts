// @vitest-environment happy-dom
import { afterEach, expect, it } from 'vitest';
import { freshSimSession } from './simSession';

afterEach(() => localStorage.clear());

it('outside the simulator, leaves storage alone', () => {
  localStorage.setItem('draft', 'keep');
  freshSimSession(undefined);
  expect(localStorage.getItem('draft')).toBe('keep');
});

it('a new simulator start clears the last session; a reload keeps this one', () => {
  localStorage.setItem('draft', 'old');
  freshSimSession('1');
  expect(localStorage.getItem('draft')).toBeNull();
  localStorage.setItem('draft', 'now');
  freshSimSession('1');
  expect(localStorage.getItem('draft')).toBe('now');
  freshSimSession('2');
  expect(localStorage.getItem('draft')).toBeNull();
});
