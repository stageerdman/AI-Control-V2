// @vitest-environment happy-dom
/* Demo mode's Simulation pill: hidden in the real app, Reset starts the backend over and reloads. */
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { setApiBase } from '../api/client';
import { isSim, resetSim, SIM_LINE, SimRibbon } from './SimRibbon';

afterEach(cleanup);

it('only shows in demo mode', () => {
  expect(isSim({ VITE_SIM: '1' })).toBe(true);
  expect(isSim({})).toBe(false);
  expect(isSim(undefined)).toBe(false);
  const { container } = render(<SimRibbon on={false} />);
  expect(container.innerHTML).toBe('');
});

it('says it is a simulation and offers Reset', () => {
  render(<SimRibbon on />);
  expect(screen.getByRole('note', { name: 'Simulation' }).textContent).toContain(SIM_LINE);
  expect(screen.getByRole('button', { name: 'Reset' })).toBeTruthy();
});

it('reset posts to the backend, waits until a fresh one answers, then reloads', async () => {
  setApiBase('/api');
  const calls: string[] = [];
  let answers = 0;
  const f = vi.fn(async (url: string, init?: RequestInit) => {
    calls.push(`${init?.method ?? 'GET'} ${url}`);
    if (url.endsWith('/projects') && ++answers < 3) throw new TypeError('down');
    return new Response('[]', { status: url.endsWith('/demo/reset') ? 202 : 200 });
  }) as unknown as typeof fetch;
  const reload = vi.fn();
  await resetSim({ fetch: f, reload, wait: async () => {} });
  expect(calls).toEqual([
    'POST /api/demo/reset',
    'GET /api/projects',
    'GET /api/projects',
    'GET /api/projects',
  ]);
  expect(reload).toHaveBeenCalledOnce();
});

it('reloads anyway when the backend never comes back', async () => {
  const f = vi.fn(async () => {
    throw new TypeError('down');
  }) as unknown as typeof fetch;
  const reload = vi.fn();
  await resetSim({ fetch: f, reload, wait: async () => {}, tries: 3 });
  expect(f).toHaveBeenCalledTimes(4);
  expect(reload).toHaveBeenCalledOnce();
});

it('pressing Reset shows it is starting over and disables the button', async () => {
  const reload = vi.fn();
  const f = (async () => new Response('[]')) as unknown as typeof fetch;
  render(<SimRibbon on deps={{ fetch: f, reload, wait: async () => {} }} />);
  await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Reset' })));
  expect(screen.getByText('Starting over…')).toBeTruthy();
  expect((screen.getByRole('button', { name: 'Reset' }) as HTMLButtonElement).disabled).toBe(true);
  expect(reload).toHaveBeenCalledOnce();
});
