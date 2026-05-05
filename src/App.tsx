import { useEffect } from 'react';
import { useGameStore } from './store/gameStore';
import MainMenu from './pages/MainMenu';
import GardenerGame from './games/GardenerGame';
import EngineerGame from './games/EngineerGame';
import EcologistGame from './games/EcologistGame';
import StatisticsPage from './pages/StatisticsPage';
import SettingsPage from './pages/SettingsPage';
import { useBotVoice } from './hooks/useBotVoice';
import { useAudioController } from './hooks/useAudioController';
import { primeBotVoice } from './lib/audio';
import { isNativePlatform } from './lib/native';
import AuthScreen from './components/AuthScreen';
import { useAuth } from './context/AuthContext';

export default function App() {
  const { screen, setScreen, setShowBubble } = useGameStore();
  const { loading, user } = useAuth();
  useBotVoice();
  // Music + SFX state binding. authReady=true once the user is past auth so
  // we don't kick off music behind the login screen.
  useAudioController(!loading && !!user);

  useEffect(() => {
    primeBotVoice();
  }, []);

  useEffect(() => {
    if (!isNativePlatform()) {
      return;
    }

    let removed = false;
    let unsubscribe: (() => void) | undefined;

    void import('@capacitor/app')
      .then(async ({ App: NativeApp }) => {
        const listener = await NativeApp.addListener('backButton', () => {
          if (useGameStore.getState().screen !== 'MENU') {
            setShowBubble(false);
            setScreen('MENU');
            return;
          }

          void NativeApp.exitApp();
        });

        if (removed) {
          await listener.remove();
          return;
        }

        unsubscribe = () => {
          void listener.remove();
        };
      })
      .catch(() => undefined);

    return () => {
      removed = true;
      unsubscribe?.();
    };
  }, [setScreen, setShowBubble]);

  if (loading) {
    return (
      <div className="screen-shell flex w-full items-center justify-center bg-gradient-to-br from-amber-100 via-sky-100 to-cyan-100">
        <div className="game-panel rounded-[30px] px-8 py-7 text-center">
          <img
            src="/assets/smart-bot-happy.png"
            alt="Smart-bot"
            className="mx-auto h-20 w-20 object-contain"
          />
          <p className="mt-4 font-heading text-2xl text-slate-800">Yuklanmoqda...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <AuthScreen />;
  }

  return (
    <div className="screen-shell w-full overflow-hidden bg-gray-900">
      {screen === 'MENU' && <MainMenu />}
      {screen === 'GAME_SELECT' && <MainMenu />}
      {screen === 'GARDENER' && <GardenerGame />}
      {screen === 'ENGINEER' && <EngineerGame />}
      {screen === 'ECOLOGIST' && <EcologistGame />}
      {screen === 'STATISTICS' && <StatisticsPage />}
      {screen === 'SETTINGS' && <SettingsPage />}
    </div>
  );
}
