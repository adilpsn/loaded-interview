import type { SurfaceKind } from "../../src/lib/a2ui/sample";

type Json = Record<string, unknown>;

interface Extracted {
  components: Json[];
  dataModel: Json;
}

function setAt(target: Json, path: string, value: unknown) {
  const keys = path.split("/").filter(Boolean);
  if (keys.length === 0) {
    Object.assign(target, value as Json);
    return;
  }
  let node = target;
  for (const key of keys.slice(0, -1)) {
    node[key] = (node[key] as Json) ?? {};
    node = node[key] as Json;
  }
  node[keys[keys.length - 1]] = value;
}

function getAt(target: Json, path: string): unknown {
  return path
    .split("/")
    .filter(Boolean)
    .reduce<unknown>((node, key) => (node && typeof node === "object" ? (node as Json)[key] : undefined), target);
}

export function extract(messages: unknown[]): Extracted {
  const components: Json[] = [];
  const dataModel: Json = {};
  for (const message of messages as Json[]) {
    const create = message.createSurface as Json | undefined;
    const update = message.updateComponents as Json | undefined;
    const data = message.updateDataModel as Json | undefined;
    if (create?.components) components.push(...(create.components as Json[]));
    if (create?.dataModel) Object.assign(dataModel, create.dataModel);
    if (update?.components) components.push(...(update.components as Json[]));
    if (data) setAt(dataModel, (data.path as string) ?? "/", data.value);
  }
  return { components, dataModel };
}

const BOUND_PROPS: Record<string, string[]> = {
  TextField: ["value"],
  ChoicePicker: ["value"],
  CheckBox: ["value"],
  Slider: ["value"],
  StarAnswerForm: ["situation", "task", "action", "result"],
};

function pathOf(value: unknown) {
  return value && typeof value === "object" && typeof (value as Json)["@path"] === "string"
    ? ((value as Json)["@path"] as string)
    : undefined;
}

function collectPaths(value: unknown, into: string[]) {
  const path = pathOf(value);
  if (path) into.push(path);
  else if (value && typeof value === "object") for (const child of Object.values(value)) collectPaths(child, into);
}

function collectStrings(value: unknown, into: string[]) {
  if (typeof value === "string") into.push(value);
  else if (value && typeof value === "object") for (const child of Object.values(value)) collectStrings(child, into);
}

export interface Structure {
  componentTypes: Record<string, number>;
  boundPaths: string[];
  contextPaths: string[];
  contextCoversInputs: boolean;
  initialised: boolean;
  usesCustom: string[];
  fitsTask: boolean;
  notes: string[];
}

export function analyse(surface: SurfaceKind, inputId: string, messages: unknown[]): Structure {
  const { components, dataModel } = extract(messages);
  const componentTypes: Record<string, number> = {};
  const boundPaths: string[] = [];
  const contextPaths: string[] = [];
  const notes: string[] = [];
  for (const component of components) {
    const type = component.component as string;
    componentTypes[type] = (componentTypes[type] ?? 0) + 1;
    for (const prop of BOUND_PROPS[type] ?? []) {
      const path = pathOf(component[prop]);
      if (path) boundPaths.push(path);
    }
    for (const prop of ["action", "submit"]) {
      const action = component[prop] as Json | undefined;
      const event = action?.event as Json | undefined;
      if (event?.context) collectPaths(event.context, contextPaths);
    }
  }
  const contextCoversInputs =
    boundPaths.length > 0 &&
    boundPaths.every((path) => contextPaths.some((context) => path === context || path.startsWith(`${context}/`)));
  const initialised = boundPaths.every((path) => getAt(dataModel, path) !== undefined);
  const usesCustom = ["SkillMatrix", "TopicTimeline", "StarAnswerForm"].filter((name) => componentTypes[name]);
  const count = (name: string) => componentTypes[name] ?? 0;
  let fitsTask = false;
  if (surface === "prep-brief") {
    const strings: string[] = [];
    collectStrings(components, strings);
    collectStrings(dataModel, strings);
    const questions = strings.flatMap((text) => text.split("\n")).filter((line) => line.trim().endsWith("?")).length;
    const hasInputs = Object.keys(BOUND_PROPS).some((name) => count(name) > 0) || count("Button") > 0;
    fitsTask = questions >= 3 && strings.length >= 12 && !hasInputs;
    if (questions < 3) notes.push(`only ${questions} interviewer questions`);
    if (hasInputs) notes.push("has inputs or buttons");
  } else if (surface === "answer-input") {
    const behavioural = inputId.includes("behavioural");
    const choice = inputId.includes("choice");
    if (behavioural) fitsTask = count("StarAnswerForm") === 1 || count("TextField") >= 4;
    else if (choice) fitsTask = count("ChoicePicker") >= 1;
    else fitsTask = count("TextField") >= 1 && count("ChoicePicker") === 0;
    fitsTask = fitsTask && contextCoversInputs && initialised;
    if (!contextCoversInputs) notes.push("submit context misses bound inputs");
    if (!initialised) notes.push("bound values not initialised");
  } else {
    const role = (dataModel.role as Json | undefined) ?? {};
    const hasValues = typeof role.title === "string" && role.title.length > 0 && typeof role.company === "string";
    fitsTask = hasValues && count("TextField") >= 2 && count("ChoicePicker") >= 1 && contextCoversInputs && initialised;
    if (!hasValues) notes.push("title or company missing from /role");
    if (!contextCoversInputs) notes.push("confirm context misses bound inputs");
  }
  return { componentTypes, boundPaths, contextPaths, contextCoversInputs, initialised, usesCustom, fitsTask, notes };
}
