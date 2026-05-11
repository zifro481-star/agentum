# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Агентум Про — React Native mobile app for a bankruptcy partnership network. Partners find people with debts, refer them through the app, and earn commissions when clients sign contracts. Built with Expo SDK 54, Expo Router, TypeScript, React 19. All UI is in Russian.

## Build & Run Commands

```bash
# Install dependencies (project uses bun.lock but bun may not be installed)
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
```

**Important:** `npx expo prebuild --clean` regenerates `android/` directory. The release signing config in `build.gradle` will be overwritten. After prebuild, re-add the release signingConfig block and ensure the keystore file exists in `android/app/`.

## Release Signing

- **Keystore:** `expo/android/app/agentum-release.keystore`
- **Store/Key Password:** `AgentumPro2026`
- **Key Alias:** `agentum`
- **Package:** `club.agentum.pro`
- **Certificate DN:** `CN=Agentum Pro, OU=Mobile, O=Federal Expert Service, L=Samara, ST=Samara, C=RU`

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

**Auth:** JWT token stored in AsyncStorage (`agentum_jwt_token`). Sent as `Authorization: Bearer {token}` + `Cookie: token={token}` on native.

**Pattern:** All endpoints in `services/api.ts` use `request<T>()` wrapper which handles auth headers, error parsing, and token refresh from cookies. Raw responses via `requestRaw()` for streaming.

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