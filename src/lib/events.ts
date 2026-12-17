import type { EventTag, JoinInEvent } from "./types";

// Porteret fra JoinInWeb/lib/events.ts

// Events der er slettet i denne session. Backenden svarer på DELETE før sletningen
// i databasen er færdig, så en ny hentning kan stadig indeholde eventet et øjeblik.
export const deletedEventIds = new Set<number>();

// Ældre events i databasen har ét "tag" i stedet for en "tags"-liste
export function normalizeEvent(e: JoinInEvent & { tag?: string }): JoinInEvent {
  return { ...e, tags: e.tags ?? (e.tag ? [e.tag as EventTag] : []) };
}

export function formatDate(value: string) {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString("da-DK", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

const pad = (n: number) => String(n).padStart(2, "0");

// Til formularen: ISO-dato → "YYYY-MM-DD" og "HH:mm" i lokal tid
export function splitDate(value: string): { day: string; time: string } {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return { day: "", time: "" };
  return {
    day: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`,
    time: `${pad(d.getHours())}:${pad(d.getMinutes())}`,
  };
}

// Fra formularen: "YYYY-MM-DD" + "HH:mm" → "YYYY-MM-DDTHH:mm" (samme format som web's datetime-local)
export function joinDate(day: string, time: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !/^\d{1,2}:\d{2}$/.test(time)) return null;
  const [h, m] = time.split(":");
  const value = `${day}T${pad(Number(h))}:${m}`;
  return Number.isNaN(new Date(value).getTime()) ? null : value;
}
