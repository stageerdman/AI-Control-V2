/* Fastify factory. Everything the app needs is injected, so tests can build an
   app on an in-memory db and a temp sandbox and drive it with inject(). */
import { homedir } from 'node:os';
import { join } from 'node:path';
import Fastify, { type FastifyInstance, type FastifyServerOptions } from 'fastify';
import { createAppRunner } from './apps/app-runner.ts';
import { sharedCargoTarget } from './apps/built-app.ts';
import { createPorts, listening } from './apps/ports.ts';
import { createProjectStarter, openWithMac } from './apps/start-project.ts';
import { testStep } from './apps/test-run.ts';
import { historyTools } from './chats/tools.ts';
import { createComms } from './comms/comms.ts';
import type { Config } from './config.ts';
import { type Credits, createCredits } from './credits/credits.ts';
import { cantDoTool } from './crew/cant-do-tool.ts';
import { createCollaboration } from './crew/collaboration.ts';
import { createCreator } from './crew/creator.ts';
import { createCreatorChat, hireTool, proposeTool } from './crew/creator-chat.ts';
import { createDispatch, planReply } from './crew/dispatch.ts';
import { fakeBrain } from './crew/fake-brain.ts';
import { preflight as builderPreflight } from './crew/preflight.ts';
import { settledLine } from './crew/settled.ts';
import { createSetupChat } from './crew/setup-chat.ts';
import { createCrew } from './crew/structured.ts';
import { createTeamWorkflows } from './crew/team-workflow.ts';
import { createWorkflows, shortName } from './crew/workflows.ts';
import type { Db } from './db/connection.ts';
import { runsRepo } from './db/runs.ts';
import { metaFlag, metaValue } from './db/settings.ts';
import { createStore, type Store } from './db/store.ts';
import { teamRequestsRepo } from './db/team-requests.ts';
import { workRepo } from './db/work.ts';
import { leadOf } from './domain/workflows.ts';
import { AppError, parse } from './errors.ts';
import { createBus } from './events/bus.ts';
import { type EventLog, eventLog } from './events/log.ts';
import { resolveInSandbox } from './fs/sandbox.ts';
import { commitUntrackedTool } from './git/commit-untracked-tool.ts';
import { worktrees } from './git/worktrees.ts';
import { agentGitEnv } from './github/credential.ts';
import { createGithub, type GhRun } from './github/github.ts';
import type { GhProbe } from './health/git-status.ts';
import { createHealth } from './health/health.ts';
import { trackUserActivity } from './home/user-activity.ts';
import { registerCors } from './http/cors.ts';
import type { OpenStreams } from './http/sse.ts';
import { actionTools } from './office/action-tools.ts';
import { createAgentEdits } from './office/agent-edits.ts';
import { agentFeatureTool, proposeFeatureTool } from './office/agent-feature-tool.ts';
import { createChatWork } from './office/chat-work.ts';
import { creatorHandoffTool } from './office/creator-handoff-tool.ts';
import { createDesk } from './office/desk.ts';
import { createDirectorStop } from './office/director-stop.ts';
import { featureTools } from './office/feature-tools.ts';
import { createFeatures } from './office/features.ts';
import { createGuests } from './office/guests.ts';
import { iconTool } from './office/icon-tool.ts';
import { createKinCopies } from './office/kin-copies.ts';
import { leadTools } from './office/leader-tools.ts';
import { createLifecycle } from './office/lifecycle.ts';
import { createMail } from './office/mail.ts';
import { createOffice } from './office/office.ts';
import { createPager, pagerTools, pageTool } from './office/pager.ts';
import { createPages } from './office/pages.ts';
import { seatForWork } from './office/people.ts';
import { createPortraits } from './office/portrait.ts';
import { createPrinciples } from './office/principles.ts';
import { questionTools } from './office/question-tools.ts';
import { createRebuilds } from './office/rebuild-service.ts';
import { createReportIn } from './office/report-in.ts';
import { createStaffing } from './office/staffing.ts';
import { createStallAlerts } from './office/stall-alerts.ts';
import { createTeamBuild } from './office/team-build.ts';
import { teamBuildTool } from './office/team-build-tool.ts';
import { teamTools } from './office/team-tools.ts';
import { createThreads } from './office/threads.ts';
import { createWorkClock } from './office/work-time.ts';
import { workflowTools } from './office/workflow-tools.ts';
import { mayWriteMcpConfig, mcpConfigTool } from './project-files/mcp-config-tool.ts';
import { createProjectFolders } from './project-folder/project-folder.ts';
import { createReports, ReportInputSchema } from './reports/reports.ts';
import { createBridges } from './room/bridge.ts';
import { notesOf } from './room/notes-of.ts';
import { createRoom } from './room/room.ts';
import { accessesRoutes } from './routes/accesses.ts';
import { agentRoutes } from './routes/agents.ts';
import { appRoutes } from './routes/app.ts';
import { blueprintRoutes } from './routes/blueprint.ts';
import { bridgeRoutes } from './routes/bridges.ts';
import { chatRoutes } from './routes/chats.ts';
import { collaborationRoutes } from './routes/collaboration.ts';
import { commsRoutes } from './routes/comms.ts';
import { contextRoutes } from './routes/context.ts';
import { creatorChatRoutes } from './routes/creator-chat.ts';
import { credentialRoutes } from './routes/credentials.ts';
import { creditsRoutes } from './routes/credits.ts';
import { crewRoutes } from './routes/crew.ts';
import { deskRoutes } from './routes/desk.ts';
import { draftRoutes } from './routes/drafts.ts';
import { eventRoutes } from './routes/events.ts';
import { featureRoutes } from './routes/features.ts';
import { githubRoutes } from './routes/github.ts';
import { guestRoutes } from './routes/guests.ts';
import { healthRoutes } from './routes/health.ts';
import { mailRoutes } from './routes/mail.ts';
import { officeRoutes } from './routes/office.ts';
import { performanceRoutes } from './routes/performance.ts';
import { portraitRoutes } from './routes/portrait.ts';
import { portRoutes } from './routes/ports.ts';
import { principlesRoutes } from './routes/principles.ts';
import { projectFolderRoutes } from './routes/project-folder.ts';
import { projectHealthRoutes } from './routes/project-health.ts';
import { projectRoutes } from './routes/projects.ts';
import { rebuildRoutes } from './routes/rebuild.ts';
import { recapRoutes } from './routes/recap.ts';
import { reportRoutes } from './routes/reports.ts';
import { roleRoutes } from './routes/roles.ts';
import { runningRoutes } from './routes/running.ts';
import { runRoutes } from './routes/runs.ts';
import { setterRoutes } from './routes/setter.ts';
import { settingsRoutes } from './routes/settings.ts';
import { teamRequestRoutes } from './routes/team-requests.ts';
import { teamRoutes, teamWorkflowRoutes } from './routes/teams.ts';
import { threadRoutes } from './routes/threads.ts';
import { timeRoutes } from './routes/time.ts';
import { timesheetRoutes } from './routes/timesheet.ts';
import { todoRoutes } from './routes/todos.ts';
import { trashRoutes } from './routes/trash.ts';
import { usageRoutes } from './routes/usage.ts';
import { createRunning } from './running/registry.ts';
import { createStopper } from './running/stop.ts';
import { runningTools } from './running/tools.ts';
import { createChatReplier } from './runtime/chat-reply.ts';
import { AGENT_SHELL, loadCaps, type StudioCaps } from './runtime/config.ts';
import { fakeRunner } from './runtime/fake.ts';
import { createRecapper } from './runtime/recap.ts';
import type { Runner } from './runtime/runner.ts';
import { createRuntime, type Runtime } from './runtime/service.ts';
import { cabinet } from './secrets/cabinet.ts';
import type { FolderGuard } from './secrets/folderAccess.ts';
import { backupTool } from './secrets/folderBackup.ts';
import type { FolderPicker } from './secrets/pickFolder.ts';
import { projectAccess } from './secrets/projectAccess.ts';
import { fileSecretStore, type SecretStore } from './secrets/secretStore.ts';
import {
  type BuildReport,
  createSelfInstall,
  type InstalledBuild,
  type Installer,
  studioProject,
} from './self-install/self-install.ts';
import { createTodos } from './todos/todos.ts';
import { todoTools } from './todos/tools.ts';
import { tracked } from './usage/usage.ts';
import { createBoard } from './whiteboard/board.ts';
import { whiteboardTools } from './whiteboard/tools.ts';

export type AppDeps = {
  config: Config;
  db: Db;
  store?: Store;
  /** Where secret values live; defaults to the global `<controlHome>/.env`. */
  secrets?: SecretStore;
  logger?: FastifyServerOptions['logger'];
  /** The live event log (+ its bus). B5's runner publishes through the same instance. */
  events?: EventLog;
  /** Dev-only routes (manual event publish). Default: on unless NODE_ENV=production. */
  dev?: boolean;
  /** SSE heartbeat interval (tests shorten it). */
  heartbeatMs?: number;
  /** How agents run. Default: the FakeRunner with the fake crew brain (main.ts passes the Claude Code CLI). */
  runner?: Runner;
  model?: string;
  /** Exposed so tests and main can reach the runtime; built from the deps when omitted. */
  onRuntime?: (rt: Runtime) => void;
  longPollMs?: number;
  /** Concurrent dispatched runs per project (default 2). */
  maxConcurrent?: number;
  /** GitHub visibility probe for health checks (network). Default null = never called (main passes gh if installed). */
  gh?: GhProbe | null;
  /** Shell commands agent runs may use (named in their prompt). Default: the dev shell. */
  shell?: readonly string[];
  /** gh for publishing (G1; AI_STUDIO_GH_BIN, tests pass a stub). Default null = not installed. */
  ghRun?: GhRun | null;
  /** Extra env for the studio's own git pushes (tests point github.com at a local bare repo). */
  gitEnv?: Record<string, string>;
  /** The real gh binary (credential helper for the studio's pushes). */
  ghBin?: string | null;
  /** At boot, re-download every project folder that is gone from disk from its saved git origin. Default false. */
  restoreMissingFolders?: boolean;
  /** Turn/budget caps per kind of run (default: loadCaps() — env overridable). */
  caps?: StudioCaps;
  /** Rebuild + reinstall the Mac app after merges into this checkout (`repo`). Default null = never. */
  selfInstall?: {
    repo: string;
    install: Installer;
    isBehind: () => boolean;
    /** The commit this backend runs, and what the installer says is in /Applications (for /health). */
    running: string;
    installed: () => InstalledBuild | null;
  } | null;
  /** The user's home folder: where Mac apps keep their data (folder accesses). Default: os.homedir(). */
  userHome?: string;
  /** Ready to Test: how a built desktop app is opened (default macOS `open`; tests pass a stub). */
  openApp?: (app: string) => Promise<void>;
  /** Where Tauri apps are built (default: the shared Cargo target). */
  cargoTarget?: string;
  /** Builder preflight: a fresh build's checkout problems (default: src/crew/preflight.ts; tests pass a stub). */
  preflight?: (cwd: string) => Promise<string[]>;
  /** The Vault's "Choose…" folder picker. Default null = none (main passes the Mac's own picker). */
  pickFolder?: FolderPicker | null;
  /** AI Credits Tracker: the plan's usage readings (main.ts shares it with the CLI runner, which feeds it). */
  credits?: Credits;
};

/** Every value in the secret store, for the event log's redaction net. */
export const secretValuesOf = (secrets: SecretStore) => () =>
  secrets
    .keys()
    .map((k) => secrets.get(k) ?? '')
    .filter(Boolean);

export function buildApp({
  config,
  db,
  store = createStore(db, { sandbox: config.sandbox }),
  secrets = fileSecretStore(join(config.controlHome, '.env')),
  logger = false,
  events = eventLog(db, createBus(), secretValuesOf(secrets)),
  dev = process.env.NODE_ENV !== 'production',
  heartbeatMs,
  runner = fakeRunner(fakeBrain),
  model = 'claude-opus-5-5',
  onRuntime,
  longPollMs,
  maxConcurrent,
  gh = null,
  ghRun = null,
  gitEnv,
  ghBin = null,
  restoreMissingFolders = false,
  caps = loadCaps(),
  shell = AGENT_SHELL.dev,
  selfInstall = null,
  userHome = homedir(),
  openApp = openWithMac,
  cargoTarget = sharedCargoTarget(),
  preflight = builderPreflight,
  pickFolder = null,
  credits = createCredits({ db, store }),
}: AppDeps): FastifyInstance {
  const app = Fastify({ logger });
  /* folder accesses never overlap the studio's own folders (its data, the global secrets); the projects only
     read-only */
  const folders: FolderGuard = {
    userHome,
    protect: [config.home, config.controlHome],
    readOnly: [config.sandbox],
  };
  registerCors(app);
  /* SSE responses are hijacked: end them on shutdown so close() never hangs */
  const open: OpenStreams = new Set();
  /* access changes reach the projects they're granted to as `access.changed` (ids only) */
  const accessNote = (
    projectId: string,
    accessId: string,
    change: 'granted' | 'revoked' | 'updated' | 'deleted',
  ) => {
    try {
      events.append('project', projectId, { type: 'access.changed', payload: { accessId, change } });
    } catch {
      /* a progress line never fails the change */
    }
  };
  const theCabinet = cabinet(store, secrets, {
    folders,
    notify: (n) => {
      for (const p of n.projectIds) accessNote(p, n.accessId, n.change);
    },
  });
  const access = projectAccess(store, secrets, config.sandbox, {
    cabinet: theCabinet,
    folders,
    notify: (p, a, granted) => {
      accessNote(p, a, granted ? 'granted' : 'revoked');
      /* LIVE ACCESS: agents already working here get it now (grants arrive over HTTP, after the runtime exists) */
      if (!granted) return;
      try {
        runtime.accessShared(p, a);
      } catch (e) {
        /* the grant is saved either way; the next session picks it up */
        console.error('[access] could not tell working agents about a new access', {
          projectId: p,
          accessId: a,
          error: (e as Error).message,
        });
      }
    },
  });
  const reports = createReports({ db, store, events, secretValues: secretValuesOf(secrets) });
  /* every project owns a stable port block: its app's port + spares for agents' own servers */
  const ports = createPorts(db);
  /* AGENTS: on = the studio says yes to agents' yes/no permission checks itself (never pages the user) */
  const autoApprove = metaFlag(db, 'auto_approve');
  /* AGENT MCP: studio tools per run, served to the MCP server over the internal side door */
  const bridges = createBridges();
  /* STUDIO LIFE: every message between agents, kept whole; desk notes for agents who forget on purpose */
  const comms = createComms({ db, events, secretValues: secretValuesOf(secrets) });
  const desk = createDesk({ db, events, comms });
  const forgetAt = Number(process.env.AI_STUDIO_FORGET_AT);
  /* RUNNING: the one list of every live session, app and code run, per agent and per project */
  const running = createRunning({ secretValues: secretValuesOf(secrets) });
  const runtime = createRuntime({
    running,
    bridges,
    desk,
    ...(Number.isInteger(forgetAt) && forgetAt > 0 ? { forgetAt } : {}),
    db,
    store,
    events,
    runner,
    model,
    sandbox: config.sandbox,
    envFor: access.envFor,
    accessFor: access.agentAccess,
    foldersFor: access.foldersFor,
    liveAccess: { about: access.agentAccessOf, writeInto: access.syncDir },
    ports,
    toolkitsRoot: join(config.home, 'toolkits'),
    worktreesRoot: join(config.home, 'worktrees'),
    defaultCaps: caps.agent,
    shell,
    gitEnv: agentGitEnv(ghBin),
    autoApprove: autoApprove.get,
    /* reporter runs get file_report; its input is checked here (422 lists what's wrong) */
    reports: {
      canFile: reports.canFile,
      file: (run, input, extra) => reports.file(run, parse(ReportInputSchema, input), extra),
    },
  });
  /* runs the last server left running: interrupted (their chat turns get a reply once threads exist) */
  const interrupted = runtime.recover();
  onRuntime?.(runtime);
  /* the office's work clock: runs + the crew calls that never become runs */
  const clock = createWorkClock(db);
  clock.recover();
  /* the studio crew (orchestrator, Agent Creator): tool-less runs in a scratch dir, never a project folder */
  const crew = createCrew({
    running,
    bridges,
    clock,
    runner,
    model,
    scratchDir: join(config.home, 'scratch'),
    caps: caps.orchestrator,
  });
  const chat = createSetupChat({ store, events, crew });
  /* AGENT MCP: who is in the room, and agents calling each other into it */
  const room = createRoom({
    db,
    store,
    events,
    crew,
    sandbox: config.sandbox,
    helpCaps: caps.review,
    comms,
    /* the board is built further down; calls only come once the app is up */
    memoryOf: notesOf({
      runs: (id) => runsRepo(db).list(id),
      desk: (p, a) => desk.list(p, a),
      board: (id) => board.now(id),
    }),
    /* `call_agent` with work: true — handover: true from inside the caller's own build hands that item over (owner,
       branch, reviews follow the callee); a temporary lead's crew task stays on the lead's goal (main work); anyone
       else's is a side quest with one task for the callee (runs later, after the callee's main quest work) */
    addWork: (projectId, byId, calleeId, request, { goalId, handoverFrom }) => {
      const text = request.split('\n')[0]?.slice(0, 200) || request.slice(0, 200);
      /* the request also queues on the callee's own to-do list, in the order requests came */
      todos.add({ projectId, agentId: calleeId, fromId: byId, text: request });
      const toDirector = calleeId === store.projects.require(projectId).orchestratorId;
      const handed = handoverFrom ? dispatch.handOverFromRun(handoverFrom, byId, calleeId, request) : null;
      const [from, to] = [agentName(byId), agentName(calleeId)];
      if (handed && toDirector)
        return `'${handed.text}' — declined by ${from}: it is back with ${to}, waiting for a new owner on the same branch. ${from}: commit what you have and end your turn.`;
      if (handed) {
        seatForWork(store, projectId, calleeId, request);
        return `'${handed.text}' — handed over from ${from}: it is ${to}'s now, on the same branch, and its reviews look at their work. ${from}: commit what you have and end your turn.`;
      }
      /* the director never builds: their work waits on the board until they give it an owner */
      if (toDirector) {
        const parked = board.addForDirector(projectId, byId, { text, brief: request });
        return `'${parked.text}' — with ${to} on the whiteboard, waiting for a new owner.`;
      }
      const goal = goalId ? actions.work.goal(goalId) : null;
      if (goal && leadOf(calleeId, goal) === byId)
        return board.addCrewTask(projectId, goal.id, byId, { text, owner: calleeId, brief: request });
      seatForWork(store, projectId, calleeId, request);
      const side = board.addDirectGoal(projectId, byId, {
        text,
        tasks: [{ text, owner: calleeId, brief: request }],
        quest: 'side',
      });
      return side.summary || side.text;
    },
    leadOf: (goalId, agentId) => {
      const g = actions.work.goal(goalId);
      return g ? leadOf(agentId, g) : null;
    },
    goalOfRun: (runId) => actions.work.itemByRun(runId)?.goalId ?? null,
  });
  const creator = createCreator({ store, events, crew, room });
  /* the orchestrator's thread records goals and designs (threads are built below) */
  let threadsRef: ReturnType<typeof createThreads> | null = null;
  const agentName = (id: string) => store.agents.get(id)?.name ?? id;
  const workflows = createWorkflows({ store, events });
  const collaboration = createCollaboration({
    store,
    events,
    crew,
    workflows,
    onDesigned: ({ projectId, orchestratorId, reply, ask }) => {
      if (ask) threadsRef?.record(projectId, orchestratorId, { sender: 'user', text: ask });
      threadsRef?.record(projectId, orchestratorId, { sender: 'agent', text: reply });
    },
  });
  const features = createFeatures({ db, store, events });
  const dispatch = createDispatch({
    features,
    db,
    store,
    events,
    crew,
    runtime,
    ...(maxConcurrent === undefined ? {} : { maxConcurrent }),
    canFile: reports.canFile,
    filedBy: (runId) => reports.byRun(runId).length > 0,
    reportFor: (projectId, reportId) => {
      try {
        return reports.get(projectId, reportId);
      } catch {
        return null;
      }
    },
    worktrees: worktrees(join(config.home, 'worktrees')),
    /* a landing's tests hold one of the project's spare ports, like a run */
    landingTest: (projectId, itemId) =>
      testStep(() => {
        const holder = `landing:${itemId}`;
        return { port: ports.take(projectId, holder).port, release: () => ports.release(holder) };
      }),
    sandbox: config.sandbox,
    reviewCaps: caps.review,
    preflight,
    onPlanned: ({ projectId, goalText, goal, error }) => {
      const orch = store.projects.get(projectId)?.orchestratorId;
      if (!orch || !threadsRef) return;
      threadsRef.record(projectId, orch, { sender: 'user', text: goalText, goalId: goal?.id ?? null });
      threadsRef.record(
        projectId,
        orch,
        goal
          ? { sender: 'agent', text: planReply(goal, agentName), goalId: goal.id }
          : { sender: 'agent', kind: 'error', text: `I couldn’t plan that: ${error ?? 'no plan'}` },
      );
    },
    onSettled: (goal) => {
      const orch = store.projects.get(goal.projectId)?.orchestratorId;
      const text = settledLine(goal, agentName);
      if (orch && text) threadsRef?.record(goal.projectId, orch, { sender: 'agent', text, goalId: goal.id });
    },
    onStalled: createStallAlerts({
      store,
      events,
      comms,
      tell: (projectId, agentId, from, text) => !!runtime.tell(projectId, agentId, from, text),
    }),
  });
  dispatch.recover();
  /* RUNNING: stop one agent completely, or everything in a project (its queue first, so nothing new starts) */
  const stopper = createStopper({ running, cancelGoals: (projectId) => void dispatch.cancelAll(projectId) });
  /* status (live → needs → idle) and overall progress follow the event log on their own */
  const lifecycle = createLifecycle({ db, store, events });
  lifecycle.recover();
  /* GitHub: setup creates the repo by default, the user publishes / flips visibility, merges push (agents may push too) */
  const github = createGithub({
    db,
    store,
    events,
    sandbox: config.sandbox,
    gh: ghRun,
    ghBin,
    ...(gitEnv ? { gitEnv } : {}),
  });
  /* a project folder gone from disk comes back from its saved origin (at boot, or the restore route); renames */
  const projectFolders = createProjectFolders({
    db,
    store,
    sandbox: config.sandbox,
    ghBin,
    log: app.log,
    ...(gitEnv ? { gitEnv } : {}),
  });
  if (restoreMissingFolders) void projectFolders.restoreAllMissing();
  /* merges into AI Studio itself reinstall the Mac app, so Spotlight opens the newest build — held while agents work */
  const installer = selfInstall
    ? createSelfInstall({
        bus: events.bus,
        isStudio: studioProject(store, config.sandbox, selfInstall.repo),
        isBehind: selfInstall.isBehind,
        install: selfInstall.install,
        isBusy: running.busy,
        log: app.log,
      })
    : null;
  const build =
    selfInstall && installer
      ? (): BuildReport => ({
          running: selfInstall.running,
          installed: selfInstall.installed(),
          install: installer.status(),
        })
      : null;
  const health = createHealth({ db, store, events, crew, sandbox: config.sandbox, gh });
  /* team rebuilds: plan → confirm card → apply (one tx) → Undo */
  const rebuilds = createRebuilds({
    store,
    events,
    stopRun: (projectId, runId) => {
      try {
        runtime.cancel(projectId, runId);
      } catch {
        /* already ended */
      }
    },
  });
  /* the director staffs the project from chat (existing Cast agents only); Rearrange brings people back */
  const staffing = createStaffing({ store, events });
  /* One-Step Team Building: the approved requests the director hands to the Agent Creator, and what they built */
  const teamRequests = teamRequestsRepo(db);
  const teamBuilds = createTeamBuild({
    store,
    requests: teamRequests,
    events,
    staffing,
    persist: creator.persist,
    /* threads are built below; a build only runs in an agent's run, by then they exist */
    tellDirector: (projectId, directorId, text, teamRequestId) =>
      threadsRef?.record(projectId, directorId, { sender: 'agent', text, teamRequestId }),
  });
  /* the director edits the whiteboard and the features list itself (its chat turns' only tools) */
  const board = createBoard({ db, store, port: dispatch.board, waitingOn: runtime.waitingOn });
  /* the office icon: uploaded, or linked to an icon file in the project folder (route + director tool) */
  const portraits = createPortraits({ db, store, events, home: config.home, sandbox: config.sandbox });
  /* "stop Jony" / "stop everything" from the office chat */
  const stops = createDirectorStop({
    store,
    running,
    stopper,
    leaveNote: (projectId, agentId, fromId, message) =>
      desk.save(projectId, agentId, null, {
        where: `Stopped by ${store.agents.get(fromId)?.name ?? 'a leader'}; my chat and saved work are kept.`,
        doing: 'Nothing — stopped partway.',
        next: message.slice(0, 2000),
      }),
  });
  const actions = {
    store,
    work: workRepo(db),
    stops,
    tell: (projectId: string, agentId: string, from: string, text: string) =>
      !!runtime.tell(projectId, agentId, from, text),
    /* "carry on": the director continues a stopped goal where it was */
    resumeGoal: (projectId: string, goalId: string) => dispatch.resume(projectId, goalId),
    /* the director asks someone on the project: a call from the director (no approval; the office shows it).
       `work`: the work it hands over, as it goes on the whiteboard (the call's framing stays out of the brief) */
    ask: (projectId: string, directorId: string, to: string, request: string, work?: string) =>
      room.call(
        { scope: 'project', ownerId: projectId, agentId: directorId, chain: [] },
        {
          agent: to,
          request,
          why: work ? 'take on work for the user' : 'answer a question for the user',
          ...(work ? { work: true, task: work } : {}),
        },
      ),
  };
  /* any agent pages the user; the director can also page when a goal ends */
  const pager = createPager({
    comms,
    events,
    goals: (projectId) => actions.work.goals(projectId),
    todos: () => todos,
  });
  /* each agent's saved to-do list; a `notify` item pages the user when it is ticked off */
  const todos = createTodos({ db, events, onNotify: (t) => pager.notify(t) });
  const threads = createThreads({
    /* mail and creatorChats are built after threads; these run only in a chat turn, by then they exist */
    /* each use lands in the object-use log (usage/usage.ts) */
    directorTools: (projectId, directorId, turn) =>
      tracked(
        [
          ...whiteboardTools(board, projectId, directorId),
          ...featureTools(features, store, projectId),
          iconTool(portraits, store, projectId),
          ...actionTools(actions, projectId, directorId),
          creatorHandoffTool(
            {
              ...actions,
              requests: teamRequests,
              chat: (pid, did) => threadsRef?.get(pid, did).messages ?? [],
            },
            projectId,
            directorId,
          ),
          ...teamTools({ staffing, rebuilds }, projectId, directorId, turn),
          ...workflowTools(
            { workflows, store, note: board.note, goalWorkflow: board.workflowOfGoal },
            projectId,
            directorId,
          ),
          ...questionTools({ store, runtime }, projectId),
          ...mail.directorTools(projectId, directorId),
          ...pagerTools(pager, projectId, directorId),
          ...todoTools(todos, agentName, projectId, directorId),
          hireTool(creatorChats, () => ({
            name: store.agents.get(directorId)?.name ?? 'The director',
            projectName: store.projects.get(projectId)?.name ?? 'this project',
            projectId,
            agentId: directorId,
          })),
        ],
        { projectId, agentId: directorId },
        (pid, e) => events.append('project', pid, e),
      ),
    db,
    store,
    events,
    runtime,
    runningNow: stops.runningNow,
    liveSessions: (projectId) => running.list({ projectId }).filter((i) => i.kind === 'session'),
    features,
    health,
    reports,
    secretValues: secretValuesOf(secrets),
    orchestratorCaps: caps.orchestrator,
    rebuilds,
  });
  threadsRef = threads;
  /* someone finished a step → they tell the director, who decides what the user hears (chat, page or keep) */
  const reportIn = createReportIn({ db, store, events, crew, threads, comms });
  const pages = createPages({ db, store });
  /* STUDIO LIFE: the mailbox — HQ is the project in meta 'hq_project'; the director triages new mail on its own */
  const hq = metaValue(db, 'hq_project');
  const mail = createMail({
    db,
    store,
    events,
    crew,
    comms,
    hq: () => {
      const id = hq.get();
      return id && store.projects.get(id) ? id : null;
    },
    startWork: (projectId, goal) => dispatch.start(projectId, goal, undefined, { fromChat: true }),
    say: (projectId, directorId, text, goalId) =>
      threads.record(projectId, directorId, { sender: 'agent', text, goalId: goalId ?? null }),
  });
  /* Tinker's design chats; HQ's agents may propose new agents into them */
  const creatorChats = createCreatorChat({
    db,
    store,
    crew,
    creator,
    scratchDir: join(config.home, 'scratch'),
    events,
  });
  /* continue chat turns a restart cut off — only now: the director's tools use mail and creatorChats (built above) */
  threads.recover(interrupted);
  /* a parked question survives only when work resumes its session (a queued item; continued turns are live):
     the rest — hand-started runs, reviews, guests — close now instead of swallowing an answer later */
  runtime.adoptCarriers((runId) => actions.work.willResume(runId));
  /* every agent run's studio tools: the room (call_agent, comms_log), its feature, mail when it may (+ propose_agent at HQ) */
  runtime.setStudioTools(({ projectId, agentId, runId, cwd }) => [
    /* the room finds the run's goal when a tool is used: a temporary lead there leads the crew */
    ...room.tools({ scope: 'project', ownerId: projectId, agentId, chain: [], runId }),
    ...runningTools(running, { projectId, agentId, runId }),
    ...historyTools(db, { projectId, agentId, runId }),
    agentFeatureTool({ features, work: actions.work }, { projectId, runId }),
    proposeFeatureTool(features, { projectId, agentId }),
    cantDoTool(
      {
        decline: dispatch.declineFromRun,
        tell: (it, text) =>
          threads.record(it.projectId, it.agentId, { sender: 'agent', text, goalId: it.goalId }),
        page: (it, text) => pager.page(it.projectId, it.agentId, text, { itemId: it.id, goalId: it.goalId }),
        name: agentName,
      },
      { agentId, runId },
    ),
    ...mail.tools(projectId, agentId),
    pageTool(pager, projectId, agentId),
    ...todoTools(todos, agentName, projectId, agentId),
    backupTool({
      /* only a folder the agent may change needs a backup */
      foldersFor: () =>
        access
          .foldersFor(projectId)
          .filter((f) => f.write)
          .map((f) => f.path),
      backupsDir: join(config.home, 'backups', projectId),
    }),
    commitUntrackedTool({
      repoFor: () => resolveInSandbox(config.sandbox ?? '', store.projects.require(projectId).folder ?? ''),
    }),
    /* .mcp.json is off-limits to file tools; the user approved writing it in these projects only */
    ...(mayWriteMcpConfig(store.projects.get(projectId)?.name) ? [mcpConfigTool({ root: cwd })] : []),
    /* a team captain stops and tells their own team, a temporary lead their crew (the director: the whole project) */
    ...leadTools(actions, projectId, agentId, actions.work.goals(projectId)),
    ...(store.agents.get(agentId)?.kind === 'creator' ? [teamBuildTool(teamBuilds, projectId, agentId)] : []),
    ...(hq.get() === projectId
      ? [
          proposeTool(creatorChats, () => ({
            name: store.agents.get(agentId)?.name ?? 'An agent',
            projectName: store.projects.get(projectId)?.name ?? 'HQ',
            projectId,
            agentId,
          })),
        ]
      : []),
  ]);
  /* the project's own app (its dev server), on the user's Mac; stopped with the server */
  const apps = createAppRunner({
    store,
    events,
    sandbox: config.sandbox,
    secretValues: secretValuesOf(secrets),
    ports,
    running,
  });
  /* the Start button: open the newest built desktop app, or start the website and give its localhost link */
  const starter = createProjectStarter({ apps, cargoTarget, listening, openApp });
  /* the ask_user MCP server calls back here; learn our own address once listening */
  app.addHook('onListen', async () => {
    const a = app.server.address();
    if (a && typeof a === 'object') {
      const url = `http://${a.family === 'IPv6' ? `[${a.address}]` : a.address}:${a.port}`;
      runtime.setBaseUrl(url);
      bridges.setBaseUrl(url);
    }
  });
  app.addHook('preClose', async () => {
    lifecycle.stop();
    comms.stop();
    reportIn.stop();
    pager.stop();
    github.stop();
    installer?.stop();
    for (const res of open) res.end();
    /* dispatch first, so no run starts after the runtime's stop; again after, for what the runs' ends
       started (a merge back) — the database closes only once all of it has landed */
    await Promise.all([dispatch.close(), runtime.shutdown(), apps.stopAll()]);
    await dispatch.close();
  });

  app.setErrorHandler((err, _req, reply) => {
    if (err instanceof AppError) return reply.status(err.status).send(err.toBody());
    const status = (err as { statusCode?: number }).statusCode;
    /* Fastify's own 4xx (bad JSON, wrong content type, body too large…) */
    if (status && status >= 400 && status < 500) {
      const message = err instanceof Error ? err.message : 'Bad request';
      return reply.status(status).send({ error: { code: 'bad_request', message } });
    }
    app.log.error(err);
    return reply.status(500).send({ error: { code: 'internal', message: 'Internal server error' } });
  });
  app.setNotFoundHandler((req, reply) =>
    reply.status(404).send({ error: { code: 'not_found', message: `No route ${req.method} ${req.url}` } }),
  );

  trackUserActivity(app, {
    markUserActive: (projectId) => store.projects.markUserActive(projectId),
  });
  app.register(healthRoutes({ config, db, build }));
  for (const routes of [roleRoutes, draftRoutes]) app.register(routes(store));
  app.register(projectRoutes(store, portraits));
  const teamWays = createTeamWorkflows({ store, events });
  app.register(teamRoutes({ store, ways: teamWays }));
  app.register(trashRoutes({ store, teamWays }));
  app.register(teamWorkflowRoutes(teamWays));
  app.register(
    agentRoutes({
      store,
      teamWays,
      edits: createAgentEdits({ store, events }),
      copies: createKinCopies({ store }),
      shell,
      reporter: (a) => reports.canFile(a),
    }),
  );
  app.register(blueprintRoutes({ config }));
  app.register(setterRoutes({ store, config, events, github, clock }));
  app.register(timeRoutes({ store, clock }));
  app.register(performanceRoutes({ db, store }));
  app.register(contextRoutes({ db, store }));
  app.register(timesheetRoutes({ db, store }));
  app.register(portraitRoutes({ portraits }));
  app.register(githubRoutes({ github }));
  app.register(projectFolderRoutes({ folders: projectFolders }));
  app.register(settingsRoutes({ github, autoApprove, hq, store }));
  app.register(mailRoutes({ mail }));
  app.register(creatorChatRoutes({ chats: creatorChats }));
  app.register(
    eventRoutes({ store, events, open, dev, ...(heartbeatMs === undefined ? {} : { heartbeatMs }) }),
  );
  app.register(credentialRoutes({ cabinet: theCabinet }));
  app.register(accessesRoutes({ cabinet: theCabinet, access, pickFolder: pickFolder ?? undefined }));
  app.register(runRoutes({ runtime, pages, ...(longPollMs === undefined ? {} : { longPollMs }) }));
  app.register(
    chatRoutes({
      db,
      store,
      replyInChat: createChatReplier(crew),
      chatWork: createChatWork({ db, store, board }),
    }),
  );
  app.register(recapRoutes({ db, store, recapChat: createRecapper(crew) }));
  app.register(commsRoutes({ comms }));
  app.register(deskRoutes({ desk, store }));
  app.register(todoRoutes({ todos, store }));
  app.register(usageRoutes({ db, store }));
  app.register(creditsRoutes({ credits, open, ...(heartbeatMs === undefined ? {} : { heartbeatMs }) }));
  app.register(rebuildRoutes({ rebuilds, staffing, store }));
  app.register(teamRequestRoutes({ builds: teamBuilds }));
  app.register(guestRoutes({ guests: createGuests({ store, events, room, comms, runtime }) }));
  app.register(principlesRoutes({ principles: createPrinciples({ store, sandbox: config.sandbox }) }));
  app.register(bridgeRoutes({ bridges, ...(longPollMs === undefined ? {} : { longPollMs }) }));
  app.register(
    crewRoutes({
      chat,
      creator,
      dispatch,
      findAgent: (id) => store.agents.get(id) ?? null,
      nameOf: shortName(store),
    }),
  );
  app.register(projectHealthRoutes({ health, apps, github }));
  app.register(appRoutes({ apps, starter }));
  app.register(runningRoutes({ running, stopper, store }));
  app.register(portRoutes({ store, ports, apps, db }));
  app.register(collaborationRoutes({ collaboration, workflows }));
  app.register(featureRoutes({ features }));
  app.register(threadRoutes({ threads }));
  app.register(reportRoutes({ reports }));
  app.register(officeRoutes({ office: createOffice({ db, store, progressOf: lifecycle.progressOf }) }));
  return app;
}
