import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { View } from "react-native";
import { api } from "@/lib/api";
import { Button, Empty } from "@/components/ui";

// Porteret fra JoinInWeb/app/verify/VerifyEmail.tsx.
// Åbnes via deep link: joinin://verify?token=... (scheme "joinin" står i app.json).
// GET /auth/verify?token=...
export default function VerifyScreen() {
  const { token } = useLocalSearchParams<{ token?: string }>();
  const [state, setState] = useState<"loading" | "ok" | "error">(token ? "loading" : "error");
  const [message, setMessage] = useState(token ? "" : "Linket mangler en kode.");

  useEffect(() => {
    if (!token) return;
    api(`/auth/verify?token=${encodeURIComponent(token)}`)
      .then(() => setState("ok"))
      .catch((err) => {
        setState("error");
        setMessage(err.message);
      });
  }, [token]);

  return (
    <View style={{ padding: 24, gap: 16 }}>
      {state === "loading" && <Empty icon="⏳" title="Bekræfter din email…" />}
      {state === "ok" && <Empty icon="✅" title="Din email er bekræftet" text="Du kan nu logge ind." />}
      {state === "error" && <Empty icon="⚠️" title="Linket virker ikke" text={message} />}
      {state !== "loading" && <Button title="Til log ind" onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))} />}
    </View>
  );
}
