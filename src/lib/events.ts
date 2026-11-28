export const EVENT_KINDS = [
  { id: "evangelism", label: "Evangelismo" },
  { id: "gathering", label: "Juntada" },
  { id: "other", label: "Otro" },
] as const;

export type EventKind = (typeof EVENT_KINDS)[number]["id"];

/** "Evangelismo en la plaza", or the kind when it has no name. */
export function eventLabel(kind: string, name: string | null) {
  return name?.trim() || EVENT_KINDS.find((k) => k.id === kind)?.label || "Evento";
}
