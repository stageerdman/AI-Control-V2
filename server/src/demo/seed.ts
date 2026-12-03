/* Demo seed: the made-up studio the simulator opens on. Small and friendly — four projects, a
   crew, two teams, a few features, reports and accesses — so every screen has something to
   click. Only ever runs on a throwaway database inside a temp folder (demo/main.ts); the real
   studio's data and project folders are never read or written. Values are obviously fake. */
import { execFileSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { featuresRepo } from '../db/features.ts';
import type { Store } from '../db/store.ts';
import type { AgentKind } from '../domain/cast.ts';
import type { Look } from '../domain/look.ts';
import { cabinet } from '../secrets/cabinet.ts';
import type { SecretStore } from '../secrets/secretStore.ts';

const look = (
  hat: string,
  tool: string,
  decal: string,
  body: string,
  antenna: string,
  face: string,
  hue: string,
): Look => ({
  hat,
  tool,
  decal,
  body,
  antenna,
  face,
  hue,
});

type DemoAgent = { id: string; kind?: AgentKind; name: string; role?: string; look: Look; prompt: string };

export const DEMO_ROLES = ['Frontend', 'Backend', 'Design', 'QA', 'Research', 'Writer'];

export const DEMO_AGENTS: DemoAgent[] = [
  {
    id: 'a-pixel',
    kind: 'orchestrator',
    name: 'Pixel',
    look: look('director', 'megaphone', 'Director', 'hero', 'tuft', 'none', 'sun'),
    prompt:
      'You are the orchestrator. Big picture only: goals, phases, progress. Brief teams through their captains.',
  },
  {
    id: 'a-setter',
    kind: 'setter',
    name: 'Rivet',
    look: look('hardhat', 'clipboard', 'Technician', 'bruiser', 'tuft', 'none', 'sky'),
    prompt: 'You are the Project Setter. Set up the scaffold of every new project. Never touch product code.',
  },
  {
    id: 'a-creator',
    kind: 'creator',
    name: 'Tinker',
    look: look('inventor', 'blueprint', 'Inventor', 'sprout', 'bob', 'none', 'teal'),
    prompt: 'You are the Agent Creator. Design new agents and teams when a role is missing.',
  },
  {
    id: 'a-mo',
    name: 'Mo',
    role: 'Frontend',
    look: look('headphones', 'stylus', 'Frontend', 'hero', 'spikes', 'freckles', 'coral'),
    prompt: 'You build calm, fast screens. Reuse what exists.',
  },
  {
    id: 'a-dot',
    name: 'Dot',
    role: 'Backend',
    look: look('goggles', 'cog', 'Backend', 'bruiser', 'tuft', 'none', 'sky'),
    prompt: 'You write small, tested endpoints.',
  },
  {
    id: 'a-fern',
    name: 'Fern',
    role: 'Design',
    look: look('beret', 'palette', 'Design', 'sprout', 'bun', 'flower', 'mint'),
    prompt: 'You design with restraint: every element earns its place.',
  },
  {
    id: 'a-rex',
    name: 'Rex',
    role: 'Research',
    look: look('mortarboard', 'book', 'Research', 'lanky', 'swoop', 'glasses', 'grape'),
    prompt: 'You research the question and bring back one clear page.',
  },
  {
    id: 'a-juno',
    name: 'Juno',
    role: 'Writer',
    look: look('newsboy', 'quill', 'Writer', 'hero', 'curl', 'none', 'rose'),
    prompt: 'You turn findings into short, plain write-ups.',
  },
  {
    id: 'a-bea',
    name: 'Bea',
    role: 'QA',
    look: look('detective', 'magnifier', 'QA', 'lanky', 'bob', 'bow', 'teal'),
    prompt: 'You test every state before it ships.',
  },
  {
    id: 'a-kit',
    name: 'Kit',
    role: 'Frontend',
    look: look('visor', 'wand', 'Frontend', 'sprout', 'none', 'shades', 'sun'),
    prompt: 'You polish small details.',
  },
];

export const DEMO_TEAMS = [
  {
    id: 'front-counter',
    name: 'Front Counter',
    color: 'sun',
    emblem: 'rocket',
    captainId: 'a-mo',
    blurb: 'Builds what customers see and click.',
    instr: 'Small screens, shipped one at a time. Keep it simple.',
    code: 'One component per file under src/. Tests next to the code.',
    members: [
      { agentId: 'a-mo', instr: 'Lead the screens and brief the others.' },
      { agentId: 'a-dot', instr: 'Build the data side the screens need.' },
      { agentId: 'a-fern', instr: 'Sketch each screen before it is built.' },
    ],
  },
  {
    id: 'back-office',
    name: 'Back Office',
    color: 'teal',
    emblem: 'compass',
    captainId: 'a-rex',
    blurb: 'Answers questions and writes them up as reports.',
    instr: 'No code. Bring back one clear report per question.',
    code: 'Writes notes in the current update folder only.',
    members: [
      { agentId: 'a-rex', instr: 'Research the question.' },
      { agentId: 'a-juno', instr: 'Write the report.' },
    ],
  },
];

type Status = 'live' | 'needs' | 'idle' | 'draft' | 'archived';
export const DEMO_PROJECTS: {
  id: string;
  name: string;
  status: Status;
  note: string;
  progress: number;
  tile: { g1: string; g2: string; glyph: string };
  teamIds: string[];
  agentIds: string[];
}[] = [
  {
    id: 'lemonade',
    name: 'Lemonade Stand',
    status: 'live',
    note: 'Order form and a price board',
    progress: 40,
    tile: { g1: '#ffc24b', g2: '#ff9b3d', glyph: 'leaf' },
    teamIds: ['front-counter', 'back-office'],
    agentIds: ['a-bea'],
  },
  {
    id: 'bird-watch',
    name: 'Bird Watch Log',
    status: 'needs',
    note: 'Waiting on a map key',
    progress: 25,
    tile: { g1: '#2fd3c3', g2: '#4ea8ff', glyph: 'tree' },
    teamIds: [],
    agentIds: ['a-kit', 'a-fern'],
  },
  {
    id: 'recipe-box',
    name: 'Recipe Box',
    status: 'idle',
    note: 'Paused after the first version',
    progress: 70,
    tile: { g1: '#ff6f73', g2: '#ff9ecf', glyph: 'bag' },
    teamIds: [],
    agentIds: ['a-mo'],
  },
  {
    id: 'tiny-budget',
    name: 'Tiny Budget',
    status: 'draft',
    note: '',
    progress: 0,
    tile: { g1: '#9b6cff', g2: '#4ea8ff', glyph: 'chart' },
    teamIds: [],
    agentIds: [],
  },
];

/** A folder in the demo sandbox no project uses yet (the "adopt a folder" path). */
export const DEMO_LOOSE_FOLDER = 'old-notes';

const DEMO_FEATURES: {
  projectId: string;
  name: string;
  status: 'now' | 'planned' | 'shipped';
  pct: number | null;
  owner: string | null;
  description: string;
}[] = [
  {
    projectId: 'lemonade',
    name: 'Order form',
    status: 'now',
    pct: 40,
    owner: 'front-counter',
    description: 'Customers pick a size and pay.',
  },
  {
    projectId: 'lemonade',
    name: 'Price board',
    status: 'planned',
    pct: 0,
    owner: null,
    description: "Today's prices, big and readable.",
  },
  {
    projectId: 'lemonade',
    name: 'Who buys lemonade',
    status: 'shipped',
    pct: 100,
    owner: 'back-office',
    description: 'A short study of our customers.',
  },
  {
    projectId: 'bird-watch',
    name: 'Sightings map',
    status: 'now',
    pct: 25,
    owner: 'a-kit',
    description: 'Pins for every bird seen.',
  },
  {
    projectId: 'recipe-box',
    name: 'Save a recipe',
    status: 'shipped',
    pct: 100,
    owner: 'a-mo',
    description: 'Type it in, find it later.',
  },
  {
    projectId: 'recipe-box',
    name: 'Shopping list',
    status: 'planned',
    pct: 0,
    owner: null,
    description: 'Turn a recipe into a list.',
  },
];

const DEMO_REPORTS = [
  {
    projectId: 'lemonade',
    kind: 'research',
    title: 'Who buys lemonade on our street',
    summary: 'Mostly families on weekend afternoons; hot days double the sales.',
    body: '## What we found\n\n- Families with kids buy most cups.\n- Saturday 2–5 pm is the busiest time.\n- On days over 28 °C sales double.\n\n## What to do\n\nOpen on weekend afternoons first. *(Demo data — made up for the simulator.)*',
    question: 'Who buys lemonade?',
    author: { agentId: 'a-rex', name: 'Rex', teamId: 'back-office', teamName: 'Back Office' },
    read: true,
  },
  {
    projectId: 'lemonade',
    kind: 'review',
    title: 'Order form: first review',
    summary: 'The form works; the pay button needs more contrast.',
    body: '## Review\n\nThe order form saves every order. The pay button is too pale on yellow.\n\n*(Demo data.)*',
    question: null,
    author: { agentId: 'a-juno', name: 'Juno', teamId: 'back-office', teamName: 'Back Office' },
    read: false,
  },
  {
    projectId: 'lemonade',
    kind: 'status',
    title: 'Week one status',
    summary: 'Two features started, one shipped, nothing blocked.',
    body: '## Status\n\n- Shipped: customer study.\n- Building: order form.\n- Next: price board.\n\n*(Demo data.)*',
    question: null,
    author: { agentId: 'a-juno', name: 'Juno', teamId: 'back-office', teamName: 'Back Office' },
    read: false,
  },
  {
    projectId: 'bird-watch',
    kind: 'research',
    title: 'Which map to use',
    summary: 'A free map tile service is enough; it needs a key.',
    body: '## Options\n\n1. A free tile service (needs a key).\n2. A static picture of the park.\n\nWe suggest option 1. *(Demo data.)*',
    question: 'Which map should we use?',
    author: { agentId: 'a-rex', name: 'Rex', teamId: null, teamName: null },
    read: false,
  },
];

/* clearly fake values, long enough that the cabinet shows their last 4 characters */
const DEMO_ACCESSES = [
  {
    name: 'Map Tiles',
    serves: 'Map pictures for Bird Watch Log',
    envVar: 'DEMO_MAP_KEY',
    value: 'demo-not-a-real-key-0001',
    grant: ['bird-watch'],
  },
  {
    name: 'Payments Sandbox',
    serves: 'Test payments for the order form',
    envVar: 'DEMO_PAY_KEY',
    value: 'demo-not-a-real-key-0002',
    grant: ['lemonade'],
  },
];

const SEEDED = 'demo-seeded';

/** Fill a fresh database with the demo studio. Folders are made inside `sandbox` (a temp dir).
    Returns false when this database was already seeded. */
export function demoSeed(store: Store, secrets: SecretStore, sandbox: string): boolean {
  if (store.db.prepare('SELECT 1 FROM meta WHERE key = ?').get(SEEDED) !== undefined) return false;
  for (const p of DEMO_PROJECTS) writeProjectFolder(join(sandbox, p.id), p.name);
  mkdirSync(join(sandbox, DEMO_LOOSE_FOLDER), { recursive: true });
  writeFileSync(
    join(sandbox, DEMO_LOOSE_FOLDER, 'notes.md'),
    '# Old notes\n\nA folder no project uses yet.\n',
  );
  store.tx(() => {
    const roleId = new Map(DEMO_ROLES.map((name) => [name, store.roles.create(name).id]));
    store.roles.setReporter(roleId.get('Research') as string, true);
    for (const { id, role, ...a } of DEMO_AGENTS)
      store.agents.create({ ...a, roleId: role ? (roleId.get(role) ?? null) : null }, id);
    for (const { id, ...t } of DEMO_TEAMS) store.teams.create(t, id);
    store.teams.update('back-office', { reporter: true });
    for (const { id, ...p } of DEMO_PROJECTS)
      store.projects.create({ ...p, orchestratorId: 'a-pixel', folder: join(sandbox, id) }, id);
    const features = featuresRepo(store.db);
    for (const { projectId, ...f } of DEMO_FEATURES) features.create(projectId, f);
    const insert = store.db.prepare(
      `INSERT INTO reports (id, project_id, kind, title, summary, body, question, sources, author, created_at, read_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, '[]', ?, ?, ?)`,
    );
    DEMO_REPORTS.forEach((r, i) => {
      const at = new Date(Date.now() - (DEMO_REPORTS.length - i) * 3_600_000).toISOString();
      insert.run(
        `r-demo-${randomBytes(4).toString('hex')}`,
        r.projectId,
        r.kind,
        r.title,
        r.summary,
        r.body,
        r.question,
        JSON.stringify(r.author),
        at,
        r.read ? at : null,
      );
    });
    store.db.prepare('INSERT INTO meta (key, value) VALUES (?, ?)').run(SEEDED, new Date().toISOString());
  });
  const cab = cabinet(store, secrets);
  for (const a of DEMO_ACCESSES) {
    const made = cab.create({
      name: a.name,
      serves: a.serves,
      fields: [{ label: 'Key', envVar: a.envVar, value: a.value }],
    });
    for (const pid of a.grant) store.accesses.setGrants(pid, { [made.id]: true });
  }
  return true;
}

/* a made-up identity for the seed's first commit (never the user's git config) */
const DEMO_GIT_ENV = {
  GIT_AUTHOR_NAME: 'AI Studio Simulator',
  GIT_AUTHOR_EMAIL: 'sim@localhost',
  GIT_COMMITTER_NAME: 'AI Studio Simulator',
  GIT_COMMITTER_EMAIL: 'sim@localhost',
};

/** A project folder as a git repo with one commit, like a real project: items then get their own
    checkouts, so a captain splits the work with the team and teammates join in. */
function writeProjectFolder(dir: string, name: string): void {
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'README.md'), `# ${name}\n\nA demo project for the AI Studio simulator.\n`);
  writeFileSync(join(dir, 'issues.txt'), '');
  if (name === 'Lemonade Stand') {
    /* a real one-file site with a run line, so the office's App row can Start it (Ready to Test) */
    writeFileSync(join(dir, '.project'), 'run: node server.js\n');
    writeFileSync(
      join(dir, 'server.js'),
      [
        'const port = process.env.PORT || 3000;',
        "require('node:http')",
        "  .createServer((_q, s) => s.end('Lemonade Stand'))",
        "  .listen(port, () => console.log('ready on http://localhost:' + port));",
        '',
      ].join('\n'),
    );
  }
  const git = (args: string[]) =>
    execFileSync('git', args, { cwd: dir, env: { ...process.env, ...DEMO_GIT_ENV }, stdio: 'ignore' });
  try {
    git(['init', '-q', '-b', 'main']);
    git(['add', '-A']);
    git(['commit', '-q', '--no-verify', '--no-gpg-sign', '-m', 'Demo project']);
  } catch {
    /* no git on this machine: the simulator still runs, captains just do the work themselves */
  }
}
