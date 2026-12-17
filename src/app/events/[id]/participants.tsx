import { Stack, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { FlatList, Text, View } from "react-native";
import { useAuth } from "@/lib/auth";
import { formatDate } from "@/lib/events";
import type { Participant } from "@/lib/types";
import { colors, Empty, Notice } from "@/components/ui";

// Porteret fra JoinInWeb/components/ParticipantsModal.tsx. Kun for admins
// (beskyttet af Stack.Protected i _layout.tsx og af RolesGuard i backenden).
// GET /events/participants/:id
export default function ParticipantsScreen() {
  const { id, title } = useLocalSearchParams<{ id: string; title?: string }>();
  const { request } = useAuth();
  const [participants, setParticipants] = useState<Participant[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    request<Participant[]>(`/events/participants/${id}`)
      .then(setParticipants)
      .catch((err) => setError(err.message));
  }, [id, request]);

  return (
    <>
      <Stack.Screen options={{ title: title ? `Deltagere – ${title}` : "Deltagere" }} />
      {error ? (
        <View style={{ padding: 20 }}>
          <Notice text={error} />
        </View>
      ) : (
        <FlatList
          data={participants ?? []}
          keyExtractor={(p) => p.id}
          contentContainerStyle={{ padding: 16 }}
          ListEmptyComponent={<Empty icon={participants ? "🙈" : "⏳"} title={participants ? "Ingen har tilmeldt sig endnu." : "Henter deltagere…"} />}
          ItemSeparatorComponent={() => <View style={{ height: 1, backgroundColor: colors.line }} />}
          renderItem={({ item }) => (
            <View style={{ flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12 }}>
              <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: colors.violetLight, alignItems: "center", justifyContent: "center" }}>
                <Text style={{ color: colors.violet, fontWeight: "700" }}>{item.name?.[0]?.toUpperCase()}</Text>
              </View>
              <Text style={{ flex: 1, fontWeight: "600", color: colors.ink }}>{item.name}</Text>
              <Text style={{ fontSize: 12, color: colors.muted }}>{formatDate(item.joinedAt)}</Text>
            </View>
          )}
        />
      )}
    </>
  );
}
