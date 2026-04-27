# Bot ovozlari — custom audio

Bu papkaga `.mp3` fayllar qo'shing. Ovozlar haqida:

- **Tavsiya etiladigan format:** MP3, 44.1 kHz mono, 96–128 kbps
- Har bir faylning nomi aniq kalit bilan mos kelishi kerak (quyidagi ro'yxat)
- Fayl mavjud bo'lmasa yoki yuklash mumkin bo'lmasa, ilova avtomatik tarzda
  brauzerning `speechSynthesis` ovoziga (uz → tr → ru) qaytib tushadi

## Fayl nomlari

### Aqlli bog'bon (Gardener)
| Fayl | Matn |
|---|---|
| `gardener_s1.mp3` | "Salom! Mening bog'imda hech qanday gul qolmabdi…" |
| `gardener_s2.mp3` | "Keling, gul o'stirish uchun nima kerakligini…" |
| `gardener_s3.mp3` | "Ajoyib! Bu — urug'…" |
| `gardener_s4.mp3` | "Endi gul o'sishining to'g'ri tartibini toping…" |
| `gardener_s5.mp3` | "Sen juda aqllisan! Ayting-chi, agar biz quyoshni olib tashlasak…" |
| `gardener_grow_1.mp3` | "Avval urug'ni ekamiz…" |
| `gardener_grow_2.mp3` | "Endi suv quyaylik…" |
| `gardener_grow_3.mp3` | "Quyosh nuri ham kerak…" |
| `gardener_grow_4.mp3` | "Va nihoyat…" |

### Muhandis (Engineer)
| Fayl | Matn |
|---|---|
| `engineer_s1.mp3` | "Voy, ko'prik buzilib qolibdi!…" |
| `engineer_s2.mp3` | "Qaysi shakl mustahkam bo'lishini sinab ko'ring…" |
| `engineer_s3.mp3` | "Ajoyib tanlov! To'rtburchaklar…" |
| `engineer_s4.mp3` | "Endi ko'prikni qanday qurishni to'g'ri tartibda toping…" |
| `engineer_s5.mp3` | "Ko'prik mustahkam chiqdi!…" |

### Smart-Ekolog (Ecologist)
| Fayl | Matn |
|---|---|
| `ecologist_s1.mp3` | "O'rmonimiz ifloslanib ketibdi…" |
| `ecologist_s2.mp3` | "Chiqindilarni sudrab o'z qutilariga tashlang!…" |
| `ecologist_s3.mp3` | "Barakalla! Plastikni qayta ishlab…" |
| `ecologist_s4.mp3` | "Diqqat! Endi qutilar rangiga emas…" |
| `ecologist_s5.mp3` | "Sen hamma narsani to'g'ri topding!…" |

## Yangi ovoz qo'shish

`src/games/*.tsx` fayllarida `setBotMessage(text, emotion, 'your_key')` shaklida
kalit berilsa, ilova `public/assets/audio/your_key.mp3` faylini qidiradi. Fayl
bo'lmasa — TTS. Shuning uchun ovozlarni bosqichma-bosqich qo'shish mumkin.
