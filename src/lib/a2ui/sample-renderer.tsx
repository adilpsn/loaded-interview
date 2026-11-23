"use client";

import { Component, useEffect, useState, type ReactNode } from "react";
import { A2uiSurface } from "@a2ui/react";
import { MessageProcessor, STRICT_VALIDATION } from "@a2ui/web_core";
import { injectBasicCatalogStyles } from "@a2ui/web_core/catalogs/basic/v1";
import type { CatalogKind } from "./catalogs";
import { rendererBasicCatalog, rendererCustomCatalog } from "./renderer-catalogs";

type RenderState = "pending" | "rendered" | "no-surface" | "process-error" | "boundary-error";

class SurfaceBoundary extends Component<{ children: ReactNode; onError: (message: string) => void }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: Error) {
    this.props.onError(error.message);
  }

  render() {
    return this.state.failed ? <p data-testid="boundary-error">Surface crashed</p> : this.props.children;
  }
}

function setup(messages: unknown[], catalog: CatalogKind) {
  const outbound: unknown[] = [];
  const processor = new MessageProcessor([catalog === "basic" ? rendererBasicCatalog : rendererCustomCatalog], undefined, {
    outboundListener: (message: unknown) => {
      outbound.push(message);
      window.dispatchEvent(new CustomEvent("a2ui-outbound"));
    },
    unifiedOutbound: true,
    validationConfig: STRICT_VALIDATION,
  });
  let processError: string | undefined;
  try {
    processor.processMessages(messages as Parameters<MessageProcessor["processMessages"]>[0]);
  } catch (error) {
    processError = error instanceof Error ? error.message : String(error);
  }
  return { processor, outbound, processError };
}

export function SampleRenderer({ messages, catalog }: { messages: unknown[]; catalog: CatalogKind }) {
  const [state] = useState(() => {
    injectBasicCatalogStyles();
    return setup(messages, catalog);
  });
  const [outbound, setOutbound] = useState<unknown[]>([]);
  const [boundaryError, setBoundaryError] = useState<string>();

  useEffect(() => {
    const sync = () => setOutbound([...state.outbound]);
    sync();
    window.addEventListener("a2ui-outbound", sync);
    return () => window.removeEventListener("a2ui-outbound", sync);
  }, [state]);

  const surfaces = Array.from(state.processor.model.surfacesMap.values());
  const renderState: RenderState = boundaryError
    ? "boundary-error"
    : state.processError
      ? "process-error"
      : surfaces.length === 0
        ? "no-surface"
        : "rendered";

  return (
    <div className="flex flex-col gap-4">
      <div data-testid="render-state" data-state={renderState} className="text-xs text-zinc-500">
        {renderState}
        {state.processError ? `: ${state.processError}` : ""}
        {boundaryError ? `: ${boundaryError}` : ""}
      </div>
      <div data-testid="surface" className="a2ui-container text-zinc-900">
        <SurfaceBoundary onError={setBoundaryError}>
          {surfaces.map((surface) => (
            <A2uiSurface key={surface.id} surface={surface} />
          ))}
        </SurfaceBoundary>
      </div>
      <pre data-testid="outbound" className="overflow-x-auto rounded bg-zinc-100 p-2 text-xs text-zinc-700">
        {JSON.stringify(outbound, null, 2)}
      </pre>
    </div>
  );
}
