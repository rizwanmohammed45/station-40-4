// STATION 40.4 — Shared station header: identity, nav, audio, language
import { useEffect, useRef, useState } from 'react';
import { Radio, Volume2, VolumeX, Globe, Home, Archive, BookOpen, Waves } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { LANGS, type Lang } from '@/lib/translations';
import { useRouter } from '@/lib/router';

export function StationHeader() {
  const { t, lang, setLang, audioOn, toggleAudio } = useApp();
  const { navigate, route } = useRouter();
  const [langOpen, setLangOpen] = useState(false);
  const langRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (langRef.current && !langRef.current.contains(e.target as Node)) setLangOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, []);

  const navItems = [
    { to: '/', label: t('nav.home'), icon: Home, kind: 'home' as const },
    { to: '/archive', label: t('nav.archive'), icon: Archive, kind: 'archive' as const },
    { to: '/manifesto', label: t('nav.manifesto'), icon: BookOpen, kind: 'manifesto' as const },
    { to: '/signals', label: t('nav.signals'), icon: Waves, kind: 'signals' as const },
  ];

  const isActive = (to: string) => route.path.replace(/\/+$/, '') === to.replace(/\/+$/, '');

  return (
    <header className="relative z-20 border-b hairline bg-base/80 backdrop-blur-sm">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="flex h-14 items-center justify-between gap-3">
          {/* Identity */}
          <button
            onClick={() => navigate('/')}
            className="flex items-center gap-2.5 text-left"
            aria-label={t('nav.home')}
          >
            <Radio className="h-5 w-5 text-phosphor text-glow" aria-hidden />
            <div className="leading-none">
              <div className="text-[0.8rem] font-semibold tracking-[0.2em] text-terminal text-glow">
                STATION 40.4
              </div>
              <div className="text-[0.55rem] tracking-[0.25em] text-muted">
                {t('app.subtitle')}
              </div>
            </div>
          </button>

          {/* Nav */}
          <nav className="hidden md:flex items-center gap-1" aria-label="Main">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.to}
                  onClick={() => navigate(item.to)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 text-[0.7rem] tracking-[0.14em] uppercase transition-colors rounded ${
                    isActive(item.to)
                      ? 'text-phosphor text-glow bg-phosphor/5'
                      : 'text-muted hover:text-terminal hover:bg-phosphor/5'
                  }`}
                  aria-current={isActive(item.to) ? 'page' : undefined}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden />
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Controls */}
          <div className="flex items-center gap-2">
            {/* Language */}
            <div className="relative" ref={langRef}>
              <button
                onClick={() => setLangOpen((v) => !v)}
                className="flex items-center gap-1.5 px-2.5 py-1.5 text-[0.7rem] tracking-[0.12em] text-muted hover:text-amber transition-colors rounded"
                aria-label={t('nav.language')}
                aria-expanded={langOpen}
                aria-haspopup="menu"
              >
                <Globe className="h-3.5 w-3.5" aria-hidden />
                {lang.toUpperCase()}
              </button>
              {langOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-1 w-32 panel py-1 fade-up"
                  aria-label={t('nav.language')}
                >
                  {LANGS.map((l) => (
                    <button
                      key={l.code}
                      role="menuitemradio"
                      aria-checked={lang === l.code}
                      onClick={() => {
                        setLang(l.code as Lang);
                        setLangOpen(false);
                      }}
                      className={`flex w-full items-center justify-between px-3 py-1.5 text-[0.72rem] tracking-[0.1em] transition-colors ${
                        lang === l.code ? 'text-amber text-glow-amber' : 'text-muted hover:text-terminal'
                      }`}
                    >
                      <span>{l.native}</span>
                      <span className="text-[0.6rem] opacity-70">{l.label}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Audio */}
            <button
              onClick={toggleAudio}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 text-[0.7rem] tracking-[0.12em] rounded transition-colors ${
                audioOn ? 'text-amber text-glow-amber' : 'text-muted hover:text-terminal'
              }`}
              aria-label={t('audio.toggle')}
              aria-pressed={audioOn}
            >
              {audioOn ? <Volume2 className="h-3.5 w-3.5" aria-hidden /> : <VolumeX className="h-3.5 w-3.5" aria-hidden />}
              <span className="hidden sm:inline">{audioOn ? t('audio.on') : t('audio.off')}</span>
            </button>
          </div>
        </div>

        {/* Mobile nav */}
        <nav className="md:hidden flex items-center gap-1 pb-2 overflow-x-auto" aria-label="Mobile">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.to}
                onClick={() => navigate(item.to)}
                className={`flex items-center gap-1.5 px-2.5 py-1 text-[0.65rem] tracking-[0.12em] uppercase whitespace-nowrap rounded transition-colors ${
                  isActive(item.to) ? 'text-phosphor bg-phosphor/5' : 'text-muted hover:text-terminal'
                }`}
                aria-current={isActive(item.to) ? 'page' : undefined}
              >
                <Icon className="h-3 w-3" aria-hidden />
                {item.label}
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
}

export function StationFooter() {
  const { t } = useApp();
  return (
    <footer className="relative z-10 border-t hairline mt-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-6 text-center">
        <p className="text-[0.6rem] tracking-[0.2em] text-muted">
          STATION 40.4 — {t('app.subtitle')}
        </p>
        <p className="mt-1 text-[0.55rem] tracking-[0.15em] text-muted/60">
          ORBITAL RELAY — UPLINK SILENT SINCE 2087
        </p>
      </div>
    </footer>
  );
}
