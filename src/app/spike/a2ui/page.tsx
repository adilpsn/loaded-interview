import { Suspense } from "react";
import Link from "next/link";
import { ClientRenderer } from "./client-renderer";
import { loadSamples } from "./samples";

async function SampleIndex() {
  const samples = await loadSamples();
  return (
    <ul className="flex flex-col gap-1 text-sm" data-testid="sample-index">
      {samples.map((sample) => (
        <li key={sample.id}>
          <Link className="underline" href={`/spike/a2ui?id=${encodeURIComponent(sample.id)}`}>
            {sample.id}
          </Link>{" "}
          <span className={sample.valid ? "text-emerald-700" : "text-rose-700"}>{sample.valid ? "valid" : "invalid"}</span>
        </li>
      ))}
    </ul>
  );
}

async function SampleView({ searchParams }: { searchParams: PageProps<"/spike/a2ui">["searchParams"] }) {
  const { id } = await searchParams;
  if (typeof id !== "string") return <SampleIndex />;
  const sample = (await loadSamples()).find((candidate) => candidate.id === id);
  if (!sample) return <p data-testid="missing">No sample {id}</p>;
  return (
    <div className="flex flex-col gap-4">
      <header className="flex flex-col gap-1">
        <h1 className="text-lg font-semibold">{sample.id}</h1>
        <p className="text-sm text-zinc-500">
          {sample.surface} / {sample.format} / {sample.catalog} catalog / {sample.model} /{" "}
          {sample.valid ? "valid" : `invalid: ${sample.parseError ?? ""}`}
        </p>
      </header>
      <ClientRenderer messages={sample.messages} catalog={sample.catalog} />
    </div>
  );
}

export default function Page(props: PageProps<"/spike/a2ui">) {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-8">
      <Suspense fallback={<p>Loading samples</p>}>
        <SampleView searchParams={props.searchParams} />
      </Suspense>
    </main>
  );
}
