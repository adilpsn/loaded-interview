"use client";

import dynamic from "next/dynamic";

export const ClientRenderer = dynamic(
  () => import("@/lib/a2ui/sample-renderer").then((module) => module.SampleRenderer),
  { ssr: false, loading: () => <p data-testid="loading">Loading renderer</p> },
);
