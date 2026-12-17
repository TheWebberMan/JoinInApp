import { router, Stack, useFocusEffect } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import { FlatList, Pressable, RefreshControl, ScrollView, Switch, Text, TextInput, View } from "react-native";
import { useAuth } from "@/lib/auth";
import { deletedEventIds, normalizeEvent } from "@/lib/events";
import { useParticipation } from "@/lib/participation";
import { EVENT_TAGS, TAG_EMOJI, TAG_LABELS, type EventTag, type JoinInEvent } from "@/lib/types";
import EventCard from "@/components/EventCard";
import { Button, Chip, colors, Empty, Notice, styles, useToast } from "@/components/ui";

// Porteret fra JoinInWeb/app/page.tsx (eventlisten).
// Forskelle:
// - Header.tsx er erstattet af stackens header (Brugere / Log ud til højre).
// - Opret/Rediger/Slet-dialogerne er egne skærme i stacken i stedet for <Modal>.
// - useFocusEffect henter listen igen, når man kommer tilbage hertil (fx efter "Opret event").

export default function EventsScreen() {
  const { session, isAdmin, request, logout } = useAuth();
  const toast = useToast();
  const { isParticipating, toggle } = useParticipation();

  const [events, setEvents] = useState<JoinInEvent[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState("");
  const [tagFilter, setTagFilter] = useState<EventTag | null>(null);
  const [onlyMine, setOnlyMine] = useState(false);

  // GET /events (kræver login – backenden filtrerer på brugerens alder)
  const load = useCallback(async () => {
    try {
      const data = await request<(JoinInEvent & { tag?: string })[]>("/events");
      setEvents(data.filter((e) => !deletedEventIds.has(e.id)).map(normalizeEvent));
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Kunne ikke hente events");
    }
  }, [request]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const visible = useMemo(() => {
    if (!events) return [];
    const q = search.trim().toLowerCase();
    return events
      .filter((e) => !tagFilter || e.tags?.includes(tagFilter))
      .filter((e) => !onlyMine || e.host?.id === session?.id)
      .filter((e) => !q || [e.title, e.description, e.address].some((v) => v.toLowerCase().includes(q)))
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  }, [events, search, tagFilter, onlyMine, session?.id]);

  // Deltag/Afmeld: backenden skifter selv mellem de to (toggle)
  async function toggleJoin(event: JoinInEvent) {
    try {
      const now = await toggle(event.id);
      setEvents((prev) => prev?.map((e) => (e.id === event.id ? { ...e, participantCount: Math.max(0, e.participantCount + (now ? 1 : -1)) } : e)) ?? prev);
      toast(now ? `Du deltager i "${event.title}"` : `Du er afmeldt "${event.title}"`);
    } catch (err) {
      toast(err instanceof Error ? err.message : "Noget gik galt", "error");
    }
  }

  const header = (
    <View style={{ gap: 14, marginBottom: 6 }}>
      <View>
        <Text style={{ fontSize: 13, fontWeight: "600", color: colors.violet }}>Hej {session?.name} 👋</Text>
        <Text style={styles.h1}>Find dit næste event</Text>
      </View>
      <Button title="＋ Opret event" onPress={() => router.push("/events/new")} />
      <TextInput
        style={styles.field}
        placeholder="🔎 Søg i titel, beskrivelse, adresse…"
        placeholderTextColor={colors.muted}
        value={search}
        onChangeText={setSearch}
      />
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <Text style={{ color: colors.text }}>Kun mine events</Text>
        <Switch value={onlyMine} onValueChange={setOnlyMine} trackColor={{ true: colors.violet }} />
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        <Chip label="Alle" active={tagFilter === null} onPress={() => setTagFilter(null)} />
        {EVENT_TAGS.map((tag) => (
          <Chip key={tag} label={`${TAG_EMOJI[tag]} ${TAG_LABELS[tag]}`} active={tagFilter === tag} onPress={() => setTagFilter(tagFilter === tag ? null : tag)} />
        ))}
      </ScrollView>
      {error && <Notice text={error} />}
    </View>
  );

  return (
    <>
      <Stack.Screen
        options={{
          headerRight: () => (
            <View style={{ flexDirection: "row", gap: 16 }}>
              {isAdmin && (
                <Pressable onPress={() => router.push("/admin/users")} hitSlop={8}>
                  <Text style={{ color: colors.amber, fontWeight: "700" }}>Brugere</Text>
                </Pressable>
              )}
              <Pressable onPress={logout} hitSlop={8}>
                <Text style={{ color: colors.violet, fontWeight: "600" }}>Log ud</Text>
              </Pressable>
            </View>
          ),
        }}
      />
      <FlatList
        data={visible}
        keyExtractor={(e) => String(e.id)}
        contentContainerStyle={{ padding: 16, gap: 16 }}
        contentInsetAdjustmentBehavior="automatic"
        ListHeaderComponent={header}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={async () => {
              setRefreshing(true);
              await load();
              setRefreshing(false);
            }}
          />
        }
        ListEmptyComponent={
          events === null ? (
            <Empty icon="⏳" title="Henter events…" />
          ) : (
            <Empty icon="🗓️" title="Ingen events fundet" text={events.length === 0 ? "Der er ingen events endnu – vær den første!" : "Prøv at ændre dine filtre."} />
          )
        }
        renderItem={({ item }) => {
          const isHost = item.host?.id === session?.id;
          return <EventCard event={item} canJoin={!isHost} participating={isParticipating(item.id)} onToggleJoin={() => toggleJoin(item)} />;
        }}
      />
    </>
  );
}
