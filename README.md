# JoinIn – React Native (Expo)

Mobilversionen af JoinIn. Porteret fra `JoinInWeb` (Next.js) og bruger den samme backend (`JoinInNESTJS` + Neo4j).

## Kør appen

1. Start backenden i `JoinInNESTJS` (port 3000).
2. Start appen:
   ```bash
   npm install
   npx expo start
   ```
3. Scan QR-koden med **Expo Go** på telefonen. Telefonen skal være på **samme wifi** som computeren.

Appen finder selv computerens IP (samme IP som Expo-serveren) og kalder `http://<ip>:3000`.
Virker det ikke, så sæt adressen selv i en `.env`-fil:

```
EXPO_PUBLIC_API_URL=http://192.168.1.20:3000
```

Testbrugere (fra dummy data i Neo4j): `anna@joinin.test` / `Test1234`, admin: `admin@joinin.test` / `Test1234`.

## Struktur

```
src/
  app/                        ← skærme (Expo Router, én Stack)
    _layout.tsx               ← Stack + Stack.Protected (login / logget ind / admin)
    login.tsx                 ← web: app/login/page.tsx
    index.tsx                 ← web: app/page.tsx (eventlisten)
    events/new.tsx            ← web: <Modal> med EventForm  → modal-skærm
    events/[id]/index.tsx     ← web: app/events/[id]/EventDetail.tsx
    events/[id]/edit.tsx      ← web: <Modal> med EventForm  → modal-skærm
    events/[id]/participants.tsx ← web: components/ParticipantsModal.tsx (admin)
    admin/users.tsx           ← web: app/admin/users/page.tsx (admin)
    verify.tsx                ← web: app/verify (deep link joinin://verify?token=…)
  components/                 ← EventCard, EventForm, ui (knapper, felter, toast)
  lib/                        ← næsten 1:1 fra JoinInWeb/lib
    api.ts                    ← kalder NestJS direkte (ingen Next-proxy)
    auth.tsx                  ← token i SecureStore i stedet for localStorage
    participation.ts, events.ts, types.ts
```
