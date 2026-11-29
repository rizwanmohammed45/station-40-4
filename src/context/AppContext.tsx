// STATION 40.4 — App context: language, audio, online state
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { type Lang, translate, type TranslationFunction } from '@/lib/translations';
import { audioEngine } from '@/lib/audio';

interface AppContextValue {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: TranslationFunction;
  audioOn: boolean;
  toggleAudio: () => void;
  online: boolean;
  reducedMotion: boolean;
}

const AppContext = createContext<AppContextValue | null>(null);

const LANG_KEY = 'station404_lang';

export function AppProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => {
    try {
      const stored = localStorage.getItem(LANG_KEY) as Lang | null;
      if (stored === 'en' || stored === 'hi' || stored === 'ja') return stored;
    } catch { /* noop */ }
    return 'en';
  });
  const [audioOn, setAudioOn] = useState(false);
  const [online, setOnline] = useState(typeof navigator !== 'undefined' ? navigator.onLine : true);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(LANG_KEY, lang);
    } catch { /* noop */ }
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const handler = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);

  // Cleanup audio on unmount
  useEffect(() => () => audioEngine.dispose(), []);

  const setLang = (l: Lang) => setLangState(l);
  const t = (key: string) => translate(lang, key);
  const toggleAudio = () => setAudioOn(audioEngine.setEnabled(!audioOn));

  return (
    <AppContext.Provider value={{ lang, setLang, t, audioOn, toggleAudio, online, reducedMotion }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
