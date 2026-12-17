import { useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { api, ApiError, API_URL } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { GENDER_LABELS, type Gender } from "@/lib/types";
import { Button, Chip, colors, Field, Notice, styles } from "@/components/ui";

// Porteret fra JoinInWeb/app/login/page.tsx.
// Ingen router.push efter login: Stack.Protected i _layout.tsx skifter selv til forsiden,
// når session bliver sat.

type Mode = "login" | "signup";

// Backenden svarer 403 med denne besked, når emailen ikke er bekræftet (auth.service.ts)
const NOT_VERIFIED = "Please verify your email before logging in";

export default function LoginScreen() {
  const { login, signup } = useAuth();

  const [mode, setMode] = useState<Mode>("login");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [pendingEmail, setPendingEmail] = useState<{ email: string; sent: boolean } | null>(null);
  const [resendState, setResendState] = useState<"idle" | "sending" | "sent">("idle");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [age, setAge] = useState("");
  const [gender, setGender] = useState<Gender>("OTHER");

  async function handleSubmit() {
    setError(null);
    setBusy(true);
    try {
      if (mode === "login") {
        await login(email.trim(), password);
      } else {
        const res = await signup({ name: name.trim(), email: email.trim(), password, age: Number(age), gender });
        setPendingEmail({ email: email.trim(), sent: res.verificationEmailSent });
        setResendState("idle");
      }
    } catch (err) {
      if (err instanceof ApiError && err.status === 403 && err.message === NOT_VERIFIED) {
        setPendingEmail({ email: email.trim(), sent: true });
        setResendState("idle");
      } else {
        setError(err instanceof Error ? err.message : "Noget gik galt.");
      }
    } finally {
      setBusy(false);
    }
  }

  async function resend() {
    if (!pendingEmail) return;
    setResendState("sending");
    try {
      await api("/auth/resend-verification", { method: "POST", body: { email: pendingEmail.email } });
      setResendState("sent");
    } catch {
      setResendState("idle");
    }
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView contentContainerStyle={{ padding: 24, gap: 18, flexGrow: 1, justifyContent: "center" }} keyboardShouldPersistTaps="handled">
          {/* Branding (venstre side af web-login) */}
          <View style={{ backgroundColor: colors.violet, borderRadius: 24, padding: 24, gap: 8 }}>
            <Text style={{ color: colors.white, fontSize: 28, fontWeight: "900" }}>JoinIn</Text>
            <Text style={{ color: colors.white, fontSize: 18, fontWeight: "700" }}>Mød nye mennesker til ting du elsker.</Text>
            <Text style={{ fontSize: 24 }}>⚽ 🎵 🍕 🎲 🌲</Text>
          </View>

          {pendingEmail ? (
            // --- "Tjek din email" ---
            <View style={{ gap: 12, alignItems: "stretch" }}>
              <Text style={{ fontSize: 40, textAlign: "center" }}>📬</Text>
              <Text style={[styles.h1, { textAlign: "center" }]}>Bekræft din email</Text>
              {pendingEmail.sent ? (
                <Text style={{ color: colors.text, textAlign: "center" }}>
                  Vi har sendt et link til {pendingEmail.email}. Tryk på linket i mailen – derefter kan du logge ind.
                </Text>
              ) : (
                <Notice
                  tone="amber"
                  text={`Kontoen er oprettet, men mailen kunne ikke sendes til ${pendingEmail.email}. Linket er skrevet i backendens terminal.`}
                />
              )}
              <Button
                title={resendState === "sending" ? "Sender…" : resendState === "sent" ? "✓ Ny mail sendt" : "Send mailen igen"}
                variant="ghost"
                disabled={resendState !== "idle"}
                onPress={resend}
              />
              <Button
                title="Tilbage til log ind"
                onPress={() => {
                  setPendingEmail(null);
                  setMode("login");
                  setPassword("");
                }}
              />
            </View>
          ) : (
            <View style={{ gap: 14 }}>
              {/* Log ind / Opret konto */}
              <View style={{ flexDirection: "row", backgroundColor: "#f4f4f5", borderRadius: 12, padding: 4 }}>
                {(["login", "signup"] as Mode[]).map((m) => (
                  <Pressable
                    key={m}
                    onPress={() => {
                      setMode(m);
                      setError(null);
                    }}
                    style={{ flex: 1, paddingVertical: 10, borderRadius: 9, alignItems: "center", backgroundColor: mode === m ? colors.white : "transparent" }}
                  >
                    <Text style={{ fontWeight: "600", color: mode === m ? colors.ink : colors.muted }}>{m === "login" ? "Log ind" : "Opret konto"}</Text>
                  </Pressable>
                ))}
              </View>

              <Text style={styles.h1}>{mode === "login" ? "Velkommen tilbage 👋" : "Opret din konto"}</Text>

              {mode === "signup" && <Field label="Brugernavn" value={name} onChangeText={setName} autoCapitalize="none" autoComplete="username" />}
              <Field label="Email" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" />
              <Field label="Adgangskode" value={password} onChangeText={setPassword} secureTextEntry autoComplete={mode === "login" ? "current-password" : "new-password"} />

              {mode === "signup" && (
                <>
                  <Field label="Alder" value={age} onChangeText={setAge} keyboardType="number-pad" />
                  <View style={{ gap: 6 }}>
                    <Text style={styles.label}>Køn</Text>
                    <View style={{ flexDirection: "row", gap: 8 }}>
                      {(Object.keys(GENDER_LABELS) as Gender[]).map((g) => (
                        <Chip key={g} label={GENDER_LABELS[g]} active={gender === g} onPress={() => setGender(g)} />
                      ))}
                    </View>
                  </View>
                </>
              )}

              {error && <Notice text={error} />}
              <Button title={mode === "login" ? "Log ind" : "Opret konto"} busy={busy} onPress={handleSubmit} />
              <Text style={{ fontSize: 12, color: colors.muted, textAlign: "center" }}>Server: {API_URL}</Text>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
