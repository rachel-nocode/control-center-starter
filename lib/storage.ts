import { promises as fs } from "fs";
import path from "path";
import {
  DEFAULT_BUILDS,
  DEFAULT_LOGS,
  DEFAULT_TODOS,
  defaultState,
  type DashboardState,
} from "./dashboard-types";

export type { Build, DashboardState, LogEntry, LogLevel, Todo } from "./dashboard-types";
export { DEFAULT_BUILDS, DEFAULT_LOGS, DEFAULT_TODOS, defaultState } from "./dashboard-types";

const DATA_DIR = path.join(process.cwd(), "data");
const STATE_FILE = path.join(DATA_DIR, "dashboard.json");

async function ensureDataDir() {
  await fs.mkdir(DATA_DIR, { recursive: true });
}

export async function readState(): Promise<DashboardState> {
  try {
    await ensureDataDir();
    const raw = await fs.readFile(STATE_FILE, "utf-8");
    const parsed = JSON.parse(raw) as Partial<DashboardState>;
    return {
      todos: parsed.todos ?? DEFAULT_TODOS,
      builds: (parsed.builds ?? DEFAULT_BUILDS).map((b, i) => ({
        id: b.id ?? `b-${i}`,
        name: b.name,
        tag: b.tag,
        status: b.status,
      })),
      logs: parsed.logs ?? DEFAULT_LOGS,
      updatedAt: parsed.updatedAt ?? new Date().toISOString(),
    };
  } catch {
    const state = defaultState();
    await writeState(state);
    return state;
  }
}

export async function writeState(state: DashboardState): Promise<DashboardState> {
  await ensureDataDir();
  const next = { ...state, updatedAt: new Date().toISOString() };
  await fs.writeFile(STATE_FILE, JSON.stringify(next, null, 2) + "\n", "utf-8");
  return next;
}
