import { Image } from "expo-image";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { formatDate } from "@/lib/events";
import { TAG_EMOJI, TAG_LABELS, type JoinInEvent } from "@/lib/types";
import { Button, colors, styles } from "./ui";

// Porteret fra JoinInWeb/components/EventCard.tsx.
// Rediger/Slet/Deltagere ligger nu på detaljeskærmen; kortet viser info + Deltag-knap
// og pusher detaljeskærmen på stacken, når man trykker på det.

const GRADIENT_COLORS = ["#8b5cf6", "#0ea5e9", "#10b981", "#f97316"];

export default function EventCard({
  event,
  canJoin,
  participating,
  onToggleJoin,
  compact = false,
}: {
  event: JoinInEvent;
  canJoin?: boolean;
  participating?: boolean;
  onToggleJoin?: () => Promise<void>;
  compact?: boolean;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const [joining, setJoining] = useState(false);

  return (
    <Pressable
      onPress={() => router.push({ pathname: "/events/[id]", params: { id: String(event.id) } })}
      style={({ pressed }) => [styles.card, pressed && { opacity: 0.9 }]}
    >
      <View style={{ height: compact ? 110 : 170, backgroundColor: GRADIENT_COLORS[event.id % GRADIENT_COLORS.length] }}>
        {event.image && !imgFailed ? (
          <Image source={event.image} style={{ flex: 1 }} contentFit="cover" onError={() => setImgFailed(true)} transition={150} />
        ) : (
          <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
            <Text style={{ fontSize: 48 }}>{TAG_EMOJI[event.tags[0]] ?? "📅"}</Text>
          </View>
        )}
        <View style={{ position: "absolute", left: 10, top: 10, flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          {event.tags.map((tag) => (
            <View key={tag} style={{ backgroundColor: "rgba(255,255,255,0.92)", borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2 }}>
              <Text style={{ fontSize: 12, fontWeight: "600", color: colors.ink }}>
                {TAG_EMOJI[tag]} {TAG_LABELS[tag] ?? tag}
              </Text>
            </View>
          ))}
        </View>
      </View>

      <View style={{ padding: 14, gap: 6 }}>
        <Text style={{ fontSize: 13, fontWeight: "600", color: colors.violet }}>{formatDate(event.date)}</Text>
        <Text style={{ fontSize: compact ? 16 : 18, fontWeight: "700", color: colors.ink }} numberOfLines={2}>
          {event.title}
        </Text>
        {!compact && (
          <Text style={{ fontSize: 14, color: colors.text }} numberOfLines={2}>
            {event.description}
          </Text>
        )}
        <Text style={{ fontSize: 13, color: colors.muted }} numberOfLines={1}>
          📍 {event.address}
        </Text>
        <Text style={{ fontSize: 13, color: colors.muted }}>
          🙋 {event.host?.name ?? "Ukendt"} · 👥 {event.participantCount} deltagere
        </Text>

        {canJoin && onToggleJoin && (
          <Button
            title={participating ? "Afmeld" : "Deltag"}
            variant={participating ? "ghost" : "primary"}
            busy={joining}
            style={{ marginTop: 8 }}
            onPress={async () => {
              setJoining(true);
              try {
                await onToggleJoin();
              } finally {
                setJoining(false);
              }
            }}
          />
        )}
      </View>
    </Pressable>
  );
}
