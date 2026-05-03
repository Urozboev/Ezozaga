// Generate Uzbek bot voice MP3s via Microsoft Edge TTS (free, neural quality).
// Voice: uz-UZ-MadinaNeural with prosody pitch +25% (child-robot feel) and
// rate 0.95 (slightly slower for clarity).
//
// Output: public/assets/audio/<key>.mp3 — 24kHz 48kbit mono MP3, ready for
// HTML5 <audio> on Android WebView and iOS WKWebView.
//
// Usage: node scripts/generate-audio.mjs

import { promises as fs } from 'node:fs';
import { createWriteStream } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { MsEdgeTTS, OUTPUT_FORMAT, ProsodyOptions } from 'msedge-tts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.resolve(__dirname, '..', 'public', 'assets', 'audio');
const VOICE = 'uz-UZ-MadinaNeural';

// Prosody — child-robot feel without making text unintelligible.
const prosody = new ProsodyOptions();
prosody.pitch = '+25%';
prosody.rate = 0.95;
prosody.volume = 100;

// All bot phrases in the app, keyed by their stable voiceKey. Adding a new
// phrase: pick a unique key, add the entry here, run the script.
const PHRASES = {
  // ── Gardener (5 stages + 4 growth phases + reactive) ─────────────────
  gardener_s1: "Mening bog'imdagi gullar yo'qolib qoldi. Yangi gul o'stirishga yordam berasanmi?",
  gardener_s2: "Gulga nima kerakligini topamiz. Foydali narsalarni tanlab chiq!",
  gardener_s3: "Zo'r. Endi urug'ni tuvakka sudrab olib boramiz.",
  gardener_s4: "Endi gul o'sish tartibini to'g'ri joylashtiring: ekish, suv, quyosh, gul.",
  gardener_s5: "Agar quyosh bo'lmasa, gulimiz o'sarmidi?",
  gardener_grow_1: "Avval urug'ni ekamiz...",
  gardener_grow_2: "Endi suv quyaylik...",
  gardener_grow_3: "Quyosh nuri ham kerak...",
  gardener_grow_4: "Va nihoyat...",
  gardener_seed_planted: "Ajoyib. Urug' ekildi. Endi gul qanday o'sishini tartiblaymiz.",
  gardener_seed_pot: "Urug' hali tuvakka tushmadi. Tuvakning ichiga olib boring.",
  gardener_step_correct: "To'g'ri qadam. Gul asta-sekin kuchaymoqda.",
  gardener_step_wrong: "Tartib buzildi. Gul so'lib qoldi, qaytadan urinib ko'ramiz.",
  gardener_pick_seed: "Ajoyib. Endi urug'ni tuvakka ekamiz.",
  gardener_pick_already: "Bu narsa allaqachon tanlangan. Yana boshqasini topaylik.",
  gardener_pick_wrong: "Bu gul uchun to'g'ri emas.",
  gardener_pick_axe: "Yo'q, bolg'a gulga yordam bermaydi.",
  gardener_pick_icecream: "Muzqaymoq mazali, lekin gulni o'stirmaydi.",
  gardener_reflection_correct: "To'g'ri. Quyoshsiz gul o'sa olmaydi.",
  gardener_reflection_wrong: "Qayta o'ylab ko'ring. Gulga yorug'lik ham kerak bo'ladi.",

  // ── Engineer (5 stages + reactive) ───────────────────────────────────
  engineer_s1: "Ko'prik buzilib qolibdi. Smart-botni do'stlari yoniga o'tkazishga yordam berasanmi?",
  engineer_s2: "Bloklarni daryoga tushirib ko'ring. Qaysi shakllar mustahkam turadi?",
  engineer_s3: "Tekis qirrali shakllar ko'prikka tayanch bo'ladi. Endi yana bir barqaror blok qo'shing.",
  engineer_s4: "Ko'prik qurish tartibini toping: avval ustun, keyin yo'l, oxirida to'siq.",
  engineer_s5: "Agar ko'prik qog'ozdan qurilsa, Smart-botni ko'tara oladimi?",
  engineer_shape_correct: "Ajoyib. Bu shakl ko'prikni ushlab turadi.",
  engineer_shape_wrong: "Bu shakl mos emas.",
  engineer_shape_taken: "Bu tayanch allaqachon qo'yilgan.",
  engineer_step_correct: "To'g'ri. Ko'prik bosqichma-bosqich mustahkamlanmoqda.",
  engineer_step_wrong: "Tartib buzildi. Ko'prik qulab tushdi, yana boshidan quramiz.",
  engineer_reflection_correct: "To'g'ri. Qog'oz ko'prik og'irlikni ko'tara olmaydi.",
  engineer_reflection_wrong: "Qayta o'ylab ko'ring. Ko'prikka mustahkam material kerak bo'ladi.",

  // ── Ecologist (5 stages + reactive) ──────────────────────────────────
  ecologist_s1: "O'rmon ifloslanib ketibdi. Chiqindilarni tozalashga yordam berasanmi?",
  ecologist_s2: "Chiqindilarni qutilarga sudrang. Ko'k - qog'oz, yashil - shisha, sariq - plastik.",
  ecologist_s3: "To'g'ri saralangan plastik qayta ishlanib, yangi buyumlarga aylanadi.",
  ecologist_s4: "Endi rangga emas, qutidagi rasmga qarab saralang. Eski qoidani unuting.",
  ecologist_s5: "Agar shishani yerga ko'msak, u urug'dek o'sib chiqadimi?",
  ecologist_correct_bin: "Ajoyib. To'g'ri qutini topdingiz!",
  ecologist_wrong_bin: "Bu buyum boshqa qutiga tegishli. Rasmni va qoidani yana ko'rib chiqing.",
  ecologist_reflection_correct: "To'g'ri. Shisha o'simlik emas, u o'sib chiqmaydi.",
  ecologist_reflection_wrong: "Qayta o'ylab ko'ring. Shisha yerga tushsa ham o'simlik bo'lib qolmaydi.",

  // ── Common UI ────────────────────────────────────────────────────────
  ui_well_done: "Ofarin! Davom etamiz.",
  ui_try_again: "Bir oz o'ylab ko'r-chi, yana urinib ko'ramiz.",
};

async function synthOne(tts, key, text) {
  const outFile = path.join(OUT_DIR, `${key}.mp3`);
  const { audioStream } = await tts.toStream(text, prosody);
  await new Promise((resolve, reject) => {
    const ws = createWriteStream(outFile);
    audioStream.pipe(ws);
    ws.on('finish', resolve);
    ws.on('error', reject);
    audioStream.on('error', reject);
  });
  const stat = await fs.stat(outFile);
  return stat.size;
}

async function main() {
  await fs.mkdir(OUT_DIR, { recursive: true });
  const tts = new MsEdgeTTS();
  await tts.setMetadata(VOICE, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);

  const entries = Object.entries(PHRASES);
  console.log(`Generating ${entries.length} phrases with ${VOICE}...\n`);
  let totalBytes = 0;
  let i = 0;
  for (const [key, text] of entries) {
    i += 1;
    try {
      const bytes = await synthOne(tts, key, text);
      totalBytes += bytes;
      console.log(`[${String(i).padStart(2)}/${entries.length}] ✓ ${key}.mp3 (${(bytes/1024).toFixed(1)} KB)`);
    } catch (err) {
      console.error(`[${String(i).padStart(2)}/${entries.length}] ✗ ${key}: ${err.message}`);
    }
  }
  tts.close();
  console.log(`\nDone. Total: ${(totalBytes/1024).toFixed(1)} KB across ${entries.length} files.`);
}

main().catch((err) => { console.error('Audio generation failed:', err); process.exit(1); });
