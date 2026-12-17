import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from "react-native";
import { joinDate, splitDate } from "@/lib/events";
import { EVENT_TAGS, TAG_EMOJI, TAG_LABELS, type EventInput, type EventTag, type JoinInEvent } from "@/lib/types";
import { Button, Chip, Field, Notice, styles } from "./ui";

// Porteret fra JoinInWeb/components/EventForm.tsx.
// Forskelle: <input type="datetime-local"> findes ikke i React Native, så dato og tid
// er to tekstfelter. Aldersgruppe (minAge/maxAge) er med, fordi backenden kræver den.

export default function EventForm({
  initial,
  submitLabel,
  onSubmit,
}: {
  initial?: JoinInEvent;
  submitLabel: string;
  onSubmit: (input: EventInput) => Promise<void>;
}) {
  const start = initial ? splitDate(initial.date) : { day: "", time: "" };
  const [title, setTitle] = useState(initial?.title ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [tags, setTags] = useState<EventTag[]>(initial?.tags ?? []);
  const [day, setDay] = useState(start.day);
  const [time, setTime] = useState(start.time);
  const [address, setAddress] = useState(initial?.address ?? "");
  const [image, setImage] = useState(initial?.image ?? "");
  const [minAge, setMinAge] = useState(String(initial?.minAge ?? 18));
  const [maxAge, setMaxAge] = useState(String(initial?.maxAge ?? 99));
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const toggleTag = (tag: EventTag) => setTags((t) => (t.includes(tag) ? t.filter((x) => x !== tag) : [...t, tag]));

  async function submit() {
    const date = joinDate(day.trim(), time.trim());
    const min = Number(minAge);
    const max = Number(maxAge);
    if (![title, description, address, image].every((v) => v.trim())) return setError("Udfyld alle felter.");
    if (tags.length === 0) return setError("Vælg mindst ét tag.");
    if (!date) return setError("Skriv datoen som ÅÅÅÅ-MM-DD og tiden som TT:MM.");
    if (!Number.isInteger(min) || !Number.isInteger(max) || min < 0 || max > 120 || min > max)
      return setError("Aldersgruppen skal være hele tal mellem 0 og 120, og min ≤ max.");

    setError(null);
    setSaving(true);
    try {
      await onSubmit({ title: title.trim(), description: description.trim(), tags, date, address: address.trim(), image: image.trim(), minAge: min, maxAge: max });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Noget gik galt.");
      setSaving(false);
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView contentContainerStyle={{ padding: 20, gap: 16 }} keyboardShouldPersistTaps="handled">
        <Field label="Titel" value={title} onChangeText={setTitle} placeholder="Fx Fredagsbar på Nørrebro" />
        <Field label="Beskrivelse" value={description} onChangeText={setDescription} placeholder="Hvad skal der ske?" multiline />

        <View style={{ gap: 6 }}>
          <Text style={styles.label}>Tags</Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {EVENT_TAGS.map((tag) => (
              <Chip key={tag} label={`${TAG_EMOJI[tag]} ${TAG_LABELS[tag]}`} active={tags.includes(tag)} onPress={() => toggleTag(tag)} />
            ))}
          </View>
        </View>

        <View style={{ flexDirection: "row", gap: 12 }}>
          <View style={{ flex: 3 }}>
            <Field label="Dato" value={day} onChangeText={setDay} placeholder="2027-01-15" keyboardType="numbers-and-punctuation" />
          </View>
          <View style={{ flex: 2 }}>
            <Field label="Tid" value={time} onChangeText={setTime} placeholder="18:00" keyboardType="numbers-and-punctuation" />
          </View>
        </View>

        <Field label="Adresse" value={address} onChangeText={setAddress} placeholder="Gade 1, 2200 København N" />
        <Field label="Billede-URL" value={image} onChangeText={setImage} placeholder="https://..." autoCapitalize="none" keyboardType="url" />

        <View style={{ flexDirection: "row", gap: 12 }}>
          <View style={{ flex: 1 }}>
            <Field label="Min. alder" value={minAge} onChangeText={setMinAge} keyboardType="number-pad" />
          </View>
          <View style={{ flex: 1 }}>
            <Field label="Maks. alder" value={maxAge} onChangeText={setMaxAge} keyboardType="number-pad" />
          </View>
        </View>

        {error && <Notice text={error} />}
        <Button title={submitLabel} busy={saving} onPress={submit} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
