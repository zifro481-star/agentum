# iOS Build на Mac — пошагово

## Константы проекта (на всякий случай)

| Что | Значение |
|---|---|
| Bundle ID | `club.agentum.pro` |
| Apple Team ID | `PMZFJZNWKG` |
| App Store Connect App ID | `6768420456` |
| Apple ID (developer email) | `sizovda93@gmail.com` |
| EAS project ID | `fd778610-e388-4c2d-ab6c-be4adddcf9e0` |
| EAS owner | `psy_lololo` |


## 0. Подготовка Apple Developer Portal (в браузере)

### 0.1 Зарегистрировать Bundle ID

[developer.apple.com](https://developer.apple.com) → Certificates, Identifiers & Profiles → **Identifiers**

- "+" → **App IDs** → App → Continue
- Description: `Agentum Pro`
- Bundle ID: **Explicit** → `club.agentum.pro`
- Capabilities: включи **Push Notifications** (опционально для MVP, можно потом)
- Continue → Register

### 0.2 Запомнить Team ID

[developer.apple.com](https://developer.apple.com) → **Membership** → **Team ID** (10 символов, типа `A1B2C3D4E5`)

### 0.3 Создать App в App Store Connect

[appstoreconnect.apple.com](https://appstoreconnect.apple.com) → **My Apps** → "+"

- Platforms: **iOS**
- Name: `Агентум Про`
- Primary Language: **Russian**
- Bundle ID: выбери `club.agentum.pro`
- SKU: `agentum-pro` (любая уникальная строка)
- User Access: Full Access
- Create

После создания запомни **Apple ID** приложения (numeric, типа `1234567890` — он в URL).

## 1. На Mac: установить зависимости (один раз)

```bash
# Node.js (если нет)
brew install node

# Установить Xcode из App Store (~15GB) — если ещё нет
# После установки запустить хотя бы раз чтобы согласиться с лицензией

# Установить command-line tools
xcode-select --install

# Установить CocoaPods (нужен для нативных pods Expo)
sudo gem install cocoapods
```

## 2. На Mac: склонировать проект

```bash
cd ~/projects   # или куда удобно
git clone https://github.com/sizovda93/agentum-pro-mobile.git
cd agentum-pro-mobile/expo

# Установить JS-зависимости
npm install --legacy-peer-deps
```

## 3. Сгенерировать iOS-проект

```bash
# Из expo/
npx expo prebuild --clean --platform ios

# Установить нативные iOS-зависимости
cd ios
pod install
cd ..
```

После этого появится `ios/АгентумПро.xcworkspace`.

## 4. Открыть в Xcode и настроить подпись

```bash
open ios/АгентумПро.xcworkspace
```

В Xcode:

1. Выбери проект **АгентумПро** в левой панели (синяя иконка наверху)
2. Target **АгентумПро** → вкладка **Signing & Capabilities**
3. **Automatically manage signing** — поставить галочку
4. **Team** — выбрать свой Apple Developer Team (тот что зарегистрировал)
5. **Bundle Identifier** — должно быть `club.agentum.pro` (если нет — поправь)

Xcode сам создаст Development Certificate и Provisioning Profile.

## 5. Archive (сборка для стора)

В Xcode:

1. Сверху, рядом с кнопкой Run, выбрать destination **Any iOS Device (arm64)** (НЕ симулятор!)
2. Меню **Product** → **Archive**
3. Подождать ~5-10 минут — соберётся
4. Откроется окно **Organizer** со списком архивов

## 6. Upload в App Store Connect

В Xcode Organizer:

1. Выбрать свежий архив
2. Кнопка **Distribute App** (справа)
3. **App Store Connect** → Next
4. **Upload** → Next
5. Опции по умолчанию → Next, Next, Next
6. **Upload** — ждать ~10-20 минут
7. После загрузки билд появится в App Store Connect → My Apps → Агентум Про → TestFlight (через 5-30 мин обработки)

## 7. В App Store Connect: подготовить релиз

[appstoreconnect.apple.com](https://appstoreconnect.apple.com) → My Apps → Агентум Про:

### 7.1 General

- **App Information**:
  - Privacy Policy URL: **обязательно** (типа `https://agentum.club/privacy`)
  - Category: Primary — Business, Secondary — Finance (опционально)
  - Content Rights: declare если использует third-party content
- **Pricing and Availability**: Free

### 7.2 iOS App (1.0.7)

- **Promotional Text** (170 символов): что нового
- **Description** (4000): описание приложения на русском
- **Keywords** (100): `банкротство, партнёр, агент, юрист, лиды`
- **Support URL**: `https://agentum.club/support` (или твоя)
- **Marketing URL** (опционально): `https://agentum.club`
- **Screenshots** — обязательны:
  - 6.7" iPhone (iPhone 15/16 Pro Max): минимум 3, макс 10 (1290×2796)
  - 6.5" iPhone (по желанию): 1242×2688
- **App Icon**: 1024×1024 PNG без альфа-канала
- **Build**: выбрать загруженный
- **App Review Information**:
  - Sign-in required: ✅ Yes
  - User Name: `morozov@example.com` (или тестовый агентский)
  - Password: `Test1234!`
  - Notes: "Это B2B приложение для партнёров юридической компании. После входа партнёры передают клиентов, менеджеры обрабатывают лиды. Тестовый аккаунт — менеджер."
- **Version Release**: Manual Release или Auto

### 7.3 Submit for Review

Кнопка **Add for Review** → **Submit to App Review**.

Apple review занимает обычно 24-72 часа. Иногда сутки. Иногда неделю.

## Возможные блокеры от Apple Review

- **Privacy Policy** — обязательно URL. Сделай простую страничку на agentum.club/privacy.
- **Sign in with Apple** — если есть Google/Facebook OAuth, нужен SwA. У нас только email/password — не нужен.
- **In-App Purchases** — у нас нет, ок.
- **B2B приложение** — иногда отклоняют с предложением использовать "Custom Apps" через Apple Business Manager. Если откажут — есть аппеляция, обычно проходит со второй попытки с объяснением что это open-доступ для партнёров любой компании, а не одной.
- **App Tracking Transparency** — у нас нет трекинга — ок.

## Версионирование

При следующем релизе:

1. В `app.json` бампнуть `version` (например, `1.0.7` → `1.1.0`) и `buildNumber` (например, `"1"` → `"2"`).
2. Repeat steps 3-7.

Apple требует чтобы **buildNumber монотонно рос** в рамках одной `version`. Если version меняется — buildNumber может начаться с 1 снова.
