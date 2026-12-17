import { router } from "expo-router";
import { useAuth } from "@/lib/auth";
import type { EventInput } from "@/lib/types";
import EventForm from "@/components/EventForm";
import { useToast } from "@/components/ui";

// "Opret event" – var en <Modal> på web (app/page.tsx), er nu en modal-skærm i stacken.
// POST /events: den indloggede bruger bliver vært (HOSTS-kanten i Neo4j).
export default function NewEventScreen() {
  const { request } = useAuth();
  const toast = useToast();

  async function create(input: EventInput) {
    await request("/events", { method: "POST", body: input });
    toast("Event oprettet");
    router.back(); // listen henter igen via useFocusEffect
  }

  return <EventForm submitLabel="Opret event" onSubmit={create} />;
}
