# iPhone uchun build qilish — Mac'siz yo'l

Mac'siz iPhone ilova yaratish bo'yicha to'liq qadamma-qadam yo'riqnoma.
Ikki yo'l mavjud: **Codemagic** (osonroq) yoki **GitHub Actions** (GitHub'da
qoladi). Quyida ikkalasi ham bor.

## Qaysi birini tanlash kerak

|  | Codemagic | GitHub Actions |
|---|---|---|
| Bepul vaqt (private repo) | 500 daq/oy (~30 build) | 200 daq/oy (~13 build) |
| Code signing setup | UI'da fayl yuklash | Manual base64 secrets |
| 3-rd party hisob | Ha | Yo'q |
| Sozlash murakkabligi | Past | O'rtacha |
| Capacitor support | Native | Manual |

**Birinchi marta iOS bilan ishlaysizmi?** → Codemagic'ni tanlang
**GitHub'da qolishni xohlaysizmi?** → GitHub Actions ([config tayyor](.github/workflows/ios-build.yml))

## Birinchi navbatda kerak bo'lgan narsalar

| | Narx | Majburiymi |
|---|---|---|
| **Apple Developer Account** | $99/yil | ✅ Ha — App Store yoki o'z iPhone'ingizga ham |
| **Codemagic akkaunt** | Bepul (500 min/oy) | ✅ Ha |
| **GitHub repo** (private OK) | Bepul | ✅ Ha (allaqachon bor) |
| **iPhone** | — | Test qilish uchun |

## Qadam 1 — Apple Developer Account ochish

1. https://developer.apple.com/programs/enroll/ ga kiring
2. Apple ID bilan login (yoki yangisini oching)
3. Individual / Organization tanlang (Individual osonroq)
4. **$99 to'lov qiling** (faqat karta — Visa/Mastercard, ba'zan PayPal)
5. Tasdiq 24-48 soatda keladi

> Eslatma: O'zbekiston'dan to'g'ridan-to'g'ri to'lash imkonsiz bo'lishi
> mumkin. Wise/Payeer kabi xizmat orqali, yoki xorijdagi do'stdan iltimos
> qilib ochtirish kerak bo'ladi.

## Qadam 2 — App Store Connect'da ilova yaratish

1. https://appstoreconnect.apple.com → My Apps → "+" → New App
2. **Bundle ID**: `uz.ezozaga.app` (yangi qo'shish kerak — Identifiers
   bo'limida)
3. **Name**: "Neo-Mantiq"
4. **Primary Language**: O'zbek (Latin) yoki English
5. **SKU**: `neo-mantiq-001` (xohlagan unique kod)

## Qadam 3 — Codemagic'ga ulanish

1. https://codemagic.io ga GitHub orqali login qiling
2. **Add application** → GitHub repo "Urozboev/Ezozaga" ni tanlang
3. Codemagic avtomatik [`codemagic.yaml`](codemagic.yaml) ni topadi

## Qadam 4 — Apple credentials qo'shish

Codemagic'ning xavfsiz tarzda imzolash uchun App Store Connect API key kerak:

### A) API key yaratish (Apple tomonida)

1. https://appstoreconnect.apple.com/access/api
2. **Keys** tab → "+" → tanlang:
   - **Name**: "Codemagic"
   - **Access**: App Manager
3. Yaratilgach, **3 narsa** oling:
   - **Issuer ID** (UUID format)
   - **Key ID** (10-character)
   - **Private Key** (.p8 fayl — faqat 1 marta yuklab olinadi!)

### B) Codemagic'ga qo'shish

1. Codemagic → loyihangiz → **Settings**
2. **Integrations** → **App Store Connect API** → "Connect"
3. 3 ta qiymatni kiriting (yuqorida olganlaringiz)
4. Test → Yashil ✓ chiqsa tugadi

## Qadam 5 — Build qilish

### Variant A: Tag orqali (avtomatik)

```bash
cd D:\Projects\Ezozaga
git tag v1.0.0
git push origin v1.0.0
```

Codemagic darhol `ios-release` workflow'ni ishga tushiradi.

### Variant B: Qo'lda Codemagic UI'dan

1. Codemagic → loyihangiz → **Start new build**
2. **Branch**: master
3. **Workflow**: `ios-release`
4. **Start build**

## Qadam 6 — IPA olish va o'rnatish

Build muvaffaqiyatli bo'lgach (~12-15 daqiqa):

### TestFlight orqali (oson)
- Codemagic avtomatik TestFlight'ga yuboradi
- Ekraningizdagi iPhone'ga **TestFlight** ilovasini App Store'dan o'rnating
- Apple'dan email keladi → invitation accept qiling
- TestFlight'da "Neo-Mantiq" → Install

### To'g'ridan-to'g'ri IPA orqali
- Codemagic build sahifasidan `.ipa` faylni yuklab oling
- Mac kerak emas — Apple Configurator 2 (Mac) yoki Diawi (https://www.diawi.com)
  orqali iPhone'ga o'rnatish mumkin

### App Store'ga publish (umumiy foydalanish uchun)
1. App Store Connect → ilovangiz → **TestFlight** tab
2. Build paydo bo'ladi (5-10 daqiqada)
3. **App Store** tab → Submit for Review
4. App icon, screenshots, description — to'ldiring
5. **Submit** → Apple ko'rib chiqadi (2-5 kun) → tasdiqlanadi → Live

---

---

## Muqobil — GitHub Actions orqali (Codemagic'siz)

GitHub'dan chiqmasdan, repo'ngiz ichidagi
[`.github/workflows/ios-build.yml`](.github/workflows/ios-build.yml) ishlatadi.

### GitHub Actions setup

1. Apple Developer Account oling (yuqoridagi 1-qadam) — bu ham shart
2. GitHub repo → **Settings → Secrets and variables → Actions → New repository secret**
3. Quyidagi 7 ta secret qo'shing:

| Secret nomi | Qiymati qayerdan olinadi |
|---|---|
| `APPLE_DIST_CERT_P12_BASE64` | `.p12` cert'ni base64 ga o'tkazib (komanda quyida) |
| `APPLE_DIST_CERT_PASSWORD` | `.p12` ni eksport qilganda kiritilgan parol |
| `APPLE_PROVISIONING_PROFILE_BASE64` | `.mobileprovision` ni base64'ga |
| `APPLE_APP_STORE_CONNECT_API_KEY_P8_BASE64` | `AuthKey_XXX.p8` ni base64'ga |
| `APPLE_API_KEY_ID` | App Store Connect → API Keys → 10-character ID |
| `APPLE_API_ISSUER_ID` | xuddi shu yerda — Issuer ID (UUID) |
| `APPLE_TEAM_ID` | Apple Developer membership → 10-char Team ID |

### Base64 o'tkazish (Windows PowerShell'da)

```powershell
[Convert]::ToBase64String([IO.File]::ReadAllBytes("C:\path\to\cert.p12")) | clip
```

So'ng GitHub Secret'ga paste qiling.

### Qiyin nuqta — `.p12` certificate qayerdan

Bu Mac'da Keychain Access'da yaratiladi. **Mac'siz alternativ yo'l:**

1. Apple Developer portal → **Certificates** → "+" → **App Store and Ad Hoc**
2. **CSR (Certificate Signing Request) kerak** — bu Mac'da yaratiladi
3. Mac'siz CSR yaratish: https://csr.passwerk.com (online tool, xavfsiz emas
   — **xavfsiz alternativ — bir do'stingizdan iltimos**)
4. CSR'ni Apple portal'ga upload → certificate generatsiya bo'ladi
5. Yuklab oling → mac'da Keychain'ga import qilib `.p12` eksport qiling

> Eslatma: Mac'siz `.p12` cert eksport qilish texnik jihatdan murakkab — bu
> bosqichda **bir martalik Mac kerak bo'ladi**. MacInCloud (1 soat $1) yoki
> bir tanishingizning Mac'idan foydalansangiz bo'ladi. Bir marta qilingach,
> har gal qayta build uchun Mac kerak emas — secrets GitHub'da qoladi.

### Build ishga tushirish

**Tag orqali (avtomatik):**
```bash
git tag v1.0.0
git push origin v1.0.0
```

**Qo'lda:** Repo → **Actions** tab → "iOS Build" → "Run workflow" → branch + build_type tanlang → Run.

Build muvaffaqiyatli bo'lgach, Actions sahifasida `Neo-Mantiq-iOS-IPA`
artifact'ini yuklab oling. Tag bo'lgan bo'lsa avtomatik TestFlight'ga
yuboriladi.

---

## Muqobil yo'llar (Apple Dev Account ololmasangiz)

### 1. Bir kunlik Mac kira qilish — MacInCloud
- https://macincloud.com — soatiga $1
- 2-3 soat ish kifoya — IPA olish + bir martalik build
- Hali ham Apple Dev Account kerak ($99 alohida)

### 2. Bepul Apple ID + Mac do'stdan
- Mac topadigan do'stingiz bo'lsa, **bepul Apple ID** bilan ham ishlaydi
- Lekin: faqat Mac'ga ulangan iPhone'da ishlaydi, har **7 kun** qayta build kerak
- App Store'ga chiqarib bo'lmaydi

### 3. Bepul Apple ID o'rniga oilada Apple Dev Account
- Tanishlaringiz orasida Apple Dev Account bo'lganlardan iltimos qiling
- App Store Connect'da "Team Member" sifatida sizni qo'shsa, sizning
  hisobingiz bilan publish bo'lishi mumkin

---

## Xulosa: amaliy plan

**Eng tezkor yo'l, agar sizda Apple Dev Account ($99) bor bo'lsa:**

```
1. https://codemagic.io → GitHub login
2. Add application: Urozboev/Ezozaga
3. Settings → App Store Connect API key qo'shing
4. Start new build → ios-release
5. 15 daqiqa kuting
6. TestFlight orqali iPhone'da test qiling
```

**Sizda Apple Dev Account bo'lmasa:**
- Avval $99 to'lab Apple Developer Program'ga kiring (1-2 kun)
- So'ng yuqoridagi qadamlarga qaytamiz

Savollar bo'lsa, qaysi qadamda muammo bor — aniq ayting, qadam-baqadam
yordam beraman.
