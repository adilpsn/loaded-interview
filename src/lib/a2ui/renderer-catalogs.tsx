"use client";

import { createComponentImplementation, type ReactCatalogComponent } from "@a2ui/react";
import { basicCatalog } from "@a2ui/web_core/catalogs/basic/v1";
import {
  BASIC_CATALOG_ID,
  BASIC_COMPONENT_NAMES,
  BASIC_INSTRUCTIONS,
  CUSTOM_CATALOG_ID,
  CUSTOM_INSTRUCTIONS,
  SkillMatrixApi,
  StarAnswerFormApi,
  TopicTimelineApi,
} from "./catalogs";

const levelStyle: Record<string, string> = {
  core: "bg-emerald-100 text-emerald-900",
  important: "bg-sky-100 text-sky-900",
  bonus: "bg-zinc-100 text-zinc-700",
  high: "bg-rose-100 text-rose-900",
  medium: "bg-amber-100 text-amber-900",
  low: "bg-zinc-100 text-zinc-700",
};

function Badge({ value }: { value: string }) {
  return (
    <span className={`rounded px-2 py-0.5 text-xs font-medium ${levelStyle[value] ?? "bg-zinc-100 text-zinc-700"}`}>
      {value}
    </span>
  );
}

const SkillMatrix = createComponentImplementation(SkillMatrixApi, ({ props }) => (
  <section className="flex flex-col gap-2" data-custom="SkillMatrix">
    {props.title ? <h3 className="text-base font-semibold">{props.title}</h3> : null}
    <table className="w-full text-left text-sm">
      <thead>
        <tr className="border-b border-zinc-200 text-zinc-500">
          <th className="py-1 pr-3 font-medium">Skill</th>
          <th className="py-1 pr-3 font-medium">Level</th>
          <th className="py-1 font-medium">Evidence</th>
        </tr>
      </thead>
      <tbody>
        {props.skills.map((skill, index) => (
          <tr key={index} className="border-b border-zinc-100 align-top">
            <td className="py-1.5 pr-3 font-medium">{skill.name}</td>
            <td className="py-1.5 pr-3">
              <Badge value={skill.level} />
            </td>
            <td className="py-1.5 text-zinc-600">{skill.evidence}</td>
          </tr>
        ))}
      </tbody>
    </table>
  </section>
));

const TopicTimeline = createComponentImplementation(TopicTimelineApi, ({ props }) => (
  <section className="flex flex-col gap-2" data-custom="TopicTimeline">
    {props.title ? <h3 className="text-base font-semibold">{props.title}</h3> : null}
    <ol className="flex flex-col gap-3 border-l border-zinc-200 pl-4">
      {props.topics.map((topic, index) => (
        <li key={index} className="flex flex-col gap-1">
          <div className="flex items-center gap-2">
            <span className="font-medium">{topic.topic}</span>
            <Badge value={topic.likelihood} />
          </div>
          <p className="text-sm text-zinc-600">{topic.why}</p>
        </li>
      ))}
    </ol>
  </section>
));

const STAR_FIELDS = [
  ["situation", "Situation", "setSituation"],
  ["task", "Task", "setTask"],
  ["action", "Action", "setAction"],
  ["result", "Result", "setResult"],
] as const;

const StarAnswerForm = createComponentImplementation(StarAnswerFormApi, ({ props }) => (
  <form
    className="flex flex-col gap-3"
    data-custom="StarAnswerForm"
    onSubmit={(event) => {
      event.preventDefault();
      props.submit();
    }}
  >
    {props.hint ? <p className="text-sm text-zinc-600">{props.hint}</p> : null}
    {STAR_FIELDS.map(([key, label, setter]) => (
      <label key={key} className="flex flex-col gap-1 text-sm font-medium">
        {label}
        <textarea
          name={key}
          rows={3}
          className="rounded border border-zinc-300 p-2 font-normal"
          value={props[key] ?? ""}
          onChange={(event) => props[setter](event.target.value)}
        />
      </label>
    ))}
    <button type="submit" className="self-start rounded bg-zinc-900 px-4 py-2 text-sm font-medium text-white">
      Submit answer
    </button>
  </form>
));

export const rendererBasicCatalog = basicCatalog.derive<ReactCatalogComponent>({
  catalogId: BASIC_CATALOG_ID,
  components: [...BASIC_COMPONENT_NAMES],
  instructions: BASIC_INSTRUCTIONS,
});

export const rendererCustomCatalog = basicCatalog.derive<ReactCatalogComponent>({
  catalogId: CUSTOM_CATALOG_ID,
  components: [...BASIC_COMPONENT_NAMES, SkillMatrix, TopicTimeline, StarAnswerForm],
  instructions: CUSTOM_INSTRUCTIONS,
});
