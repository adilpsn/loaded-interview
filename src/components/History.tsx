"use client";

import { useEffect, useRef, useState } from "react";
import "./history.css";
import type { SavedBrief } from "./gaps";
import { INTERVIEW_TTL_MS, type InterviewEntry } from "./interviews";
import { downloadBrief, readBriefFile } from "./transfer";

export interface Forgotten {
  undo: () => void;
  commit: () => void;
}

interface Pending extends Forgotten {
  text: string;
}

const UNDO_MS = 6000;

function settle(pending: { current: Pending | null }) {
  pending.current?.commit();
  pending.current = null;
}

const day = (at: number) => new Date(at).toLocaleDateString(undefined, { day: "numeric", month: "short" });

function hoursLeft(createdAt: number) {
  const hours = Math.ceil((createdAt + INTERVIEW_TTL_MS - Date.now()) / 3_600_000);
  return hours <= 1 ? "expires within the hour" : `expires in ${hours} h`;
}

function briefMeta(saved: SavedBrief) {
  const skills = saved.brief.requirements.length;
  const practised = Object.values(saved.practice).filter((entries) => Object.keys(entries).length > 0).length;
  return `${skills} skills · ${practised ? `${practised} practised` : "not practised"} · built ${day(saved.brief.createdAt)}`;
}

function interviewMeta(entry: InterviewEntry) {
  const score = entry.average === null ? "" : ` · average ${entry.average}`;
  return `${entry.answered} of ${entry.total} answered${score} · ${hoursLeft(entry.createdAt)}`;
}

const Icon = ({ d }: { d: string }) => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);
const BIN = "M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3";
const DOWNLOAD = "M12 4v11M7 10l5 5 5-5M5 20h14";

function Row({
  title,
  meta,
  current,
  busy,
  disabled,
  onOpen,
  onDelete,
  onExport,
}: {
  title: string;
  meta: string;
  current: boolean;
  busy: boolean;
  disabled: boolean;
  onOpen: () => void;
  onDelete: () => void;
  onExport?: () => void;
}) {
  return (
    <li className="history-row">
      <span className="history-text">
        <span className="history-title">
          {title}
          {current && <span className="history-now">Open now</span>}
        </span>
        <span className="history-meta">{meta}</span>
      </span>
      <span className="history-actions">
        <button type="button" className="btn btn-small btn-ghost" onClick={onOpen} disabled={disabled} aria-busy={busy} aria-label={`Open ${title}`}>
          {busy && <span className="spinner spinner-dark" aria-hidden="true" />}
          Open
        </button>
        {onExport && (
          <button type="button" className="icon-btn" onClick={onExport} aria-label={`Export ${title} as a file`} title="Export as a file">
            <Icon d={DOWNLOAD} />
          </button>
        )}
        <button type="button" className="icon-btn icon-btn-danger" onClick={onDelete} disabled={disabled} aria-label={`Delete ${title}`} title="Delete">
          <Icon d={BIN} />
        </button>
      </span>
    </li>
  );
}

export function History({
  briefs,
  interviews,
  currentBriefId,
  currentSessionId,
  busyId,
  error,
  onOpenBrief,
  onOpenInterview,
  onForget,
  onImport,
  onNew,
}: {
  briefs: SavedBrief[];
  interviews: InterviewEntry[];
  currentBriefId: string | null;
  currentSessionId: string | null;
  busyId: string | null;
  error: string | null;
  onOpenBrief: (id: string) => void;
  onOpenInterview: (id: string) => void;
  onForget: (ids: { briefs: string[]; interviews: string[] }) => Forgotten;
  onImport: (saved: SavedBrief) => void;
  onNew: () => void;
}) {
  const [pending, setPending] = useState<Pending | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const pendingRef = useRef<Pending | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const flush = () => settle(pendingRef);
    window.addEventListener("pagehide", flush);
    return () => {
      window.removeEventListener("pagehide", flush);
      flush();
    };
  }, []);

  useEffect(() => {
    if (!pending) return;
    const timer = setTimeout(() => {
      settle(pendingRef);
      setPending(null);
    }, UNDO_MS);
    return () => clearTimeout(timer);
  }, [pending]);

  const forget = (text: string, ids: { briefs: string[]; interviews: string[] }) => {
    settle(pendingRef);
    const next = { text, ...onForget(ids) };
    pendingRef.current = next;
    setPending(next);
    setConfirming(false);
  };

  const undo = () => {
    pendingRef.current?.undo();
    pendingRef.current = null;
    setPending(null);
  };

  const importFile = async (file: File | undefined) => {
    if (fileRef.current) fileRef.current.value = "";
    if (!file) return;
    const saved = file.size < 1_000_000 ? readBriefFile(await file.text()) : null;
    if (!saved) {
      setImportError("That file isn't a loaded prep brief. Choose a .json file exported from loaded.");
      return;
    }
    setImportError(null);
    onImport(saved);
  };

  const empty = !briefs.length && !interviews.length;
  const working = busyId !== null;

  return (
    <main className="wrap history">
      <section className="history-intro">
        <h1 className="serif history-heading">
          Your history<span className="dot">.</span>
        </h1>
        <p className="muted" style={{ margin: 0, maxWidth: "46ch" }}>
          Your prep briefs and the interviews from the last 24 hours. They stay in this browser only: export a brief to keep it or move it
          to another device.
        </p>
        <div className="history-cta">
          <button type="button" className="btn" onClick={onNew}>
            New prep brief
          </button>
          <button type="button" className="btn btn-ghost" onClick={() => fileRef.current?.click()}>
            Import a brief
          </button>
          <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={(e) => importFile(e.target.files?.[0])} />
        </div>
        {(importError || error) && (
          <p className="error" role="alert" style={{ margin: 0 }}>
            {importError ?? error}
          </p>
        )}
        <p className="faint" style={{ margin: 0, fontSize: 14 }}>
          Exported files include any CV quotes in the brief, so keep them somewhere private.
        </p>
      </section>

      <section className="history-lists">
        <div className="card history-card">
          <div className="history-card-head">
            <h2 className="history-h2">Prep briefs</h2>
            <span className="faint">{briefs.length ? `${briefs.length} of 8 kept` : ""}</span>
          </div>
          {briefs.length ? (
            <ul className="history-list">
              {briefs.map((s) => (
                <Row
                  key={s.brief.id}
                  title={s.brief.targetRole.title + (s.brief.targetRole.company ? ` at ${s.brief.targetRole.company}` : "")}
                  meta={briefMeta(s)}
                  current={s.brief.id === currentBriefId}
                  busy={false}
                  disabled={working}
                  onOpen={() => onOpenBrief(s.brief.id)}
                  onExport={() => downloadBrief(s)}
                  onDelete={() => forget(`Deleted the ${s.brief.targetRole.title} brief`, { briefs: [s.brief.id], interviews: [] })}
                />
              ))}
            </ul>
          ) : (
            <p className="muted history-empty">No briefs yet. Paste a job ad on Setup to build one, or import a file.</p>
          )}
        </div>

        <div className="card history-card">
          <div className="history-card-head">
            <h2 className="history-h2">Interviews</h2>
            <span className="faint">kept 24 hours</span>
          </div>
          {interviews.length ? (
            <ul className="history-list">
              {interviews.map((e) => (
                <Row
                  key={e.id}
                  title={`${e.title}, ${e.persona === "hr" ? "HR" : "technical"}${e.focused ? " skill practice" : ""}`}
                  meta={interviewMeta(e)}
                  current={e.id === currentSessionId}
                  busy={busyId === e.id}
                  disabled={working}
                  onOpen={() => onOpenInterview(e.id)}
                  onDelete={() => forget(`Deleted the ${e.title} interview`, { briefs: [], interviews: [e.id] })}
                />
              ))}
            </ul>
          ) : (
            <p className="muted history-empty">No interviews in the last 24 hours.</p>
          )}
        </div>

        {!empty && (
          <div className="history-clear">
            {confirming ? (
              <>
                <span className="history-confirm">Delete every brief, practice score and interview?</span>
                <button type="button" className="btn btn-small btn-ghost" onClick={() => setConfirming(false)}>
                  Keep
                </button>
                <button
                  type="button"
                  className="btn btn-small btn-danger"
                  onClick={() =>
                    forget("Cleared your history", { briefs: briefs.map((s) => s.brief.id), interviews: interviews.map((e) => e.id) })
                  }
                >
                  Delete all
                </button>
              </>
            ) : (
              <button type="button" className="link-btn history-clear-btn" onClick={() => setConfirming(true)} disabled={working}>
                Clear all history
              </button>
            )}
          </div>
        )}
      </section>

      <div className="toast-slot" aria-live="polite">
        {pending && (
          <div className="toast fade-in">
            <span>{pending.text}</span>
            <button type="button" className="toast-undo" onClick={undo}>
              Undo
            </button>
          </div>
        )}
      </div>
    </main>
  );
}
