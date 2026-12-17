"use client";

import "./extras.css";
import { useEffect, useId, useRef, useState } from "react";

async function postJson(url: string, init: RequestInit): Promise<{ text: string }> {
  let response: Response;
  try {
    response = await fetch(url, init);
  } catch {
    throw new Error("Couldn't reach the server. Check your connection and try again.");
  }
  const body = await response.json().catch(() => null);
  if (!response.ok) throw new Error(typeof body?.message === "string" ? body.message : "Something went wrong. Try again.");
  return body;
}

export function JobUrlImport({ onText, disabled, autoFocus }: { onText: (text: string) => void; disabled?: boolean; autoFocus?: boolean }) {
  const id = useId();
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const read = async () => {
    if (busy || !url.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const { text } = await postJson("/api/job-page", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
      });
      onText(text);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      <label className="label" htmlFor={id}>
        Or read it from a link:
      </label>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        <input
          id={id}
          className="field"
          type="url"
          inputMode="url"
          placeholder="https://jobs.example.com/ai-engineer"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              read();
            }
          }}
          disabled={disabled || busy}
          autoFocus={autoFocus}
          style={{ flex: "1 1 240px", minWidth: 0 }}
        />
        <button type="button" className="btn btn-ghost" onClick={read} disabled={disabled || busy || !url.trim()} aria-busy={busy}>
          {busy && <span className="spinner spinner-dark" aria-hidden="true" />}
          {busy ? "Reading" : "Read the ad"}
        </button>
      </div>
      {error && (
        <p className="error" role="alert" style={{ margin: 0 }}>
          {error}
        </p>
      )}
    </div>
  );
}

const MAX_PDF_BYTES = 5_000_000;
const hasFiles = (e: DragEvent | React.DragEvent) => Array.from(e.dataTransfer?.types ?? []).includes("Files");
const isPdf = (file: File) => file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");

function words(text: string) {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

type CvMode = "drop" | "file" | "paste";

export function CvField({ value, onChange, disabled }: { value: string; onChange: (text: string) => void; disabled?: boolean }) {
  const headId = useId();
  const textId = useId();
  const [mode, setMode] = useState<CvMode>(value ? "paste" : "drop");
  const [fileName, setFileName] = useState("");
  const [over, setOver] = useState(false);
  const depth = useRef(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const locked = disabled || busy;

  useEffect(() => {
    if (mode !== "drop") return;
    const block = (e: DragEvent) => {
      if (hasFiles(e)) e.preventDefault();
    };
    window.addEventListener("dragover", block);
    window.addEventListener("drop", block);
    return () => {
      window.removeEventListener("dragover", block);
      window.removeEventListener("drop", block);
    };
  }, [mode]);

  const upload = async (file: File | undefined) => {
    if (!file || locked) return;
    if (!isPdf(file)) return setError("That file isn't a PDF. Drop a PDF, or paste your CV as text.");
    if (file.size > MAX_PDF_BYTES) return setError("That PDF is larger than 5 MB.");
    setBusy(true);
    setError(null);
    try {
      const form = new FormData();
      form.append("file", file);
      onChange((await postJson("/api/cv-text", { method: "POST", body: form })).text);
      setFileName(file.name);
      setMode("file");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const reset = () => {
    onChange("");
    setFileName("");
    setError(null);
    setMode("drop");
  };

  const dragEnd = () => {
    depth.current = 0;
    setOver(false);
  };

  return (
    <div className="cv" role="group" aria-labelledby={headId}>
      <div className="cv-head">
        <span className="label" id={headId}>
          Your CV
        </span>
        <span className="cv-tag">Optional</span>
      </div>

      {mode === "drop" && (
        <label
          className={"cv-drop" + (over ? " is-over" : "") + (locked ? " is-locked" : "")}
          onDragEnter={(e) => {
            if (!hasFiles(e) || locked) return;
            e.preventDefault();
            depth.current += 1;
            setOver(true);
          }}
          onDragOver={(e) => {
            if (hasFiles(e)) e.preventDefault();
          }}
          onDragLeave={() => {
            depth.current = Math.max(0, depth.current - 1);
            if (depth.current === 0) setOver(false);
          }}
          onDrop={(e) => {
            e.preventDefault();
            dragEnd();
            upload(e.dataTransfer.files[0]);
          }}
        >
          <input
            type="file"
            accept="application/pdf,.pdf"
            className="sr-only"
            disabled={locked}
            aria-describedby={textId + "-why"}
            onChange={(e) => {
              upload(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
          <span className="cv-drop-icon" aria-hidden="true">
            {busy ? (
              <span className="spinner spinner-dark" />
            ) : (
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 16V4M7 9l5-5 5 5" />
                <path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" />
              </svg>
            )}
          </span>
          <span className="cv-drop-title">{busy ? "Reading your CV…" : over ? "Drop to add your CV" : "Drop your CV here"}</span>
          <span className="cv-drop-sub">
            PDF up to 5 MB, or <span className="cv-browse">browse your files</span>
          </span>
        </label>
      )}

      {mode === "file" && (
        <div className="cv-file">
          <span className="cv-file-icon" aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 12.5l4.5 4.5L19 7.5" />
            </svg>
          </span>
          <span className="cv-file-text">
            <span className="cv-file-name">{fileName}</span>
            <span className="muted">{words(value).toLocaleString()} words read</span>
          </span>
          <button type="button" className="link-btn" onClick={() => setMode("paste")} disabled={disabled}>
            Check the text
          </button>
          <button type="button" className="link-btn" onClick={reset} disabled={disabled}>
            Remove
          </button>
        </div>
      )}

      {mode === "paste" && (
        <>
          <textarea
            id={textId}
            className="field"
            rows={6}
            maxLength={12000}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            disabled={disabled}
            aria-label="Your CV text"
            placeholder="Paste your CV."
          />
          <button type="button" className="link-btn cv-switch" onClick={reset} disabled={disabled}>
            {value ? "Remove and upload a PDF instead" : "Upload a PDF instead"}
          </button>
        </>
      )}

      {error && (
        <p className="error" role="alert" style={{ margin: 0 }}>
          {error}
        </p>
      )}

      <div className="cv-notes">
        <span>
          <span id={textId + "-why"}>Gap Lab then shows where you stand on each skill, with quotes from your CV.</span>
          {mode === "drop" && (
            <>
              {" "}
              <button type="button" className="link-btn cv-inline" onClick={() => setMode("paste")} disabled={locked}>
                Paste text instead
              </button>
            </>
          )}
        </span>
        <span className="cv-private">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <rect x="5" y="11" width="14" height="10" rx="2" />
            <path d="M8 11V7a4 4 0 0 1 8 0v4" />
          </svg>
          Sent to the AI model to build your brief, never stored or logged on our servers. Quotes from it stay in this browser.
        </span>
      </div>
    </div>
  );
}
