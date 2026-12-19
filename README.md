# Localite

Production-ready web and mobile clients connected to a shared Spring Boot API, with 1:1 feature, design, and API parity across both platforms.

## Stack & versions

| Directory | Purpose | Stack | Entry point |
| --- | --- | --- | --- |
| `localite-web` | Web application (39 pages, zero stubs) | React `19.3.1`, Vite `8.4.4`, React Router `7.18.8`, Tailwind CSS `4.3.5`, Firebase `13.5.1`, Recharts `3.11.3`, `qrcode.react` `4.2.0` | `src/main.jsx` |
| `localite-mobile` | Mobile application (38 screens, zero stubs) | Expo SDK `58.0.7`, React `19.3.0`, React Native `0.88.2`, React Navigation `7.x`, Firebase `13.5.1`, `react-native-maps` `1.29.11`, `react-native-reanimated` `4.7.1`, `react-native-worklets` `0.13.3` | `index.js` / `App.js` |
| `localite-backend` | REST + STOMP WebSocket API | Java `25` LTS, Spring Boot `4.2.1`, Spring Data JPA / Hibernate, PostgreSQL, Spring Security, Spring Actuator, Firebase Admin `9.12.0`, `spring-dotenv-bom` `5.1.0` (`springboot4-dotenv`) | `LocaliteBackendApplication.java` |

> **Note:** This repository does **not** use TypeScript (web and mobile are JavaScript/JSX; backend is Java) or Prisma (persistence uses Spring Data JPA / Hibernate with PostgreSQL).

## Requirements

- **Node.js** 24+ (verified on v26.13.0) and **npm**
- **Java 25 LTS** (Maven wrapper `./mvnw` / `.\mvnw.cmd` is included)
- **PostgreSQL** database (e.g., Neon)
- **Firebase** project with Email/Password and Google sign-in enabled

## Feature parity overview

Both `localite-web` and `localite-mobile` share the same editorial monochrome/emerald visual design (`#F2F4F3`, `#FFFFFF`, `#19251F`, `#176B4B`) and connect to the exact same backend endpoints via `src/services/api.js` (62 shared functions, plus mobile-only `registerDevice` / `unregisterDevice` for native Android push notifications):

- **Authentication & Verification**: Email/password sign-in, Google Sign-In, signup with linked Terms & Privacy, Firebase email verification & resend, password reset, re-authenticated permanent account deletion.
- **Discovery & Events**: Personalized home feed, Explore with debounced search, category chips, date/price filters, 10 km geolocation filtering, pagination, 4-step create/edit wizard with cover upload and recurrence (up to 24 occurrences), RSVP/waitlist/cancel/delete, share & directions.
- **Entry Passes, Media & Live Location**: Scannable QR passes, QR check-in scanner, authenticated shared event memories viewer/upload, live event location sharing over STOMP WebSocket.
- **Messaging & Notifications**: Direct messages, event group chats, pagination, real-time STOMP updates, image/voice-note/location attachments, connection request inbox, live notification badge and deep-linked inbox.
- **Network & Competition**: Member directory, suggested partners, public profiles, follow/unfollow, connect, block/unblock, reviews & ratings, sports leaderboard, team formation, match result submission, match history.
- **Dashboards & Safety**: Organizer dashboard with live attendance metrics and real per-event ratings (with Recharts monthly chart on web), role-gated Admin moderation dashboard, Safety center (up to 5 trusted contacts, safety alerts, report history), Privacy & Notification preferences, Legal pages (Terms of Service & Privacy Policy).

## Environment setup

For a new checkout, copy each app's `.env.example` to `.env` and fill in your values. Keep credentials out of Git.

- **Backend** (`localite-backend`):
  - `SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME`, `SPRING_DATASOURCE_PASSWORD`
  - Firebase Admin credentials via `FIREBASE_*` environment variables or `localite-backend/firebase-service-account.json` (private keys may use literal `\n` line breaks)
  - Optional: `PORT` (defaults to `8080`), `MEDIA_DIRECTORY` (defaults to `.localite-media`)
- **Web** (`localite-web`):
  - `VITE_API_URL` (defaults to `http://localhost:8080/api`; WebSocket URL is derived automatically)
  - Public `VITE_FIREBASE_*` settings for the same Firebase project
- **Mobile** (`localite-mobile`):
  - `EXPO_PUBLIC_API_URL` for deployed HTTPS APIs, or `EXPO_PUBLIC_API_IP` for local Wi-Fi testing on a physical device (`localhost` maps to `10.0.2.2` on Android emulator)
  - `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID`, `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID`, and a valid `EXPO_PUBLIC_GOOGLE_MAPS_API_KEY` (placeholder keys are automatically stripped by `app.config.js`)
  - Place `google-services.json` matching `com.localite` for Android Firebase builds

## Running locally

Start each service in its own terminal:

```powershell
cd localite-backend
.\mvnw.cmd spring-boot:run
```

```powershell
cd localite-web
npm ci
npm run dev
```

```powershell
cd localite-mobile
npm ci
npm start
```

- API: `http://localhost:8080/api` (health check: `http://localhost:8080/actuator/health`)
- Web dev server: `http://localhost:5173`
- On macOS/Linux, use `./mvnw` for the backend.

## Architecture map

- **Web routes & shell**: `localite-web/src/AppRoutes.jsx`, `src/App.jsx`, `src/components/Layout.jsx`, `src/components/UI.jsx`. Protected media uses `src/components/AuthMedia.jsx` and `src/services/media.js` so `Bearer` tokens are sent for `/api/media/*`.
- **Mobile navigation & UI**: `localite-mobile/src/navigation/AppNavigator.js`, `src/navigation/MainTabs.js`, `src/theme.js`, `src/components/ui/`.
- **API layer**: Each client has its own `src/api/apiClient.js` (attaches fresh Firebase ID tokens, preserves server error messages, sets `error.status`) and `src/services/api.js` (exact shared endpoint contract).
- **Auth & realtime**: `src/context/AuthContext.*`, `src/context/WebSocketContext.*` (auth-gated STOMP with Bearer token and 50-minute refresh), and `src/context/NotificationContext.*`.
- **Backend**: `controller/`, `service/`, `repository/`, `model/`, `dto/`, `security/`, `config/`.

## Verification & production builds

```powershell
# Backend
cd localite-backend
.\mvnw.cmd clean package -DskipTests

# Web
cd localite-web
npm run lint
npm run build

# Mobile (Expo SDK 58.0.7)
cd localite-mobile
npx expo-doctor
npx expo export --platform android --platform ios --output-dir dist
```

## Docker deployment (backend)

`localite-backend/Dockerfile` builds and runs on Eclipse Temurin Java 25 as a non-root user, binds dynamically to `$PORT`, and defines a `/actuator/health` `HEALTHCHECK`.

```powershell
docker build -t localite-backend ./localite-backend
docker run -p 8080:8080 --env-file ./localite-backend/.env localite-backend
```

> **Note:** For horizontal scaling or durable media storage across container restarts, mount persistent storage to `MEDIA_DIRECTORY` (or move media to object storage such as S3/R2) and replace the in-memory STOMP broker / live-location map with an external broker/store.

## Known external-integration limits

These features intentionally surface honest status messages instead of mocking behavior:

- **Paid ticketing & payouts**: No payment provider is integrated (`POST /api/monetization/*` and paid RSVPs return `503`).
- **Identity / document verification**: No KYC provider is integrated (`POST /api/users/verify-identity` returns `503`). Firebase handles email verification and phone-claim verification.
- **Email digests**: User preference is stored (`daily` / `weekly` / `never`), but no SMTP/email delivery service is configured.
- **Push notifications**: Currently implemented for Android (`expo-notifications` / FCM) only; iOS and Web Push require additional APNs/VAPID setup.
- **Emergency services**: Safety alerts record events and notify selected trusted contacts inside Localite; they do not contact emergency services.
- **Automated tests**: No unit/integration test suite is included in this repository yet. Camera, location, maps, notifications, and native Google Sign-In require device/emulator verification.
