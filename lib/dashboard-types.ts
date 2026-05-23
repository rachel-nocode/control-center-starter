export type Status = "active" | "standby" | "paused";

export type Build = {
  id: string;
  name: string;
  tag: string;
  status: Status;
};

export type Todo = {
  id: string;
  text: string;
  done: boolean;
  pri: "" | "hi";
};

export type LogLevel = "ok" | "info" | "warn" | "err";

export type LogEntry = {
  ts: string;
  lvl: LogLevel;
  msg: string;
};

export type DashboardState = {
  todos: Todo[];
  builds: Build[];
  logs: LogEntry[];
  updatedAt: string;
};

export const DEFAULT_BUILDS: Build[] = [
  { id: "b1", name: "Project Alpha", tag: "v0.1.0", status: "active" },
  { id: "b2", name: "Side Quest", tag: "beta", status: "active" },
  { id: "b3", name: "Idea Vault", tag: "concept", status: "standby" },
];

export const DEFAULT_TODOS: Todo[] = [
  { id: "t1", text: "Set up your API keys in .env.local", done: false, pri: "hi" },
  { id: "t2", text: "Customize branding in lib/config.ts", done: false, pri: "hi" },
  { id: "t3", text: "Add your first real objective", done: false, pri: "" },
  { id: "t4", text: "Rename default projects to yours", done: false, pri: "" },
];

export const DEFAULT_LOGS: LogEntry[] = [
  { ts: "2026-01-01 09:00:00", lvl: "info", msg: "Command center initialized · awaiting configuration" },
  { ts: "2026-01-01 09:00:01", lvl: "ok", msg: "Template loaded · open AGENTS.md and ask your agent to personalize" },
];

export function defaultState(): DashboardState {
  return {
    todos: DEFAULT_TODOS,
    builds: DEFAULT_BUILDS,
    logs: DEFAULT_LOGS,
    updatedAt: new Date().toISOString(),
  };
}
