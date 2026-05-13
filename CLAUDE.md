# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Агентум Про — React Native mobile app for a bankruptcy partnership network. Partners find people with debts, refer them through the app, and earn commissions when clients sign contracts. Built with Expo SDK 54, Expo Router, TypeScript, React 19. All UI is in Russian.

The project was scaffolded with [Rork](https://rork.com) (no-code AI builder), and changes pushed via Rork land back in this repo as direct commits to `main` — expect occasional unattributed commits in git history that didn't go through a local editor.

## Build & Run Commands

```bash
# Install dependencies — npm only (bun.lock was removed; EAS uses package-lock.json)
cd expo && npm install --legacy-peer-deps

# Development
npx expo start --tunnel          # Dev server
npx expo start --web --tunnel    # Web preview

# Android APK build (local)
npx expo prebuild --clean
cd android && ANDROID_HOME="C:/Android/android-sdk" JAVA_HOME="C:/Program Files/Eclipse Adoptium/jdk-17.0.17.10-hotspot" ./gradlew assembleRelease

# Output APK must be renamed to agentum.apk (never leave app-release.apk)
mv android/app/build/outputs/apk/release/app-release.apk android/app/build/outputs/apk/release/agentum.apk

# Install on connected device
adb install -r android/app/build/outputs/apk/release/agentum.apk

# If adb install fails (USER_RESTRICTED), push to phone storage instead
adb push android/app/build/outputs/apk/release/agentum.apk /sdcard/Download/agentum.apk

# iOS build — cloud via EAS (Apple signing handled automatically)
~/.npm-global/bin/eas build --platform ios --profile production --non-interactive

# After build finishes, EAS prints an .ipa URL; download and upload via Transporter.app to App Store Connect.
```

**Important:** `npx expo prebuild --clean` regenerates `android/` directory. The release signing config in `build.gradle` will be overwritten. After prebuild, re-add the release signingConfig block and ensure the keystore file exists in `android/app/`.

**`.npmrc`** at `expo/.npmrc` contains `legacy-peer-deps=true` — required so EAS's `npm ci` doesn't fail on the `react@19.1.0` vs `@ai-sdk/react` peer mismatch.

**`zod@^4`** is a runtime dependency even though nothing in our code imports it directly — `@rork-ai/toolkit-sdk` imports `zod/v4` and that subpath only exists in zod v4. Removing it will break Metro bundling.

## Release Signing

### Android

- **Keystore:** `expo/android/app/agentum-release.keystore`
- **Store/Key Password:** `AgentumPro2026`
- **Key Alias:** `agentum`
- **Package:** `club.agentum.pro`
- **Certificate DN:** `CN=Agentum Pro, OU=Mobile, O=Federal Expert Service, L=Samara, ST=Samara, C=RU`

### iOS (EAS-managed)

- **Apple Team:** `PMZFJZNWKG` (Dmitrii Sizov, Individual)
- **Bundle ID:** `club.agentum.pro`
- **App Store Connect App ID:** `6768420456`
- **Apple ID for EAS submit:** `sizovda93@gmail.com`
- **Distribution cert + App Store provisioning profile** are stored on Expo servers and managed by EAS (`eas credentials` to inspect).
- **EAS project:** `@psy_ololo/wvklzeqin9k4qzj3xltrl` (`extra.eas.projectId` in `app.json`).
- **buildNumber** auto-increments via `eas.json` (`autoIncrement: "buildNumber"` for ios production).

Don't try to Archive in Xcode — automatic signing requires a registered device for the Development profile, and we have no devices registered. Always build through EAS.

## Architecture

```
expo/
├── app/                    # Expo Router file-based routing
│   ├── _layout.tsx         # Root: QueryClientProvider + AuthProvider + auth guard
│   ├── login.tsx           # Email/password auth
│   ├── register.tsx        # Registration with legal doc modals
│   ├── forgot-password.tsx # One-step temp password recovery
│   └── (tabs)/             # Authenticated area (5 bottom tabs)
│       ├── _layout.tsx     # Tab bar: Home, Leads, Finance, Service, Profile
│       ├── (home)/         # Dashboard with tickers, stats, onboarding, quick actions
│       ├── leads/          # Lead CRUD (create = "Передать доверителя")
│       ├── finance/        # Payout history
│       ├── service/        # Sub-screens: messages, ai-chat, learning, materials, etc.
│       └── profile/        # Profile view/edit, change password, telegram
├── services/api.ts         # All API calls — single file, organized by feature
├── contexts/AuthContext.tsx # JWT auth state, login/register/logout mutations
├── hooks/useTheme.ts       # Dark/light theme hook
├── hooks/usePushNotifications.ts # Expo push token registration
├── types/index.ts          # All TypeScript interfaces
├── constants/colors.ts     # Theme color palettes
└── components/             # Shared components (MarqueeTicker)
```

## API Layer

**Base URL:** `https://agentum.club/api` — proxied via nginx to `/var/www/pravotech` (port 3000) on server `5.42.110.182`.

**Auth:** JWT token stored in AsyncStorage (`agentum_jwt_token`). Sent as `Authorization: Bearer {token}` only — do not re-add a manual `Cookie` header on native. iOS NSURLSession either strips the manual header or sends a stale cookie alongside it, and the server prioritizes cookie over Bearer, so a leftover invalid cookie produces a 401 even when the Bearer is valid. `credentials` is `"include"` on web and `"omit"` on native for the same reason.

**Login response** must include `token` in the JSON body (the server returns both `Set-Cookie` and `{user, token}` in the body). The `normalizeAuthSession` helper also tolerates `accessToken`, `access_token`, `jwt`, `authToken`, `id_token`, `idToken`, plus a fallback to the cookie if body has no token.

**Server-side auth middleware** reads token from `req.cookies?.token` OR `Authorization: Bearer` — both work. If you change auth code, keep both paths and make sure an invalid cookie does not short-circuit a valid Bearer (Bearer should take priority).

**Pattern:** All endpoints in `services/api.ts` use `request<T>()` wrapper which handles auth headers, error parsing, and token refresh from cookies. Raw responses via `requestRaw()` for streaming.

**401 handling:** `request<T>()` clears the stored token and invokes the `unauthorizedHandler` registered in `app/_layout.tsx`, which triggers `AuthContext.logout` and bounces the user to `/login`. Any unauthenticated endpoint will therefore log the user out — don't add background polling to optional endpoints without guarding against 401.

**Key API groups:** authApi, profileApi, leadsApi, conversationsApi, chatApi, announcementsApi (with comments/reactions), notificationsApi, learningApi, marketingApi, referralApi, vacanciesApi, pushApi, telegramApi.

## Server Access

- **Host:** `5.42.110.182` (SSH as root)
- **Platform project:** `/var/www/pravotech` (Next.js on port 3000, pm2 process `pravotech`)
- **Landing project:** `/var/www/agentumpro` (port 3004)
- **DB:** PostgreSQL `agentum` on localhost:5432 (user: `agentum`)
- **Nginx:** `agentum.club/api/*` → port 3000, everything else → port 3004

## Key Conventions

- **APK naming:** Always `agentum.apk`, never `app-release.apk`. Use `mv` not `cp`.
- **Currency:** Always ₽ (Russian Ruble). `Intl.NumberFormat` with `currency: "RUB"`.
- **Language:** All UI strings in Russian. Error messages from API are Russian.
- **Theme:** Dark theme default. Colors via `useTheme()` hook.
- **Data fetching:** React Query (`useQuery`/`useMutation`) with `queryClient.invalidateQueries()` for cache updates.
- **Lead terminology:** "Передать доверителя" (not "Создать лида") in user-facing text.
- **Splash screen:** Light blue `#93c5fd` with iOS-style rounded icon.
- **Service tab:** Uses `unmountOnBlur: true` to reset stack on tab switch.
- **Notifications:** Badge counts only `source === "notification"` (not announcements).

## LLM API (AI Chat)

- **URL:** `https://aspbllm.online/v1/chat/completions`
- **Key:** `243197b2d3ee3e3bac356c8958e95a9510851120c4575da5e1b20ec8693a7c85`
- **Models (fallback):** `gpt-5.4`, `claude-sonnet-4.6`, `gemini-3.1-pro-preview`, `claude-sonnet-4-5-20250929`
- **Mobile uses sync endpoint:** `POST /api/chat/sync` (no streaming on Android RN)

## App Store Screenshots

iPhone Air native resolution is `1260×2736`, which App Store Connect rejects. Resize to `1284×2778` (6.5" slot) before upload:

```bash
sips -z 2778 1284 ~/Downloads/IMG_XXXX.PNG --out ~/Downloads/AppStoreScreenshots/IMG_XXXX_1284x2778.png
```

Apple accepts ≥3 screenshots per device size. Upload to the **App Store** (Distribution) tab → version 1.0.x → "Screenshots for iPhone" → 6.5" display section.

## Privacy Policy

`PRIVACY_POLICY.md` is the source-of-truth text, `privacy.html` is the rendered version served at `https://agentum.club/privacy` (referenced from App Store Connect). Keep both in sync when updating policy text — App Review checks the URL.