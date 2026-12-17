import { createContext, useCallback, useContext, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
  type ViewStyle,
} from "react-native";

// Små genbrugelige byggeklodser. De erstatter web-appens Tailwind-klasser
// (btn, btn-primary, btn-ghost, btn-danger, field, label) fra globals.css.

export const colors = {
  violet: "#7c3aed",
  violetLight: "#ede9fe",
  fuchsia: "#d946ef",
  ink: "#18181b",
  text: "#3f3f46",
  muted: "#71717a",
  line: "#e4e4e7",
  bg: "#fafafa",
  white: "#ffffff",
  rose: "#e11d48",
  roseLight: "#fff1f2",
  emerald: "#047857",
  emeraldLight: "#ecfdf5",
  amber: "#b45309",
  amberLight: "#fef3c7",
};

type ButtonVariant = "primary" | "ghost" | "danger";

export function Button({
  title,
  onPress,
  variant = "primary",
  busy = false,
  disabled = false,
  style,
}: {
  title: string;
  onPress: () => void;
  variant?: ButtonVariant;
  busy?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
}) {
  const off = disabled || busy;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={off}
      style={({ pressed }) => [styles.btn, styles[variant], pressed && { opacity: 0.8 }, off && { opacity: 0.5 }, style]}
    >
      {busy ? (
        <ActivityIndicator color={variant === "primary" ? colors.white : colors.violet} />
      ) : (
        <Text style={[styles.btnText, variant === "primary" ? { color: colors.white } : variant === "danger" ? { color: colors.rose } : { color: colors.ink }]}>
          {title}
        </Text>
      )}
    </Pressable>
  );
}

export function Field({ label, ...props }: TextInputProps & { label: string }) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={styles.label}>{label}</Text>
      <TextInput placeholderTextColor={colors.muted} {...props} style={[styles.field, props.multiline && { minHeight: 96, textAlignVertical: "top" }, props.style]} />
    </View>
  );
}

export function Chip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[styles.chip, active && styles.chipActive]}>
      <Text style={[styles.chipText, active && { color: colors.white }]}>{label}</Text>
    </Pressable>
  );
}

export function Badge({ label, tone }: { label: string; tone: "violet" | "amber" | "rose" | "emerald" | "zinc" }) {
  const map = {
    violet: [colors.violetLight, colors.violet],
    amber: [colors.amberLight, colors.amber],
    rose: [colors.roseLight, colors.rose],
    emerald: [colors.emeraldLight, colors.emerald],
    zinc: ["#f4f4f5", colors.text],
  } as const;
  const [bg, fg] = map[tone];
  return (
    <View style={{ backgroundColor: bg, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2, alignSelf: "flex-start" }}>
      <Text style={{ color: fg, fontSize: 11, fontWeight: "700", letterSpacing: 0.4 }}>{label}</Text>
    </View>
  );
}

export function Notice({ text, tone = "rose" }: { text: string; tone?: "rose" | "amber" | "emerald" }) {
  const bg = { rose: colors.roseLight, amber: colors.amberLight, emerald: colors.emeraldLight }[tone];
  const fg = { rose: colors.rose, amber: colors.amber, emerald: colors.emerald }[tone];
  return (
    <View style={{ backgroundColor: bg, borderRadius: 12, padding: 12 }}>
      <Text style={{ color: fg, fontSize: 14 }}>{text}</Text>
    </View>
  );
}

export function Empty({ icon, title, text }: { icon: string; title: string; text?: string }) {
  return (
    <View style={{ alignItems: "center", padding: 32, gap: 6 }}>
      <Text style={{ fontSize: 40 }}>{icon}</Text>
      <Text style={{ fontSize: 17, fontWeight: "700", color: colors.ink }}>{title}</Text>
      {text ? <Text style={{ color: colors.muted, textAlign: "center" }}>{text}</Text> : null}
    </View>
  );
}

// --- Toast: erstatter components/Toast.tsx fra web --------------------------

type ToastFn = (message: string, kind?: "success" | "error") => void;
const ToastContext = createContext<ToastFn>(() => {});

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toast, setToast] = useState<{ message: string; kind: "success" | "error" } | null>(null);
  const [opacity] = useState(() => new Animated.Value(0));
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const show = useCallback<ToastFn>(
    (message, kind = "success") => {
      setToast({ message, kind });
      if (timer.current) clearTimeout(timer.current);
      Animated.timing(opacity, { toValue: 1, duration: 150, useNativeDriver: true }).start();
      timer.current = setTimeout(() => {
        Animated.timing(opacity, { toValue: 0, duration: 200, useNativeDriver: true }).start(() => setToast(null));
      }, 2500);
    },
    [opacity],
  );

  return (
    <ToastContext.Provider value={show}>
      {children}
      {toast && (
        <Animated.View pointerEvents="none" style={[styles.toast, { opacity }, toast.kind === "error" && { backgroundColor: colors.rose }]}>
          <Text style={{ color: colors.white, fontWeight: "600" }}>{toast.message}</Text>
        </Animated.View>
      )}
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);

export const styles = StyleSheet.create({
  btn: { borderRadius: 12, paddingVertical: 12, paddingHorizontal: 16, alignItems: "center", justifyContent: "center", minHeight: 46 },
  primary: { backgroundColor: colors.violet },
  ghost: { backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line },
  danger: { backgroundColor: colors.roseLight, borderWidth: 1, borderColor: "#fecdd3" },
  btnText: { fontSize: 15, fontWeight: "600" },
  label: { fontSize: 13, fontWeight: "600", color: colors.text },
  field: {
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    color: colors.ink,
    backgroundColor: colors.white,
  },
  chip: { borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line },
  chipActive: { backgroundColor: colors.violet, borderColor: colors.violet },
  chipText: { fontSize: 14, fontWeight: "500", color: colors.text },
  card: { backgroundColor: colors.white, borderRadius: 20, borderWidth: 1, borderColor: colors.line, overflow: "hidden" },
  h1: { fontSize: 26, fontWeight: "800", color: colors.ink, letterSpacing: -0.5 },
  toast: {
    position: "absolute",
    bottom: 48,
    alignSelf: "center",
    backgroundColor: colors.ink,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 14,
    maxWidth: "90%",
  },
});
