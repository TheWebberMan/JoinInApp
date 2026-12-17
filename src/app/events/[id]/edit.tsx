import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth";
import { normalizeEvent } from "@/lib/events";
import type { EventInput, JoinInEvent } from "@/lib/types";
import EventForm from "@/components/EventForm";
import { Empty, useToast } from "@/components/ui";

// "Rediger event" – var en <Modal> på web, er nu en modal-skærm i stacken.
// PATCH /events/:id (backenden tjekker, at man er værten).
export default function EditEventScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { request } = useAuth();
  const toast = useToast();
  const [event, setEvent] = useState<JoinInEvent | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    request<JoinInEvent>(`/events/${id}`)
      .then((e) => setEvent(normalizeEvent(e)))
      .catch((err) => setError(err.message));
  }, [id, request]);

  async function save(input: EventInput) {
    await request(`/events/${id}`, { method: "PATCH", body: input });
    toast("Event opdateret");
    router.back(); // detaljeskærmen henter igen via useFocusEffect
  }

  if (error) return <Empty icon="🔍" title="Kunne ikke hente eventet" text={error} />;
  if (!event) return <Empty icon="⏳" title="Henter…" />;
  return <EventForm initial={event} submitLabel="Gem ændringer" onSubmit={save} />;
}
