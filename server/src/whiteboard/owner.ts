/* Who a whiteboard task goes to: the director names someone (name, nickname or id) and this finds the
   owner the dispatch rules allow — a team's captain (with the team), a specialist, or in "everyone" mode
   any team member. Pure: the roster comes in, an owner or a plain-words refusal goes out. */
import { invalid } from '../errors.ts';

export type RosterPerson = { id: string; name: string; nick?: string | null };
export type RosterTeam = { id: string; name: string; captainId: string | null; memberIds: string[] };
export type Roster = {
  /** Everyone on the project (the room's members), the orchestrator included. */
  people: RosterPerson[];
  teams: RosterTeam[];
  /** The orchestrator: may hold a task, which waits with them for a new owner (dispatch never starts it). */
  directorId: string;
  specialists: ReadonlySet<string>;
  /** The director may brief team members directly (collaboration.orchestratorTalksTo = 'everyone'). */
  everyone: boolean;
};
export type Owner = { agentId: string; teamId: string | null };

const key = (s: string) => s.trim().toLowerCase();

/** Everyone `who` may mean: an exact id names one person; a name or nickname may be shared. */
function find(r: Roster, who: string): RosterPerson[] {
  const byId = r.people.find((p) => p.id === who.trim());
  if (byId) return [byId];
  const k = key(who);
  return r.people.filter((p) => key(p.name) === k || (!!p.nick && key(p.nick) === k));
}

const nameOf = (r: Roster, id: string | null) => r.people.find((p) => p.id === id)?.name ?? id ?? 'nobody';

/** Everyone a task can go to, for the refusal message. */
function onIt(r: Roster): string {
  const leads = r.teams
    .filter((t) => t.captainId)
    .map((t) => `${nameOf(r, t.captainId)} (captain of ${t.name})`);
  const members = r.everyone
    ? r.teams.flatMap((t) => t.memberIds.map((m) => `${nameOf(r, m)} (${t.name})`))
    : [];
  const solo = [...r.specialists].map((id) => `${nameOf(r, id)} (specialist)`);
  return [...new Set([...leads, ...members, ...solo])].join(', ') || 'nobody yet';
}

/** The owner one person can be (in `wanted`, if named), or a plain-words refusal. */
function ownerFor(r: Roster, p: RosterPerson, wanted?: RosterTeam): Owner | string {
  if (!wanted && p.id === r.directorId) return { agentId: p.id, teamId: null };
  const led = r.teams.filter((t) => t.captainId === p.id && (!wanted || t.id === wanted.id));
  const seats = r.teams.filter((t) => t.memberIds.includes(p.id) && (!wanted || t.id === wanted.id));
  const pick = (list: RosterTeam[]): Owner | string =>
    list.length > 1
      ? `${p.name} is on ${list.map((t) => t.name).join(' and ')} — say which team ("team").`
      : { agentId: p.id, teamId: (list[0] as RosterTeam).id };
  if (led.length) return pick(led);
  if (r.everyone && seats.length) return pick(seats);
  if (!wanted && r.specialists.has(p.id)) return { agentId: p.id, teamId: null };
  const seat = seats[0] ?? r.teams.find((t) => t.memberIds.includes(p.id));
  if (seat)
    return seat.captainId
      ? `${p.name} is on ${seat.name} — brief it through its captain ${nameOf(r, seat.captainId)}.`
      : `${p.name} is on ${seat.name}, which has no captain — give the task to a specialist or a captain.`;
  if (wanted) return `${p.name} is not on ${wanted.name}. On it: ${onIt(r)}.`;
  return `${p.name} is on this project but can’t own tasks here yet. Tasks can go to: ${onIt(r)}.`;
}

const isOwner = (o: Owner | string): o is Owner => typeof o !== 'string';

/** `team` (name or id) picks one of several teams the person is on. When several people share the
    name, the one who can own the task wins: a team's captain or member, or a specialist, before the
    orchestrator — so a clash never parks the task with the orchestrator. */
export function resolveOwner(r: Roster, who: string, team?: string): Owner {
  const found = find(r, who);
  if (!found.length) throw invalid(`Nobody called '${who}' works on this project. On it: ${onIt(r)}.`);
  const wanted = team ? r.teams.find((t) => t.id === team.trim() || key(t.name) === key(team)) : undefined;
  if (team && !wanted) throw invalid(`There is no team called '${team}' on this project.`);
  const others = found.filter((p) => p.id !== r.directorId);
  const tries = others.map((p) => ({ p, o: ownerFor(r, p, wanted) }));
  const fits = tries.filter((t) => isOwner(t.o));
  if (fits.length === 1) return (fits[0] as { o: Owner }).o;
  if (fits.length > 1)
    throw invalid(
      `More than one person is called '${who}': ${fits.map((t) => `${t.p.name} (${t.p.id})`).join(', ')} — name one by id${wanted ? '' : ' or say which team ("team")'}.`,
    );
  const director = found.find((p) => p.id === r.directorId);
  const asDirector = director ? ownerFor(r, director, wanted) : null;
  if (asDirector && isOwner(asDirector)) return asDirector;
  throw invalid((tries[0]?.o as string | undefined) ?? (asDirector as string));
}
