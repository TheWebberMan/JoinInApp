import { Image } from "expo-image";
import { router, Stack, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useState } from "react";
import { Alert, ScrollView, Text, View } from "react-native";
import { useAuth } from "@/lib/auth";
import { deletedEventIds, formatDate, normalizeEvent } from "@/lib/events";
import { useParticipation } from "@/lib/participation";
import { TAG_EMOJI, TAG_LABELS, type JoinInEvent } from "@/lib/types";
import EventCard from "@/components/EventCard";
import { Button, colors, Empty, Notice, styles, useToast } from "@/components/ui";

// Porteret fra JoinInWeb/app/events/[id]/EventDetail.tsx.
// Forskelle:
// - Rediger og Deltagere åbnes som modal-skærme i stacken.
// - Slet bruger Alert.alert (native bekræftelsesdialog) i stedet for <Modal>.
// - Trykker man på et relateret event, pushes en NY detaljeskærm ovenpå denne,
//   så tilbage-knappen går tilbage til det forrige event (det er stack-navigation).

export default function EventDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session, isAdmin, request } = useAuth();
  const toast = useToast();
  const { isParticipating, toggle } = useParticipation();

  const [event, setEvent] = useState<JoinInEvent | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);
  const [related, setRelated] = useState<JoinInEvent[] | null>(null);

  // GET /events/:id og GET /events/related/:id – hentes igen når skærmen får fokus (fx efter Rediger)
  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      request<JoinInEvent>(`/events/${id}`)
        .then((data) => !cancelled && (setEvent(normalizeEvent(data)), setError(null)))
        .catch((err) => !cancelled && setError(err.message));
      request<JoinInEvent[]>(`/events/related/${id}`)
        .then((data) => !cancelled && setRelated(data.map(normalizeEvent)))
        .catch(() => !cancelled && setRelated([]));
      return () => {
        cancelled = true;
      };
    }, [id, request]),
  );

  if (error) {
    return (
      <View style={{ padding: 24, gap: 16 }}>
        <Empty icon="🔍" title="Eventet blev ikke fundet" text={error} />
        <Button title="Tilbage til events" onPress={() => router.back()} />
      </View>
    );
  }

  if (!event) return <Empty icon="⏳" title="Henter event…" />;

  const isHost = event.host?.id === session?.id;
  const participating = isParticipating(event.id);

  async function toggleJoin() {
    setBusy(true);
    try {
      const now = await toggle(event!.id);
      setEvent((e) => (e ? { ...e, participantCount: Math.max(0, e.participantCount + (now ? 1 : -1)) } : e));
      toast(now ? `Du deltager i "${event!.title}"` : `Du er afmeldt "${event!.title}"`);
    } catch (err) {
      toast(err instanceof Error ? err.message : "Noget gik galt", "error");
    } finally {
      setBusy(false);
    }
  }

  function confirmDelete() {
    Alert.alert("Slet event?", `Er du sikker på at du vil slette "${event!.title}"? Alle tilmeldinger slettes også.`, [
      { text: "Annuller", style: "cancel" },
      {
        text: "Slet event",
        style: "destructive",
        onPress: async () => {
          try {
            await request(`/events/${event!.id}`, { method: "DELETE" });
            deletedEventIds.add(event!.id);
            toast("Event slettet");
            router.back();
          } catch (err) {
            toast(err instanceof Error ? err.message : "Kunne ikke slette", "error");
          }
        },
      },
    ]);
  }

  const info = [
    { icon: "📅", label: "Hvornår", value: formatDate(event.date) },
    { icon: "📍", label: "Hvor", value: event.address },
    { icon: "🙋", label: "Vært", value: event.host?.name ?? "Ukendt" },
    { icon: "👥", label: "Deltagere", value: `${event.participantCount} tilmeldt` },
    ...(event.minAge != null ? [{ icon: "🎂", label: "Alder", value: `${event.minAge}–${event.maxAge} år` }] : []),
  ];

  return (
    <ScrollView contentContainerStyle={{ paddingBottom: 40 }} contentInsetAdjustmentBehavior="automatic">
      <Stack.Screen options={{ title: event.title }} />

      {/* Billede med tags */}
      <View style={{ height: 240, backgroundColor: "#8b5cf6" }}>
        {event.image && !imgFailed ? (
          <Image source={event.image} style={{ flex: 1 }} contentFit="cover" onError={() => setImgFailed(true)} />
        ) : (
          <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
            <Text style={{ fontSize: 72 }}>{TAG_EMOJI[event.tags[0]] ?? "📅"}</Text>
          </View>
        )}
        <View style={{ position: "absolute", left: 16, bottom: 16, flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          {event.tags.map((tag) => (
            <View key={tag} style={{ backgroundColor: "rgba(255,255,255,0.92)", borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 }}>
              <Text style={{ fontSize: 12, fontWeight: "600" }}>
                {TAG_EMOJI[tag]} {TAG_LABELS[tag] ?? tag}
              </Text>
            </View>
          ))}
        </View>
      </View>

      <View style={{ padding: 20, gap: 18 }}>
        <Text style={styles.h1}>{event.title}</Text>
        <Text style={{ fontSize: 16, lineHeight: 24, color: colors.text }}>{event.description}</Text>

        <View style={{ backgroundColor: "#f4f4f5", borderRadius: 16, padding: 16, gap: 12 }}>
          {info.map((row) => (
            <View key={row.label} style={{ flexDirection: "row", gap: 12 }}>
              <Text style={{ fontSize: 18 }}>{row.icon}</Text>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 11, fontWeight: "700", color: colors.muted, letterSpacing: 0.5 }}>{row.label.toUpperCase()}</Text>
                <Text style={{ fontSize: 15, fontWeight: "500", color: colors.ink }}>{row.value}</Text>
              </View>
            </View>
          ))}
        </View>

        {/* Handlinger */}
        <View style={{ gap: 10 }}>
          {!isHost && (
            <>
              {participating && <Notice tone="emerald" text="✓ Du deltager i dette event" />}
              <Button title={participating ? "Afmeld" : "Deltag"} variant={participating ? "ghost" : "primary"} busy={busy} onPress={toggleJoin} />
            </>
          )}
          {isAdmin && (
            <Button
              title="Se deltagere"
              variant="ghost"
              onPress={() => router.push({ pathname: "/events/[id]/participants", params: { id: String(event.id), title: event.title } })}
            />
          )}
          {isHost && (
            <View style={{ flexDirection: "row", gap: 10 }}>
              <Button
                title="Rediger"
                variant="ghost"
                style={{ flex: 1 }}
                onPress={() => router.push({ pathname: "/events/[id]/edit", params: { id: String(event.id) } })}
              />
              <Button title="Slet" variant="danger" style={{ flex: 1 }} onPress={confirmDelete} />
            </View>
          )}
        </View>

        {/* Relaterede events (to hop i grafen: deltagere → deres andre events) */}
        <View style={{ gap: 6, marginTop: 8 }}>
          <Text style={{ fontSize: 20, fontWeight: "800", color: colors.ink }}>Andre events du måske vil synes om</Text>
          <Text style={{ color: colors.muted }}>Events som andre deltagere også deltager i.</Text>
        </View>
        {related === null ? (
          <Text style={{ color: colors.muted }}>Henter…</Text>
        ) : related.length === 0 ? (
          <Text style={{ color: colors.muted }}>Ingen relaterede events fundet.</Text>
        ) : (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12 }}>
            {related.map((r) => (
              <View key={r.id} style={{ width: 240 }}>
                <EventCard event={r} compact />
              </View>
            ))}
          </ScrollView>
        )}
      </View>
    </ScrollView>
  );
}
