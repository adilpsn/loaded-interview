"use client";

import { useEffect, useRef, useState } from "react";
import "./extras.css";

interface Recognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start(): void;
  stop(): void;
  onresult: ((event: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
}

type RecognitionConstructor = new () => Recognition;

function recognitionClass(): RecognitionConstructor | null {
  const w = window as unknown as { SpeechRecognition?: RecognitionConstructor; webkitSpeechRecognition?: RecognitionConstructor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

const ERRORS: Record<string, string> = {
  "not-allowed": "Microphone access was blocked. Allow it in the browser's address bar to dictate.",
  "service-not-allowed": "Microphone access was blocked. Allow it in the browser's address bar to dictate.",
  "no-speech": "No speech was heard. Try again a little closer to the microphone.",
  "audio-capture": "No microphone was found.",
  network: "Dictation needs an internet connection in this browser.",
};

export function MicButton({ onText, disabled }: { onText: (text: string) => void; disabled?: boolean }) {
  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState("");
  const [error, setError] = useState<string | null>(null);
  const recognition = useRef<Recognition | null>(null);
  const onTextRef = useRef(onText);

  useEffect(() => {
    onTextRef.current = onText;
  }, [onText]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- feature detection must run after hydration
    setSupported(recognitionClass() !== null);
    return () => recognition.current?.stop();
  }, []);

  if (!supported) return null;

  const toggle = () => {
    if (listening) {
      recognition.current?.stop();
      return;
    }
    const Recognition = recognitionClass();
    if (!Recognition) return;
    const instance = new Recognition();
    instance.lang = navigator.language || "en-US";
    instance.continuous = true;
    instance.interimResults = true;
    instance.onresult = (event) => {
      let pending = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        if (result.isFinal) onTextRef.current(result[0].transcript.trim());
        else pending += result[0].transcript;
      }
      setInterim(pending);
    };
    instance.onerror = (event) => {
      if (event.error !== "aborted") setError(ERRORS[event.error] ?? "Dictation stopped. Try again, or type your answer.");
    };
    instance.onend = () => {
      setListening(false);
      setInterim("");
    };
    recognition.current = instance;
    setError(null);
    setListening(true);
    instance.start();
  };

  return (
    <span className="mic">
      <button
        type="button"
        className={listening ? "mic-btn mic-on" : "mic-btn"}
        onClick={toggle}
        disabled={disabled}
        aria-pressed={listening}
        title={listening ? "Stop dictating" : "Dictate your answer"}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="9" y="3" width="6" height="11" rx="3" />
          <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
        </svg>
        {listening ? "Stop" : "Dictate"}
      </button>
      <span className="mic-status" aria-live="polite">
        {error ?? (listening ? interim || "Listening…" : "")}
      </span>
    </span>
  );
}

export function appendText(current: string, addition: string) {
  if (!addition) return current;
  if (!current.trim()) return addition.charAt(0).toUpperCase() + addition.slice(1);
  return `${current.replace(/\s+$/, "")} ${addition}`;
}
