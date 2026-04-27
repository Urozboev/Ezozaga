// Thin wrapper around Capacitor native plugins. Safe to call on the web:
// if Capacitor or the plugin isn't loaded (e.g. running in a normal browser)
// the calls become no-ops. Same code runs in browser + native.

type ImpactStyle = 'Light' | 'Medium' | 'Heavy';

interface CapacitorGlobal {
  isNativePlatform?: () => boolean;
}

interface HapticsModule {
  Haptics: { impact: (opts: { style: unknown }) => Promise<void> };
  ImpactStyle: Record<ImpactStyle, unknown>;
}

let hapticsPromise: Promise<HapticsModule | null> | null = null;

async function loadHaptics(): Promise<HapticsModule | null> {
  if (!hapticsPromise) {
    // Dynamic string import so the bundler doesn't fail when the package
    // isn't installed yet (pre-`npm install` for Capacitor).
    const modName = '@capacitor/haptics';
    hapticsPromise = import(/* @vite-ignore */ modName)
      .then((m) => m as HapticsModule)
      .catch(() => null);
  }
  return hapticsPromise;
}

export function isNativePlatform(): boolean {
  const cap = (globalThis as unknown as { Capacitor?: CapacitorGlobal }).Capacitor;
  return typeof cap?.isNativePlatform === 'function' && cap.isNativePlatform();
}

export async function hapticTap(style: ImpactStyle = 'Light') {
  if (!isNativePlatform()) {
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate(style === 'Heavy' ? 25 : style === 'Medium' ? 15 : 8);
    }
    return;
  }
  const mod = await loadHaptics();
  if (!mod) return;
  try {
    await mod.Haptics.impact({ style: mod.ImpactStyle[style] });
  } catch {
    /* ignore */
  }
}
