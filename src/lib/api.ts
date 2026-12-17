import Constants from "expo-constants";

// Porteret fra JoinInWeb/lib/api.ts.
// Forskel: web kaldte "/api/..." og lod Next proxy'e videre til NestJS.
// En telefon har ingen proxy og kan ikke bruge "localhost" (det er telefonen selv),
// så vi kalder NestJS direkte på computerens IP-adresse.
//
// 1. EXPO_PUBLIC_API_URL i .env, fx http://192.168.1.20:3000
// 2. ellers: samme IP som Expo-dev-serveren kører på (hostUri), port 3000
// 3. ellers: localhost (virker i iOS-simulatoren og på web)
function resolveBaseUrl() {
  if (process.env.EXPO_PUBLIC_API_URL) return process.env.EXPO_PUBLIC_API_URL.replace(/\/$/, "");
  const host = Constants.expoConfig?.hostUri?.split(":")[0];
  return `http://${host ?? "localhost"}:3000`;
}

export const API_URL = resolveBaseUrl();

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}

type RequestOptions = {
  method?: "GET" | "POST" | "PATCH" | "DELETE";
  body?: unknown;
  token?: string | null;
};

export async function api<T>(path: string, { method = "GET", body, token }: RequestOptions = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method,
      headers: {
        ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(`Kan ikke få forbindelse til serveren (${API_URL}).`, 0);
  }

  const text = await res.text();
  let data: unknown = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }

  if (!res.ok) {
    throw new ApiError(errorMessage(res.status, data), res.status);
  }
  return data as T;
}

// NestJS sender fejl som { message: string | string[], error, statusCode }
function errorMessage(status: number, data: unknown): string {
  if (data && typeof data === "object" && "message" in data) {
    const msg = (data as { message: unknown }).message;
    if (Array.isArray(msg)) return msg.join(", ");
    if (typeof msg === "string" && msg !== "Internal server error") return msg;
  }
  if (status >= 500) return `Serveren svarer ikke. Kører JoinInNESTJS på ${API_URL}?`;
  if (status === 401) return "Du skal være logget ind.";
  if (status === 403) return "Du har ikke adgang til dette.";
  return `Noget gik galt (${status}).`;
}
