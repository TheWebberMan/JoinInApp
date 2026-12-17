// Kopieret uændret fra JoinInWeb/lib/participation.ts

import { useCallback, useEffect, useState } from "react";
import { useAuth } from "./auth";

// Svaret fra POST /events/participate/:id (toggle i backenden)
interface ToggleResponse {
  action: "joined" | "left";
  participation?: { userId: string; eventId: number; joinedAt: string };
}

// Holder styr på hvilke events den indloggede bruger deltager i, og
// tilmelder/afmelder via POST /events/participate/:id (toggle i backenden).
export function useParticipation() {
  const { session, request } = useAuth();
  // Gemmes sammen med bruger-id'et, så en anden brugers liste aldrig vises efter logud/login
  const [state, setState] = useState<{ userId: string; ids: Set<number> } | null>(null);

  useEffect(() => {
    if (!session) return;
    let cancelled = false;
    request<number[]>("/events/participating")
      .then((ids) => !cancelled && setState({ userId: session.id, ids: new Set(ids) }))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [session, request]);

  const ids = session && state?.userId === session.id ? state.ids : null;

  const isParticipating = useCallback((eventId: number) => ids?.has(eventId) ?? false, [ids]);

  /** Skifter tilmelding. Returnerer true hvis brugeren nu deltager, false hvis afmeldt. */
  const toggle = useCallback(
    async (eventId: number) => {
      const res = await request<ToggleResponse>(`/events/participate/${eventId}`, { method: "POST" });
      const participating = res.action === "joined";
      setState((prev) => {
        const next = new Set(prev?.ids);
        if (participating) next.add(eventId);
        else next.delete(eventId);
        return { userId: session!.id, ids: next };
      });
      return participating;
    },
    [request, session],
  );

  return { isParticipating, toggle, loaded: ids !== null };
}
