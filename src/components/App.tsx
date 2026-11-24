"use client";

import { useEffect, useState } from "react";
import { ApiError, api, type Session, type SetupRequest } from "./api";
import { Header, type Step } from "./Header";
import { Interview } from "./Interview";
import { Scorecard } from "./Scorecard";
import { Setup } from "./Setup";

const STORAGE_KEY = "loaded.session";

function remember(id: string | null) {
  try {
    if (id) sessionStorage.setItem(STORAGE_KEY, id);
    else sessionStorage.removeItem(STORAGE_KEY);
  } catch {}
}

export function App() {
  const [step, setStep] = useState<Step>("setup");
  const [session, setSession] = useState<Session | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let id: string | null = null;
    try {
      id = sessionStorage.getItem(STORAGE_KEY);
    } catch {}
    if (!id) return;
    api
      .get(id)
      .then((restored) => {
        setSession(restored);
        setStep("interview");
      })
      .catch(() => remember(null));
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [step]);

  const start = async (request: SetupRequest) => {
    setBusy(true);
    setError(null);
    try {
      const created = await api.start(request);
      remember(created.id);
      setSession(created);
      setStep("interview");
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const restart = () => {
    remember(null);
    setSession(null);
    setError(null);
    setStep("setup");
  };

  return (
    <>
      <Header step={step} onHome={restart} />
      {step === "setup" || !session ? (
        <Setup busy={busy} error={error} onStart={start} />
      ) : step === "interview" ? (
        <Interview session={session} onUpdate={setSession} onEnd={() => setStep("scorecard")} />
      ) : (
        <Scorecard session={session} onBack={() => setStep("interview")} onRestart={restart} />
      )}
    </>
  );
}
