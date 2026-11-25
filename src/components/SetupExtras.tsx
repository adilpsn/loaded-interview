"use client";

import "./extras.css";
import { useId, useState } from "react";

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

export function JobUrlImport({ onText, disabled }: { onText: (text: string) => void; disabled?: boolean }) {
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
        Or read it from a link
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
          style={{ flex: "1 1 240px", minWidth: 0 }}
        />
        <button type="button" className="btn btn-ghost" onClick={read} disabled={disabled || busy || !url.trim()} aria-busy={busy}>
          {busy && <span className="spinner spinner-dark" aria-hidden="true" />}
          {busy ? "Reading" : "Read the ad"}
        </button>
      </div>
      {error ? (
        <p className="error" role="alert" style={{ margin: 0 }}>
          {error}
        </p>
      ) : (
        <p className="faint" style={{ margin: 0, fontSize: 14 }}>
          Works for most company career pages. The text lands in the box above, so you can check it.
        </p>
      )}
    </div>
  );
}

export function CvField({ value, onChange, disabled }: { value: string; onChange: (text: string) => void; disabled?: boolean }) {
  const id = useId();
  const [open, setOpen] = useState(Boolean(value));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const upload = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      const form = new FormData();
      form.append("file", file);
      onChange((await postJson("/api/cv-text", { method: "POST", body: form })).text);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  if (!open) {
    return (
      <button type="button" className="link-btn" onClick={() => setOpen(true)} disabled={disabled} style={{ alignSelf: "flex-start", paddingLeft: 0 }}>
        + Add your CV (optional): questions then match your experience to the job
      </button>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 12, flexWrap: "wrap" }}>
        <label className="label" htmlFor={id}>
          Your CV (optional)
        </label>
        <span style={{ display: "flex", gap: 14, alignItems: "center" }}>
          <label className={disabled || busy ? "link-btn is-disabled" : "link-btn"} style={{ cursor: "pointer" }}>
            {busy ? "Reading the PDF…" : "Upload a PDF"}
            <input
              type="file"
              accept="application/pdf,.pdf"
              className="sr-only"
              disabled={disabled || busy}
              onChange={(e) => {
                upload(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
          </label>
          <button
            type="button"
            className="link-btn"
            onClick={() => {
              onChange("");
              setOpen(false);
              setError(null);
            }}
            disabled={disabled || busy}
          >
            Remove
          </button>
        </span>
      </div>
      <textarea
        id={id}
        className="field"
        rows={6}
        maxLength={12000}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        placeholder="Paste your CV, or upload a PDF."
      />
      {error ? (
        <p className="error" role="alert" style={{ margin: 0 }}>
          {error}
        </p>
      ) : (
        <p className="faint" style={{ margin: 0, fontSize: 14 }}>
          Used once to plan your questions, then discarded: it is sent to the AI model but never stored or logged.
        </p>
      )}
    </div>
  );
}
