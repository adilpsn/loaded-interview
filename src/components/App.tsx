"use client";

import { useEffect, useReducer, useState } from "react";
import type { Standing } from "@/lib/brief/schema";
import { ApiError, api, type BriefStartRequest, type Session, type SetupRequest } from "./api";
import { currentBrief, listBriefs, openBrief, recordSession, removeBriefs, restoreBriefs, saveBrief, snapshotBriefs, updateBrief, type SavedBrief } from "./gaps";
import { Header, type View } from "./Header";
import { History, type Forgotten } from "./History";
import { listInterviews, logInterview, removeInterviews, restoreInterviews, snapshotInterviews } from "./interviews";
import { Interview } from "./Interview";
import { PrepBrief } from "./PrepBrief";
import { Scorecard } from "./Scorecard";
import { Setup } from "./Setup";
import { dropInterviewUi, forgetSession, releaseSession, rememberSession, storedSessionId } from "./storage";

const VIEWS: readonly View[] = ["setup", "brief", "interview", "scorecard", "history"];

function stepFromUrl(): View {
  const value = new URLSearchParams(window.location.search).get("step");
  return VIEWS.find((s) => s === value) ?? "setup";
}

const urlFor = (step: View) => (step === "setup" ? window.location.pathname : `?step=${step}`);

function doneRestoring() {
  delete document.documentElement.dataset.restoring;
}

const failure = (e: unknown) => (e instanceof ApiError ? e.message : "Something went wrong. Please try again.");

function viewFor(step: View, session: Session | null, saved: SavedBrief | null): View {
  if (step === "history") return "history";
  if (step === "brief") return saved ? "brief" : "setup";
  if (step === "interview" || step === "scorecard") return session ? step : "setup";
  return "setup";
}

export function App() {
  const [step, setStep] = useState<View>("setup");
  const [, refreshHistory] = useReducer((n: number) => n + 1, 0);
  const [historyBusy, setHistoryBusy] = useState<string | null>(null);
  const [historyError, setHistoryError] = useState<string | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [saved, setSaved] = useState<SavedBrief | null>(null);
  const [cv, setCv] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [briefError, setBriefError] = useState<string | null>(null);

  useEffect(() => {
    const id = storedSessionId();
    const restoring: Promise<Session | null> = id
      ? api.get(id).catch(() => {
          forgetSession();
          return null;
        })
      : Promise.resolve(null);
    restoring
      .then((restored) => {
        if (restored) setSession(restored);
        if (restored) {
          recordSession(restored);
          logInterview(restored);
        }
        const brief = currentBrief();
        setSaved(brief);
        const next = viewFor(stepFromUrl(), restored, brief);
        if (next !== stepFromUrl()) window.history.replaceState(null, "", urlFor(next));
        setStep(next);
      })
      .finally(doneRestoring);
  }, []);

  useEffect(() => {
    const onPop = () => {
      const next = viewFor(stepFromUrl(), session, saved);
      if (next !== stepFromUrl()) window.history.replaceState(null, "", urlFor(next));
      setStep(next);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [session, saved]);

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [step]);

  const view = viewFor(step, session, saved);

  const navigate = (next: View) => {
    setHistoryError(null);
    if (next !== view) window.history.pushState(null, "", urlFor(next));
    setStep(next);
  };

  const begin = (created: Session) => {
    forgetSession();
    rememberSession(created.id);
    logInterview(created);
    setSession(created);
    navigate("interview");
  };

  const start = async (request: SetupRequest, mode: "brief" | "interview") => {
    setBusy(true);
    setError(null);
    try {
      if (mode === "interview") {
        begin(await api.start(request));
        return;
      }
      const { brief, token } = await api.brief(request);
      const next: SavedBrief = {
        brief,
        token,
        choice: { persona: request.persona, difficulty: request.difficulty, questionCount: request.questionCount },
        ratings: {},
        practice: {},
      };
      saveBrief(next);
      setSaved(next);
      setCv(request.cv ?? null);
      setBriefError(null);
      navigate("brief");
    } catch (e) {
      setError(failure(e));
    } finally {
      setBusy(false);
    }
  };

  const startFromBrief = async (focus?: string) => {
    if (!saved) return;
    if (focus) setBusyId(focus);
    else setBusy(true);
    setBriefError(null);
    const request: BriefStartRequest = { briefToken: saved.token, ratings: saved.ratings, ...saved.choice, ...(focus ? { focus } : {}), ...(cv ? { cv } : {}) };
    try {
      begin(await api.start(request));
    } catch (e) {
      setBriefError(failure(e));
    } finally {
      setBusy(false);
      setBusyId(null);
    }
  };

  const update = (next: Session) => {
    setSession(next);
    logInterview(next);
    const updated = recordSession(next);
    if (updated && updated.brief.id === saved?.brief.id) setSaved(updated);
  };

  const rate = (id: string, standing: Standing) => {
    if (!saved) return;
    const updated = updateBrief(saved.brief.id, (s) => ({ ...s, ratings: { ...s.ratings, [id]: standing } }));
    if (updated) setSaved(updated);
  };

  const restart = () => {
    forgetSession();
    setSession(null);
    setError(null);
    navigate("setup");
  };

  const openSavedBrief = (id: string) => {
    const opened = openBrief(id);
    if (!opened) return;
    if (opened.brief.id !== saved?.brief.id) setCv(null);
    setSaved(opened);
    setBriefError(null);
    navigate("brief");
  };

  const openInterview = async (id: string) => {
    if (session?.id === id) {
      navigate("interview");
      return;
    }
    setHistoryBusy(id);
    setHistoryError(null);
    try {
      const opened = await api.get(id);
      forgetSession();
      rememberSession(opened.id);
      setSession(opened);
      logInterview(opened);
      navigate("interview");
    } catch (e) {
      if (e instanceof ApiError && e.code === "not_found") {
        removeInterviews([id]);
        refreshHistory();
      }
      setHistoryError(failure(e));
    } finally {
      setHistoryBusy(null);
    }
  };

  const forget = (ids: { briefs: string[]; interviews: string[] }): Forgotten => {
    const before = { session, saved, stored: storedSessionId(), briefs: snapshotBriefs(), interviews: snapshotInterviews() };
    removeBriefs(ids.briefs);
    removeInterviews(ids.interviews);
    if (session && ids.interviews.includes(session.id)) {
      releaseSession();
      setSession(null);
    }
    const next = currentBrief();
    if (next?.brief.id !== saved?.brief.id) setCv(null);
    setSaved(next);
    refreshHistory();
    return {
      undo: () => {
        restoreBriefs(before.briefs);
        restoreInterviews(before.interviews);
        if (before.stored) rememberSession(before.stored);
        setSession(before.session);
        setSaved(before.saved);
        refreshHistory();
      },
      commit: () => {
        for (const id of ids.interviews) {
          dropInterviewUi(id);
          api.remove(id).catch(() => {});
        }
      },
    };
  };

  const importBrief = (imported: SavedBrief) => {
    saveBrief(imported);
    setSaved(imported);
    setCv(null);
    setBriefError(null);
    navigate("brief");
  };

  const linked = session && saved && session.briefId === saved.brief.id ? saved : null;
  const skills = linked ? Object.fromEntries(linked.brief.requirements.map((r) => [r.id, r.skill])) : {};

  return (
    <>
      <Header step={view} hasSession={Boolean(session)} hasBrief={Boolean(saved)} onNavigate={navigate} />
      <div hidden={view !== "setup"}>
        <Setup
          busy={busy && view === "setup"}
          error={error}
          onStart={start}
          inProgress={session}
          onResume={() => navigate("interview")}
          savedBrief={saved}
          onOpenBrief={() => navigate("brief")}
        />
      </div>
      {saved && view === "brief" && (
        <PrepBrief
          saved={saved}
          busy={busy}
          busyId={busyId}
          error={briefError}
          onStart={() => startFromBrief()}
          onPractise={(id) => startFromBrief(id)}
          onRate={rate}
          onEdit={() => navigate("setup")}
        />
      )}
      {session && (
        <div hidden={view !== "interview"}>
          <Interview
            key={session.id}
            session={session}
            skills={skills}
            onUpdate={update}
            onEnd={() => navigate("scorecard")}
            onRestart={restart}
          />
        </div>
      )}
      {view === "history" && (
        <History
          briefs={listBriefs()}
          interviews={listInterviews()}
          currentBriefId={saved?.brief.id ?? null}
          currentSessionId={session?.id ?? null}
          busyId={historyBusy}
          error={historyError}
          onOpenBrief={openSavedBrief}
          onOpenInterview={openInterview}
          onForget={forget}
          onImport={importBrief}
          onNew={() => navigate("setup")}
        />
      )}
      {session && view === "scorecard" && (
        <Scorecard
          session={session}
          skills={skills}
          onBack={() => navigate("interview")}
          onRestart={restart}
          onBrief={linked ? () => navigate("brief") : undefined}
        />
      )}
    </>
  );
}
