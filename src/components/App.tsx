"use client";

import { useEffect, useState } from "react";
import { ApiError, api, type Session, type SetupRequest } from "./api";
import { Header, type Step } from "./Header";
import { Interview } from "./Interview";
import { Scorecard } from "./Scorecard";
import { Setup } from "./Setup";
import { forgetSession, rememberSession, storedSessionId } from "./storage";

const STEPS: readonly Step[] = ["setup", "interview", "scorecard"];

function stepFromUrl(): Step {
  const value = new URLSearchParams(window.location.search).get("step");
  return STEPS.find((s) => s === value) ?? "setup";
}

const urlFor = (step: Step) => (step === "setup" ? window.location.pathname : `?step=${step}`);

function doneRestoring() {
  delete document.documentElement.dataset.restoring;
}

export function App() {
  const [step, setStep] = useState<Step>("setup");
  const [session, setSession] = useState<Session | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const id = storedSessionId();
    if (!id) {
      if (stepFromUrl() !== "setup") window.history.replaceState(null, "", urlFor("setup"));
      doneRestoring();
      return;
    }
    api
      .get(id)
      .then((restored) => {
        setSession(restored);
        setStep(stepFromUrl());
      })
      .catch(() => {
        forgetSession();
        window.history.replaceState(null, "", urlFor("setup"));
      })
      .finally(doneRestoring);
  }, []);

  useEffect(() => {
    const onPop = () => {
      const next = stepFromUrl();
      if (!session && next !== "setup") window.history.replaceState(null, "", urlFor("setup"));
      setStep(session ? next : "setup");
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [session]);

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [step]);

  const view = session ? step : "setup";

  const navigate = (next: Step) => {
    if (next !== view) window.history.pushState(null, "", urlFor(next));
    setStep(next);
  };

  const start = async (request: SetupRequest) => {
    setBusy(true);
    setError(null);
    try {
      const created = await api.start(request);
      forgetSession();
      rememberSession(created.id);
      setSession(created);
      navigate("interview");
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const restart = () => {
    forgetSession();
    setSession(null);
    setError(null);
    navigate("setup");
  };

  return (
    <>
      <Header step={view} hasSession={Boolean(session)} onNavigate={navigate} />
      <div hidden={view !== "setup"}>
        <Setup busy={busy} error={error} onStart={start} inProgress={session} onResume={() => navigate("interview")} />
      </div>
      {session && (
        <div hidden={view !== "interview"}>
          <Interview
            key={session.id}
            session={session}
            onUpdate={setSession}
            onEnd={() => navigate("scorecard")}
            onRestart={restart}
          />
        </div>
      )}
      {session && view === "scorecard" && (
        <Scorecard session={session} onBack={() => navigate("interview")} onRestart={restart} />
      )}
    </>
  );
}
