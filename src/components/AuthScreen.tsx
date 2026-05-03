import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';

type Mode = 'login' | 'register' | 'reset';

export default function AuthScreen() {
  const { signIn, signUp, resetPassword } = useAuth();
  const [mode, setMode] = useState<Mode>('login');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [form, setForm] = useState({
    email: '',
    password: '',
    confirmPassword: '',
    fullName: '',
    childName: '',
  });

  const title = useMemo(() => {
    if (mode === 'register') {
      return 'Yangi oilaviy akkaunt';
    }

    if (mode === 'reset') {
      return 'Parolni tiklash';
    }

    return 'Kirish';
  }, [mode]);

  const handleSubmit = async () => {
    setBusy(true);
    setMessage(null);

    if (mode === 'login') {
      const error = await signIn(form.email.trim(), form.password);
      setMessage(error ? `Xatolik: ${error}` : null);
      setBusy(false);
      return;
    }

    if (mode === 'reset') {
      const error = await resetPassword(form.email.trim());
      setMessage(error ? `Xatolik: ${error}` : 'Tiklash havolasi emailingizga yuborildi.');
      setBusy(false);
      return;
    }

    if (form.password !== form.confirmPassword) {
      setMessage('Parollar bir xil emas.');
      setBusy(false);
      return;
    }

    const error = await signUp({
      childName: form.childName.trim(),
      email: form.email.trim(),
      fullName: form.fullName.trim(),
      password: form.password,
    });

    setMessage(
      error
        ? `Xatolik: ${error}`
        : "Ro'yxatdan o'tildi. Email tasdiqlash yoqilgan bo'lsa, emailingizni tekshiring.",
    );
    setBusy(false);
  };

  return (
    <div className="screen-shell relative w-full overflow-hidden bg-gradient-to-br from-amber-100 via-sky-100 to-cyan-100">
      <div className="absolute inset-0 overflow-hidden">
        {[...Array(10)].map((_, index) => (
          <motion.div
            key={index}
            className="absolute rounded-full bg-white/35"
            style={{
              width: 24 + ((index * 13) % 46),
              height: 24 + ((index * 17) % 52),
              left: `${(index * 11) % 100}%`,
              top: `${(index * 9) % 100}%`,
            }}
            animate={{ y: [0, -26, 0], opacity: [0.5, 0.9, 0.5] }}
            transition={{ repeat: Infinity, duration: 4 + (index % 3), delay: index * 0.2 }}
          />
        ))}
      </div>

      <div className="absolute inset-0 overflow-y-auto px-4 py-6">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          className="game-panel mx-auto flex min-h-full w-full max-w-xl items-center rounded-[30px] p-5 sm:p-7"
        >
          <div className="w-full">
            <div className="flex items-center gap-4">
              <img
                src="/assets/smart-bot-happy.png"
                alt="Smart-bot"
                className="h-16 w-16 object-contain sm:h-20 sm:w-20"
              />
              <div className="flex-1">
                <p className="text-xs font-black uppercase tracking-[0.2em] text-orange-500">
                  Neo-Mantiq
                </p>
                <h1 className="font-heading text-3xl text-slate-800">{title}</h1>
                <p className="mt-1 text-sm font-semibold text-slate-500">
                  Supabase bilan ulangan mobil o'yin akkaunti.
                </p>
              </div>
            </div>

            <div className="mt-6 grid gap-4">
              {mode === 'register' && (
                <>
                  <Input
                    label="Ota-ona ismi"
                    value={form.fullName}
                    onChange={(value) => setForm((current) => ({ ...current, fullName: value }))}
                  />
                  <Input
                    label="Farzandingiz ismi"
                    value={form.childName}
                    onChange={(value) => setForm((current) => ({ ...current, childName: value }))}
                  />
                </>
              )}

              <Input
                label="Email"
                type="email"
                value={form.email}
                onChange={(value) => setForm((current) => ({ ...current, email: value }))}
              />

              {mode !== 'reset' && (
                <Input
                  label="Parol"
                  type="password"
                  value={form.password}
                  onChange={(value) => setForm((current) => ({ ...current, password: value }))}
                />
              )}

              {mode === 'register' && (
                <Input
                  label="Parolni qayta kiriting"
                  type="password"
                  value={form.confirmPassword}
                  onChange={(value) => setForm((current) => ({ ...current, confirmPassword: value }))}
                />
              )}
            </div>

            <button
              disabled={busy}
              onClick={() => void handleSubmit()}
              className="mt-6 w-full rounded-2xl bg-gradient-to-r from-orange-500 to-amber-400 px-5 py-4 text-base font-black text-white shadow-lg transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-70"
              type="button"
            >
              {busy
                ? 'Yuklanmoqda...'
                : mode === 'register'
                  ? "Ro'yxatdan o'tish"
                  : mode === 'reset'
                    ? 'Havola yuborish'
                    : 'Kirish'}
            </button>

            {message && (
              <p className="mt-4 text-sm font-bold text-slate-600">{message}</p>
            )}

            <div className="mt-5 flex flex-wrap items-center justify-center gap-3 text-sm font-bold">
              <span className="text-slate-400">Hisob turi:</span>
              <ModeButton active={mode === 'login'} label="Kirish" onClick={() => setMode('login')} />
              <ModeButton active={mode === 'register'} label="Ro'yxatdan o'tish" onClick={() => setMode('register')} />
              <ModeButton active={mode === 'reset'} label="Parolni tiklash" onClick={() => setMode('reset')} />
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}

function Input(props: {
  label: string;
  value: string;
  type?: 'text' | 'email' | 'password';
  onChange: (value: string) => void;
}) {
  return (
    <label className="grid gap-2">
      <span className="text-sm font-bold text-slate-700">{props.label}</span>
      <input
        autoCapitalize="none"
        className="rounded-2xl border-2 border-sky-100 bg-sky-50 px-4 py-3 font-semibold text-slate-700 outline-none transition focus:border-orange-300 focus:bg-white"
        onChange={(event) => props.onChange(event.target.value)}
        type={props.type ?? 'text'}
        value={props.value}
      />
    </label>
  );
}

function ModeButton(props: { active: boolean; label: string; onClick: () => void }) {
  return (
    <button
      className={`rounded-full px-3 py-1.5 transition ${
        props.active ? 'bg-orange-100 text-orange-600' : 'bg-white/70 text-slate-500'
      }`}
      onClick={props.onClick}
      type="button"
    >
      {props.label}
    </button>
  );
}
