"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Build, LogEntry, LogLevel, Todo } from "@/lib/dashboard-types";
import { DEFAULT_BUILDS, DEFAULT_LOGS, DEFAULT_TODOS } from "@/lib/dashboard-types";
import { appConfig, BANNER, ROCKET } from "@/lib/config";

const STATUSES = ["active", "standby", "paused"] as const;
type Status = (typeof STATUSES)[number];
const STATUS_LABEL: Record<Status, string> = {
  active: "ACTIVE",
  standby: "STANDBY",
  paused: "PAUSED",
};

type YTStats = {
  subscribers: number | null;
  views: number | null;
  latestTitle: string | null;
  ctr: string | null;
  channelTitle?: string | null;
  error?: string;
};
type XStats = {
  followers: number | null;
  impressions: number | null;
  engagementRate: string | null;
  repliesToday: number | null;
  username?: string | null;
  error?: string;
};

const pad = (n: number) => String(n).padStart(2, "0");
const fmtTs = (d: Date) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(
    d.getMinutes()
  )}:${pad(d.getSeconds())}`;
const shortN = (n: number) => {
  if (n >= 1e6) return (n / 1e6).toFixed(1) + "M";
  if (n >= 1e3) return (n / 1e3).toFixed(1) + "K";
  return String(n);
};
const fmtComma = (n: number) => n.toLocaleString("en-US");
const uid = (prefix: string) => `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

type SaveStatus = "loading" | "idle" | "saving" | "saved" | "error";

function useDashboardState() {
  const [todos, setTodos] = useState<Todo[]>(DEFAULT_TODOS);
  const [builds, setBuilds] = useState<Build[]>(DEFAULT_BUILDS);
  const [logs, setLogs] = useState<LogEntry[]>(DEFAULT_LOGS);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("loading");
  const loaded = useRef(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const r = await fetch("/api/state", { cache: "no-store" });
        if (!r.ok) throw new Error("load failed");
        const data = (await r.json()) as { todos?: Todo[]; builds?: Build[]; logs?: LogEntry[] };
        if (cancelled) return;
        if (data.todos) setTodos(data.todos);
        if (data.builds) setBuilds(data.builds);
        if (data.logs) setLogs(data.logs);
        loaded.current = true;
        setSaveStatus("saved");
      } catch {
        if (!cancelled) {
          loaded.current = true;
          setSaveStatus("error");
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!loaded.current) return;
    setSaveStatus("saving");
    const t = setTimeout(async () => {
      try {
        const r = await fetch("/api/state", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ todos, builds, logs }),
        });
        if (!r.ok) throw new Error("save failed");
        setSaveStatus("saved");
      } catch {
        setSaveStatus("error");
      }
    }, 350);
    return () => clearTimeout(t);
  }, [todos, builds, logs]);

  return { todos, setTodos, builds, setBuilds, logs, setLogs, saveStatus };
}

export default function CommandCenter() {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    const tick = () => setNow(new Date());
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  const dateStr = useMemo(() => {
    if (!now) return "— — —";
    const months = ["JAN","FEB","MAR","APR","MAY","JUN","JUL","AUG","SEP","OCT","NOV","DEC"];
    const dow = ["SUN","MON","TUE","WED","THU","FRI","SAT"];
    return `${dow[now.getDay()]} · ${pad(now.getDate())} ${months[now.getMonth()]} ${now.getFullYear()}`;
  }, [now]);

  const { todos, setTodos, builds, setBuilds, logs, setLogs, saveStatus } = useDashboardState();

  const buildCounts = useMemo(() => {
    const c = { active: 0, standby: 0, paused: 0 };
    builds.forEach((b) => c[b.status]++);
    return c;
  }, [builds]);

  const [todoInput, setTodoInput] = useState("");
  const [editingTodoId, setEditingTodoId] = useState<string | null>(null);
  const [editingTodoText, setEditingTodoText] = useState("");
  const todoDone = todos.filter((t) => t.done).length;
  const todoPct = todos.length ? (todoDone / todos.length) * 100 : 0;

  const [logInput, setLogInput] = useState("");
  const [currentLvl, setCurrentLvl] = useState<LogLevel>("ok");
  const [logExpanded, setLogExpanded] = useState(false);
  const logScreenRef = useRef<HTMLDivElement | null>(null);

  const [buildInput, setBuildInput] = useState({ name: "", tag: "" });
  const [editingBuildId, setEditingBuildId] = useState<string | null>(null);
  const [editingBuild, setEditingBuild] = useState({ name: "", tag: "" });

  useEffect(() => {
    if (logExpanded && logScreenRef.current) {
      logScreenRef.current.scrollTop = logScreenRef.current.scrollHeight;
    }
  }, [logs, logExpanded]);

  const pushLog = useCallback(
    (msg: string, lvl: LogLevel = "info") => {
      setLogs((prev) => {
        const next = [...prev, { ts: fmtTs(new Date()), lvl, msg }];
        return next.length > 128 ? next.slice(-128) : next;
      });
    },
    [setLogs]
  );

  const cycleBuild = (id: string) => {
    setBuilds((prev) =>
      prev.map((b) => {
        if (b.id !== id) return b;
        const cur = STATUSES.indexOf(b.status);
        const status = STATUSES[(cur + 1) % STATUSES.length];
        pushLog(`${b.name} → ${STATUS_LABEL[status]}`, "info");
        return { ...b, status };
      })
    );
  };

  const toggleTodo = (id: string) => {
    if (editingTodoId === id) return;
    setTodos((prev) =>
      prev.map((t) => {
        if (t.id !== id) return t;
        const flipped = { ...t, done: !t.done };
        if (flipped.done) pushLog(`Objective complete: ${t.text}`, "ok");
        return flipped;
      })
    );
  };

  const deleteTodo = (id: string) => {
    setTodos((prev) => {
      const target = prev.find((t) => t.id === id);
      if (target) pushLog(`Objective dropped: ${target.text}`, "warn");
      return prev.filter((t) => t.id !== id);
    });
    if (editingTodoId === id) setEditingTodoId(null);
  };

  const startEditTodo = (t: Todo, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingTodoId(t.id);
    setEditingTodoText(t.text);
  };

  const saveEditTodo = () => {
    const v = editingTodoText.trim();
    if (!v || !editingTodoId) {
      setEditingTodoId(null);
      return;
    }
    setTodos((prev) =>
      prev.map((t) => (t.id === editingTodoId ? { ...t, text: v } : t))
    );
    pushLog(`Objective updated: ${v}`, "info");
    setEditingTodoId(null);
  };

  const toggleTodoPri = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setTodos((prev) =>
      prev.map((t) => (t.id === id ? { ...t, pri: t.pri === "hi" ? "" : "hi" } : t))
    );
  };

  const addTodo = () => {
    const v = todoInput.trim();
    if (!v) return;
    setTodos((prev) => [...prev, { id: uid("t"), text: v, done: false, pri: "" }]);
    pushLog(`Objective queued: ${v}`, "info");
    setTodoInput("");
  };

  const sendLog = () => {
    const v = logInput.trim();
    if (!v) return;
    pushLog(v, currentLvl);
    setLogInput("");
  };

  const addBuild = () => {
    const name = buildInput.name.trim();
    const tag = buildInput.tag.trim() || "new";
    if (!name) return;
    setBuilds((prev) => [...prev, { id: uid("b"), name, tag, status: "active" }]);
    pushLog(`Project added: ${name}`, "ok");
    setBuildInput({ name: "", tag: "" });
  };

  const deleteBuild = (id: string) => {
    setBuilds((prev) => {
      const target = prev.find((b) => b.id === id);
      if (target) pushLog(`Project removed: ${target.name}`, "warn");
      return prev.filter((b) => b.id !== id);
    });
    if (editingBuildId === id) setEditingBuildId(null);
  };

  const startEditBuild = (b: Build) => {
    setEditingBuildId(b.id);
    setEditingBuild({ name: b.name, tag: b.tag });
  };

  const saveEditBuild = () => {
    const name = editingBuild.name.trim();
    const tag = editingBuild.tag.trim();
    if (!name || !editingBuildId) {
      setEditingBuildId(null);
      return;
    }
    setBuilds((prev) =>
      prev.map((b) =>
        b.id === editingBuildId ? { ...b, name, tag: tag || b.tag } : b
      )
    );
    pushLog(`Project updated: ${name}`, "info");
    setEditingBuildId(null);
  };

  const [yt, setYt] = useState<YTStats | null>(null);
  const [x, setX] = useState<XStats | null>(null);
  const [ytErr, setYtErr] = useState<string | null>(null);
  const [xErr, setXErr] = useState<string | null>(null);
  const analyticsLoaded = useRef(false);

  useEffect(() => {
    if (analyticsLoaded.current) return;
    analyticsLoaded.current = true;
    let cancelled = false;
    (async () => {
      try {
        const r = await fetch("/api/youtube", { cache: "no-store" });
        const data = (await r.json()) as YTStats;
        if (cancelled) return;
        if (data.error) {
          setYtErr(data.error);
          pushLog(`YT relay: ${data.error}`, "warn");
        } else {
          setYt(data);
          pushLog(`YT uplink: ${data.channelTitle ?? "channel"} · ${data.subscribers ?? 0} subs`, "ok");
        }
      } catch (e) {
        const msg = e instanceof Error ? e.message : "unknown";
        setYtErr(msg);
        pushLog(`YT relay failed: ${msg}`, "err");
      }
      try {
        const r = await fetch("/api/twitter", { cache: "no-store" });
        const data = (await r.json()) as XStats;
        if (cancelled) return;
        if (data.error) {
          setXErr(data.error);
          pushLog(`X relay: ${data.error}`, "warn");
        } else {
          setX(data);
          pushLog(`X uplink: @${data.username ?? "?"} · ${data.followers ?? 0} followers`, "ok");
        }
      } catch (e) {
        const msg = e instanceof Error ? e.message : "unknown";
        setXErr(msg);
        pushLog(`X relay failed: ${msg}`, "err");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [pushLog]);

  const ytSubsDisplay = yt?.subscribers != null ? shortN(yt.subscribers) : "—";
  const ytSubsRaw = yt?.subscribers != null ? fmtComma(yt.subscribers) : ytErr ?? "no key";
  const ytTitle = yt?.latestTitle ?? (ytErr ?? "awaiting transmission");
  const ytViewsRaw = yt?.views != null ? fmtComma(yt.views) : ytErr ?? "—";
  const ytCtr = yt?.ctr ?? "—";

  const xFollowDisplay = x?.followers != null ? shortN(x.followers) : "—";
  const xFollowRaw = x?.followers != null ? fmtComma(x.followers) : xErr ?? "no key";
  const xReplies = x?.repliesToday != null ? String(x.repliesToday) : (xErr ?? "—");
  const xEng = x?.engagementRate ?? "—";
  const xImp = x?.impressions != null ? `${fmtComma(x.impressions)} / 24h` : "—";

  const clockH = now ? pad(now.getHours()) : "00";
  const clockM = now ? pad(now.getMinutes()) : "00";
  const clockS = now ? pad(now.getSeconds()) : "00";

  const saveLabel =
    saveStatus === "loading"
      ? "LOADING…"
      : saveStatus === "saving"
        ? "SAVING…"
        : saveStatus === "saved"
          ? "SYNCED"
          : "SAVE ERR";

  const recentLogs = logs.slice(-3);

  return (
    <>
      <div className="vignette" />
      <div className="app">
        <div className="top-strip">
          <div className="l">
            <span><span className="live-dot" /> &nbsp;UPLINK STABLE</span>
            <span className="sep">//</span>
            <span>NODE <b style={{ color: "var(--orange)" }}>{appConfig.nodeId}</b></span>
            <span className="sep">//</span>
            <span>DATA <b style={{ color: saveStatus === "error" ? "var(--red)" : "var(--green)" }}>{saveLabel}</b></span>
          </div>
          <div className="r">
            <span>SIGNAL <b style={{ color: "var(--cyan)" }}>●●●○</b></span>
            <span className="sep">//</span>
            <span>OPS <b style={{ color: "var(--orange)" }}>{pad(builds.length + 1)}</b></span>
            <span className="sep">//</span>
            <span className="blink">REC</span>
          </div>
        </div>

        <div className="banner-wrap">
          <pre className="banner" aria-label={appConfig.appName}>{BANNER}</pre>
          <pre className="rocket">{ROCKET.replace("|MC|", `|${appConfig.appShort}|`)}</pre>
          <div className="banner-foot">
            <span>░░▒▓█ {appConfig.tagline} █▓▒░░</span>
            <span className="codes">CLEARANCE: ORANGE // CALLSIGN: {appConfig.callsign}</span>
            <span className="header-datetime">
              <span className="header-clock">
                {clockH}:{clockM}<span className="sec">:{clockS}</span>
              </span>
              <span className="header-date">{dateStr}</span>
            </span>
          </div>
        </div>

        <div className="analytics-band">
          <div className="analytics-band-label">▣ CHANNEL ANALYTICS // LIVE FEED</div>
          <div className="analytics-grid">
            <section className="tile cy tile-yt tile-analytics">
              <span className="corner tl">┌</span><span className="corner tr">┐</span>
              <span className="corner bl">└</span><span className="corner br">┘</span>
              <div className="tile-label">◉ YouTube</div>
              <div className="tile-sublabel">{yt ? "RX LIVE" : ytErr ? "RX OFFLINE" : "RX WAIT"}</div>

              <div className="small-stat">
                <span className="big">{ytSubsDisplay}</span>
                <span className="label">subscribers <span className="signal-bars"><i /><i /><i /><i /></span></span>
              </div>

              <div className="readout" style={{ marginTop: 6 }}>
                <div className="row">
                  <span className="k">// SUBS</span>
                  <span className="v"><span className="term-text">{ytSubsRaw}</span></span>
                </div>
                <div className="row">
                  <span className="k">// LATEST</span>
                  <span className="v"><span className="term-text">{ytTitle}</span></span>
                </div>
                <div className="row">
                  <span className="k">// VIEWS</span>
                  <span className="v"><span className="term-text">{ytViewsRaw}</span></span>
                </div>
                <div className="row">
                  <span className="k">// CTR</span>
                  <span className="v"><span className="term-text">{ytCtr}</span></span>
                </div>
              </div>
            </section>

            <section className="tile tile-x tile-analytics">
              <span className="corner tl">┌</span><span className="corner tr">┐</span>
              <span className="corner bl">└</span><span className="corner br">┘</span>
              <div className="tile-label">✕ X / Twitter</div>
              <div className="tile-sublabel">{x ? "CHANNEL OPEN" : xErr ? "CHANNEL DOWN" : "CHANNEL WAIT"}</div>

              <div className="small-stat">
                <span className="big">{xFollowDisplay}</span>
                <span className="label">followers <span className="signal-bars"><i /><i /><i /><i /></span></span>
              </div>

              <div className="readout" style={{ marginTop: 6 }}>
                <div className="row">
                  <span className="k">// FOLLOW</span>
                  <span className="v"><span className="term-text">{xFollowRaw}</span></span>
                </div>
                <div className="row">
                  <span className="k">// REPLIES</span>
                  <span className="v"><span className="term-text">{xReplies}</span></span>
                </div>
                <div className="row">
                  <span className="k">// ENG_RATE</span>
                  <span className="v"><span className="term-text">{xEng}</span></span>
                </div>
                <div className="row">
                  <span className="k">// IMPRESSIONS</span>
                  <span className="v"><span className="term-text">{xImp}</span></span>
                </div>
              </div>
            </section>
          </div>
        </div>

        <div className="grid">
          <section className="tile tile-launch">
            <span className="corner tl">┌</span><span className="corner tr">┐</span>
            <span className="corner bl">└</span><span className="corner br">┘</span>
            <div className="tile-label">▶ Daily Objectives</div>
            <div className="tile-sublabel">{dateStr}</div>

            <div className="todo-add">
              <span className="prompt">+&gt;</span>
              <input
                value={todoInput}
                onChange={(e) => setTodoInput(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") addTodo(); }}
                placeholder="ADD MISSION OBJECTIVE…"
                maxLength={120}
              />
              <button type="button" onClick={addTodo}>QUEUE</button>
            </div>

            <div className="todo-list">
              {todos.length === 0 && (
                <div className="empty-hint">No objectives queued. Add one above.</div>
              )}
              {todos.map((t) => (
                <div
                  className={`todo${t.done ? " done" : ""}${editingTodoId === t.id ? " editing" : ""}`}
                  key={t.id}
                  onClick={() => toggleTodo(t.id)}
                >
                  <span className="check">{t.done ? "✕" : ""}</span>
                  {editingTodoId === t.id ? (
                    <input
                      className="todo-edit-input"
                      value={editingTodoText}
                      onChange={(e) => setEditingTodoText(e.target.value)}
                      onClick={(e) => e.stopPropagation()}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") saveEditTodo();
                        if (e.key === "Escape") setEditingTodoId(null);
                      }}
                      onBlur={saveEditTodo}
                      autoFocus
                    />
                  ) : (
                    <span className="label">{t.text}</span>
                  )}
                  <span
                    className={`pri ${t.pri}`}
                    onClick={(e) => toggleTodoPri(t.id, e)}
                    title="toggle priority"
                  >
                    {t.pri === "hi" ? "!! HIGH" : "— STD"}
                  </span>
                  <div className="todo-actions">
                    <button
                      type="button"
                      className="act"
                      title="edit"
                      onClick={(e) => startEditTodo(t, e)}
                    >✎</button>
                    <button
                      type="button"
                      className="del"
                      title="delete"
                      onClick={(e) => { e.stopPropagation(); deleteTodo(t.id); }}
                    >×</button>
                  </div>
                </div>
              ))}
            </div>

            <div className="todo-foot">
              <span>COMPLETE <b style={{ color: "var(--orange)" }}>{todoDone} / {todos.length}</b></span>
              <div className="progress-bar"><div className="fill" style={{ width: `${todoPct}%` }} /></div>
              <span>{Math.round(todoPct)}% DONE</span>
            </div>
          </section>

          <section className="tile vi tile-builds">
            <span className="corner tl">┌</span><span className="corner tr">┐</span>
            <span className="corner bl">└</span><span className="corner br">┘</span>
            <div className="tile-label">▲ Projects</div>
            <div className="tile-sublabel">FLEET: {pad(builds.length)}</div>

            <div className="divider"><span className="vi">░▒▓█</span> click ● to cycle status <span className="vi">█▓▒░</span></div>

            <div className="build-list">
              {builds.map((b) => (
                <div className="build" key={b.id}>
                  <span
                    className={`dot ${b.status === "active" ? "" : b.status}`}
                    title="cycle status"
                    onClick={() => cycleBuild(b.id)}
                  />
                  {editingBuildId === b.id ? (
                    <div className="build-edit">
                      <input
                        value={editingBuild.name}
                        onChange={(e) => setEditingBuild((p) => ({ ...p, name: e.target.value }))}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") saveEditBuild();
                          if (e.key === "Escape") setEditingBuildId(null);
                        }}
                        placeholder="Project name"
                        autoFocus
                      />
                      <input
                        value={editingBuild.tag}
                        onChange={(e) => setEditingBuild((p) => ({ ...p, tag: e.target.value }))}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") saveEditBuild();
                          if (e.key === "Escape") setEditingBuildId(null);
                        }}
                        placeholder="tag"
                      />
                      <button type="button" className="act" onClick={saveEditBuild}>✓</button>
                    </div>
                  ) : (
                    <span className="name">{b.name}<span className="tag">// {b.tag}</span></span>
                  )}
                  <div className="build-actions">
                    <span className={`status-txt ${b.status === "active" ? "" : b.status}`}>{STATUS_LABEL[b.status]}</span>
                    {editingBuildId !== b.id && (
                      <>
                        <button type="button" className="act" title="edit" onClick={() => startEditBuild(b)}>✎</button>
                        <button type="button" className="del" title="remove" onClick={() => deleteBuild(b.id)}>×</button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className="build-add">
              <input
                value={buildInput.name}
                onChange={(e) => setBuildInput((p) => ({ ...p, name: e.target.value }))}
                onKeyDown={(e) => { if (e.key === "Enter") addBuild(); }}
                placeholder="NEW PROJECT…"
                maxLength={40}
              />
              <input
                value={buildInput.tag}
                onChange={(e) => setBuildInput((p) => ({ ...p, tag: e.target.value }))}
                onKeyDown={(e) => { if (e.key === "Enter") addBuild(); }}
                placeholder="tag"
                maxLength={20}
              />
              <button type="button" onClick={addBuild}>ADD</button>
            </div>

            <div className="build-foot">
              <span>● ACTIVE <b>{buildCounts.active}</b></span>
              <span>● STANDBY <b>{buildCounts.standby}</b></span>
              <span>● PAUSED <b>{buildCounts.paused}</b></span>
            </div>
          </section>

          <section className={`tile tile-log${logExpanded ? " expanded" : " collapsed"}`}>
            <span className="corner tl">┌</span><span className="corner tr">┐</span>
            <span className="corner bl">└</span><span className="corner br">┘</span>
            <div className="log-header">
              <div>
                <div className="tile-label inline">≡ Ship Log</div>
                <span className="log-count">{logs.length} entries</span>
              </div>
              <button
                type="button"
                className="log-toggle"
                onClick={() => setLogExpanded((v) => !v)}
              >
                {logExpanded ? "▲ COLLAPSE" : "▼ EXPAND"}
              </button>
            </div>

            {!logExpanded && (
              <div className="log-preview">
                {recentLogs.map((l, i) => (
                  <div className="log-line compact" key={`preview-${l.ts}-${i}`}>
                    <span className={`lv ${l.lvl}`}>{l.lvl.toUpperCase()}</span>
                    <span className="msg">{l.msg}</span>
                  </div>
                ))}
              </div>
            )}

            {logExpanded && (
              <div className="log-wrap">
                <div className="log-screen" ref={logScreenRef}>
                  {logs.map((l, i) => (
                    <div className="log-line" key={`${l.ts}-${i}`}>
                      <span className="ts">[{l.ts}]</span>
                      <span className={`lv ${l.lvl}`}>{l.lvl.toUpperCase()}</span>
                      <span className="msg">{l.msg}</span>
                    </div>
                  ))}
                </div>

                <div className="log-input">
                  <span className="prompt">$&gt;</span>
                  <input
                    value={logInput}
                    onChange={(e) => setLogInput(e.target.value)}
                    onKeyDown={(e) => { if (e.key === "Enter") sendLog(); }}
                    placeholder="log entry…"
                    maxLength={120}
                  />
                  <div className="lvl-pick">
                    {(["ok", "info", "warn", "err"] as LogLevel[]).map((l) => (
                      <button
                        type="button"
                        key={l}
                        className={currentLvl === l ? "active" : ""}
                        onClick={() => setCurrentLvl(l)}
                      >{l.toUpperCase()}</button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </section>
        </div>

        <div className="foot">
          <div className="l">
            <span>© {appConfig.footerId} // data/dashboard.json</span>
            <span className="sep" style={{ color: "var(--orange)" }}>//</span>
            <span>PERSISTED TO REPO</span>
          </div>
          <div className="r">
            <span>SAVE <b style={{ color: saveStatus === "error" ? "var(--red)" : "var(--green)" }}>{saveLabel}</b></span>
            <span className="sep" style={{ color: "var(--orange)" }}>//</span>
            <span>NET <b style={{ color: "var(--green)" }}>●</b> stable</span>
          </div>
        </div>
      </div>
    </>
  );
}
