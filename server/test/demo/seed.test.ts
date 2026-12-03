import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { runCommandOf } from '../../src/apps/run-command.ts';
import { DEMO_AGENTS, DEMO_LOOSE_FOLDER, DEMO_PROJECTS, DEMO_TEAMS, demoSeed } from '../../src/demo/seed.ts';
import { testApp } from '../helpers.ts';

describe('demo seed', () => {
  let h: ReturnType<typeof testApp>;
  afterEach(() => h.close());

  it('fills an empty studio with the demo cast, teams, projects and folders', () => {
    h = testApp();
    expect(demoSeed(h.store, h.secrets, h.config.sandbox)).toBe(true);
    expect(h.store.agents.list()).toHaveLength(DEMO_AGENTS.length);
    expect(
      h.store.teams
        .list()
        .map((t) => t.id)
        .sort(),
    ).toEqual(DEMO_TEAMS.map((t) => t.id).sort());
    expect(h.store.projects.list()).toHaveLength(DEMO_PROJECTS.length);
    expect(h.store.projects.require('lemonade')).toMatchObject({
      orchestratorId: 'a-pixel',
      teamIds: ['front-counter', 'back-office'],
      folder: 'lemonade',
    });
    expect(h.store.teams.require('back-office').reporter).toBe(true);
    for (const p of DEMO_PROJECTS) expect(existsSync(join(h.config.sandbox, p.id, 'README.md'))).toBe(true);
    expect(existsSync(join(h.config.sandbox, DEMO_LOOSE_FOLDER))).toBe(true);
    /* Lemonade Stand can really start: a run line and the one-file site it runs */
    const run = runCommandOf(join(h.config.sandbox, 'lemonade'));
    expect(run).toEqual({ command: 'node server.js', source: '.project' });
    expect(existsSync(join(h.config.sandbox, 'lemonade', 'server.js'))).toBe(true);
  });

  it('serves features, reports and accesses through the real routes', async () => {
    h = testApp();
    demoSeed(h.store, h.secrets, h.config.sandbox);
    const features = await h.call('GET', '/projects/lemonade/features');
    expect(features.status).toBe(200);
    const reports = await h.call('GET', '/projects/lemonade/reports');
    expect(reports.status).toBe(200);
    expect(JSON.stringify(reports.body)).toContain('Who buys lemonade on our street');
    const accesses = h.store.accesses.list();
    expect(accesses.map((a) => a.name).sort()).toEqual(['Map Tiles', 'Payments Sandbox']);
    expect(accesses.find((a) => a.name === 'Map Tiles')?.projectIds).toEqual(['bird-watch']);
  });

  it('is idempotent', () => {
    h = testApp();
    demoSeed(h.store, h.secrets, h.config.sandbox);
    expect(demoSeed(h.store, h.secrets, h.config.sandbox)).toBe(false);
    expect(h.store.agents.list()).toHaveLength(DEMO_AGENTS.length);
  });
});
