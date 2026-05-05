# Mobile (Android / iOS) — Capacitor bilan

Ilova `Capacitor` orqali native mobil ilovaga o'raladi. Dizayn va kod bazasi
o'zgarmaydi — shu web ilovaning o'zi APK/IPA bo'lib chiqadi.

## 1. Bog'liqliklarni o'rnatish

```bash
npm install
```

Bu `@capacitor/core`, `@capacitor/cli`, `@capacitor/android`, `@capacitor/ios`
va yordamchi pluginlarni (haptics, splash-screen, status-bar) o'rnatadi.

## 2. Platformalarni qo'shish

Birinchi marta:

```bash
npm run build
npx cap init            # bir marta (appId/appName allaqachon capacitor.config.ts da)
npm run cap:add:android
npm run cap:add:ios     # faqat macOS da
```

## 3. Dev iteratsiya

```bash
# Web kodni sync qilish
npm run cap:sync

# Android studio da ochish
npm run cap:open:android

# Qurilmada ishga tushirish
npm run cap:run:android
npm run cap:run:ios
```

## 4. Talablar

- **Android**: Android Studio (Hedgehog+), JDK 17, Gradle
- **iOS**: Xcode 15+, CocoaPods, Apple Developer Account (relizga)
- **Node.js** 20+

## 5. Live reload (ixtiyoriy)

Telefoningizni kompyuterga bir xil Wi-Fi orqali ulang, LAN IP ni aniqlang
(masalan `192.168.1.100`), so'ng `capacitor.config.ts` dagi `server.url` ni
oching:

```ts
server: {
  url: 'http://192.168.1.100:5173',
  cleartext: true,
},
```

So'ng:

```bash
npm run dev          # terminal 1
npm run cap:sync
npm run cap:run:android   # terminal 2
```

## 6. Ikonka va splash

Ilova ikonkasi avtomatik tarzda `public/assets/smart-bot-happy.png` dan
generatsiya qilinadi:

```bash
node scripts/generate-icons.mjs
```

Bu skript barcha `mipmap-*` papkalarni yangilab, `ic_launcher.png`,
`ic_launcher_round.png` va `ic_launcher_foreground.png` (adaptive icon)
fayllarini yozadi. Shu bilan birga `resources/icon.png` (1024×1024) ham
yaratiladi — iOS uchun keyin `@capacitor/assets generate` da ishlatilishi
mumkin.

Splash uchun (ixtiyoriy): `resources/splash.png` (2732×2732) qo'ying, so'ng:

```bash
npx @capacitor/assets generate
```

## 7. Release qurish

### Android
```bash
npm run build
npx cap sync android
npx cap open android
# Android Studio: Build → Generate Signed Bundle / APK
```

### iOS — Mac'da bajarilishi kerak

**Talablar:** macOS 14+, Xcode 15+, CocoaPods, Apple Developer Account.

```bash
# Repo'ni Mac'ga clone qiling, keyin:
brew install cocoapods            # bir marta
npm install
npm run build
npx cap sync ios
cd ios/App && pod install && cd ../..
npx cap open ios                  # Xcode'da ochadi
```

Xcode ichida:
1. **App target → Signing & Capabilities**: Team'ni tanlang (Apple ID kerak)
2. **Bundle Identifier**: `uz.ezozaga.app` (yoki o'zgartiring)
3. **Product → Archive** (top menu) — release archive yaratiladi
4. **Distribute App → App Store Connect** (yoki Ad Hoc / Development)

**TestFlight/Beta**: Apple Developer Program kerak ($99/yil). Fizikaviy
qurilmada test qilish uchun: `Window → Devices and Simulators → +` orqali
qurilmani qo'shing, keyin Xcode'da `Run` (▶︎).

**App icon va Info.plist allaqachon sozlangan:**
- `Neo-Mantiq` displey nomi → [ios/App/App/Info.plist](ios/App/App/Info.plist)
- Robot ikonkasi 1024×1024 → [ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png](ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png)

**iOS specific xususiyatlar:**
- Audio kontekst HapticButton bosilganda ochiladi (WKWebView talab qiladi)
- Silent switch yoqilganda HTML5 `<audio>` ovoz chiqarmaydi (ota-ona uchun
  qulay default xatti-harakat — agar override kerak bo'lsa
  `@capacitor-community/native-audio` plugin qo'shiladi)

## 8. Native xususiyatlar

- Tugma bosilganda **haptic feedback** avtomatik ishlaydi
  ([HapticButton](src/components/HapticButton.tsx) da)
- Status bar rangi `capacitor.config.ts` da `#0F172A`
- Splash screen 1.5 soniya ko'rsatiladi

## 9. Bot ovozi (Uzbek TTS)

Bot ovozlari `public/assets/audio/*.mp3` fayllari sifatida bundled. Brauzerda
va native ilovada bir xil ishlaydi.

**Yangi ovoz qo'shish yoki barcha ovozlarni qayta yaratish:**

```bash
node scripts/generate-audio.mjs
```

Bu skript Microsoft Edge TTS dan foydalanadi (`uz-UZ-MadinaNeural`, prosody
pitch +25% — bola-robot tovushi). Yangi xabar qo'shish uchun
[scripts/generate-audio.mjs](scripts/generate-audio.mjs) dagi `PHRASES`
obyektiga kalit-matn juftligini qo'shing.

**iOS audio unlock:** WKWebView birinchi `audio.play()` ni faqat user gesture
ichida qabul qiladi. [HapticButton](src/components/HapticButton.tsx) har
bosilganda `unlockAudio()` ishlatadi — bu butun sessiya uchun audio kontekstni
ochib qo'yadi. Shuning uchun `setBotMessage` ni keyinchalik `setTimeout`
ichidan chaqirgan bo'lsa ham ovoz to'g'ri eshitiladi.

## 10. Background musiqa va SFX

- **BG musiqa**: `public/assets/audio/bg-{menu,garden,engineer,ecologist}.mp3`
  ([Mixkit Free License](https://mixkit.co/license/#musicFree), commercial OK,
  attribution shart emas). [src/lib/music.ts](src/lib/music.ts) crossfade
  bilan trekni almashtiradi, bot gapirganda 30%'gacha duck qiladi.
- **SFX (correct / wrong / success)**: Web Audio API'da runtime'da
  sintezatsiya — qo'shimcha fayl yo'q
  ([src/lib/sfx.ts](src/lib/sfx.ts)).
- **Sozlamalar**: Settings sahifasidagi "Musiqa" va "Ovoz efektlari" togglari
  `localStorage`'ga saqlanadi va qayta yuklashda tiklanadi.
- **Volume**: musiqa default 20%, gap paytida 6%'gacha pasayadi.
