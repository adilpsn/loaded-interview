"use client";

import { useEffect, useState } from "react";
import type { Standing } from "@/lib/brief/schema";
import { ApiError, api, type BriefStartRequest, type Session, type SetupRequest } from "./api";
import { currentBrief, recordSession, saveBrief, updateBrief, type SavedBrief } from "./gaps";
import { Header, type Step } from "./Header";
import { Interview } from "./Interview";
import { PrepBrief } from "./PrepBrief";
import { Scorecard } from "./Scorecard";
import { Setup } from "./Setup";
import { forgetSession, rememberSession, storedSessionId } from "./storage";

const STEPS: readonly Step[] = ["setup", "brief", "interview", "scorecard"];

function stepFromUrl(): Step {
  const value = new URLSearchParams(window.location.search).get("step");
  return STEPS.find((s) => s === value) ?? "setup";
}

const urlFor = (step: Step) => (step === "setup" ? window.location.pathname : `?step=${step}`);

function doneRestoring() {
  delete document.documentElement.dataset.restoring;
}

const failure = (e: unknown) => (e instanceof ApiError ? e.message : "Something went wrong. Please try again.");

function viewFor(step: Step, session: Session | null, saved: SavedBrief | null): Step {
  if (step === "brief") return saved ? "brief" : "setup";
  if (step === "interview" || step === "scorecard") return session ? step : "setup";
  return "setup";
}

export function App() {
  const [step, setStep] = useState<Step>("setup");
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
        if (restored) recordSession(restored);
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

  const navigate = (next: Step) => {
    if (next !== view) window.history.pushState(null, "", urlFor(next));
    setStep(next);
  };

  const begin = (created: Session) => {
    forgetSession();
    rememberSession(created.id);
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
