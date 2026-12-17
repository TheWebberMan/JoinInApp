import { useFocusEffect } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import { Alert, FlatList, Text, TextInput, View } from "react-native";
import { useAuth } from "@/lib/auth";
import { GENDER_LABELS, type User } from "@/lib/types";
import { Badge, Button, colors, Empty, Notice, styles, useToast } from "@/components/ui";

// Porteret fra JoinInWeb/app/admin/users/page.tsx.
// Forskelle: tabellen er blevet til en liste af kort (en tabel er for bred til en telefon),
// og bekræftelses-<Modal> er erstattet af Alert.alert.
// Kun admins kan nå hertil (Stack.Protected guard={isAdmin} i _layout.tsx).

export default function AdminUsersScreen() {
  const { session, request } = useAuth();
  const toast = useToast();

  const [users, setUsers] = useState<User[] | null>(null);
  const [reports, setReports] = useState<Record<string, number>>({});
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  const load = useCallback(async () => {
    try {
      const list = await request<User[]>("/users");
      setUsers(list);
      setError(null);
      // Antal rapporteringer pr. bruger (GET /users/reports/:id)
      const counts = await Promise.all(
        list.map((u) => request<number>(`/users/reports/${u.id}`).then((n) => [u.id, n] as const).catch(() => [u.id, 0] as const)),
      );
      setReports(Object.fromEntries(counts));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Kunne ikke hente brugere");
    }
  }, [request]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (users ?? [])
      .filter((u) => !q || u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q))
      .sort((a, b) => (reports[b.id] ?? 0) - (reports[a.id] ?? 0)); // mest rapporterede øverst
  }, [users, search, reports]);

  const stats = useMemo(() => {
    const list = users ?? [];
    return [
      { label: "Brugere", value: list.length, color: colors.violet },
      { label: "Admins", value: list.filter((u) => u.role === "ADMIN").length, color: colors.amber },
      { label: "Bannede", value: list.filter((u) => u.profile_standing === "BANNED").length, color: colors.rose },
    ];
  }, [users]);

  function confirm(kind: "ban" | "admin", user: User) {
    const banned = user.profile_standing === "BANNED";
    const title = kind === "admin" ? "Gør til admin?" : banned ? "Fjern ban?" : "Ban bruger?";
    const text =
      kind === "admin"
        ? `${user.name} får fuld admin-adgang. Det kan ikke fjernes herfra.`
        : banned
          ? `${user.name} kan logge ind igen.`
          : `${user.name} vil ikke længere kunne logge ind.`;

    Alert.alert(title, text, [
      { text: "Annuller", style: "cancel" },
      {
        text: "Bekræft",
        style: kind === "ban" && !banned ? "destructive" : "default",
        onPress: async () => {
          try {
            if (kind === "ban") {
              const updated = await request<User>(`/users/ban/${user.id}`);
              toast(updated.profile_standing === "BANNED" ? `${user.name} er bannet` : `${user.name} er ikke længere bannet`);
            } else {
              await request<User>(`/users/admins/${user.id}`);
              toast(`${user.name} er nu admin`);
            }
            load();
          } catch (err) {
            toast(err instanceof Error ? err.message : "Handlingen fejlede", "error");
          }
        },
      },
    ]);
  }

  const header = (
    <View style={{ gap: 14, marginBottom: 4 }}>
      <View style={{ flexDirection: "row", gap: 10 }}>
        {stats.map((s) => (
          <View key={s.label} style={[styles.card, { flex: 1, padding: 14 }]}>
            <Text style={{ fontSize: 11, fontWeight: "700", color: colors.muted }}>{s.label.toUpperCase()}</Text>
            <Text style={{ fontSize: 26, fontWeight: "800", color: s.color }}>{users ? s.value : "–"}</Text>
          </View>
        ))}
      </View>
      <TextInput style={styles.field} placeholder="🔎 Søg navn eller email…" placeholderTextColor={colors.muted} value={search} onChangeText={setSearch} autoCapitalize="none" />
      {error && <Notice text={error} />}
    </View>
  );

  return (
    <FlatList
      data={visible}
      keyExtractor={(u) => u.id}
      contentContainerStyle={{ padding: 16, gap: 12 }}
      contentInsetAdjustmentBehavior="automatic"
      ListHeaderComponent={header}
      ListEmptyComponent={<Empty icon={users ? "🙈" : "⏳"} title={users ? "Ingen brugere fundet." : "Henter brugere…"} />}
      renderItem={({ item: u }) => {
        const isMe = u.id === session?.id;
        const banned = u.profile_standing === "BANNED";
        const count = reports[u.id];
        return (
          <View style={[styles.card, { padding: 14, gap: 10 }]}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
              <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: colors.violet, alignItems: "center", justifyContent: "center" }}>
                <Text style={{ color: colors.white, fontWeight: "800" }}>{u.name?.[0]?.toUpperCase()}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontWeight: "700", color: colors.ink }}>
                  {u.name} {isMe && <Text style={{ color: colors.muted, fontWeight: "400" }}>(dig)</Text>}
                </Text>
                <Text style={{ fontSize: 12, color: colors.muted }}>{u.email}</Text>
                <Text style={{ fontSize: 12, color: colors.muted }}>
                  {u.age} år · {GENDER_LABELS[u.gender] ?? u.gender}
                </Text>
              </View>
            </View>
            <View style={{ flexDirection: "row", gap: 6, flexWrap: "wrap" }}>
              <Badge label={u.role} tone={u.role === "ADMIN" ? "amber" : "zinc"} />
              <Badge label={banned ? "BANNET" : "OK"} tone={banned ? "rose" : "emerald"} />
              <Badge label={`${count ?? "…"} rapporter`} tone={(count ?? 0) >= 3 ? "rose" : "zinc"} />
            </View>
            <View style={{ flexDirection: "row", gap: 8 }}>
              {u.role !== "ADMIN" && <Button title="Gør til admin" variant="ghost" style={{ flex: 1 }} onPress={() => confirm("admin", u)} />}
              {!isMe && <Button title={banned ? "Fjern ban" : "Ban"} variant={banned ? "ghost" : "danger"} style={{ flex: 1 }} onPress={() => confirm("ban", u)} />}
            </View>
          </View>
        );
      }}
    />
  );
}
