// STATION 40.4 — Home Base (route /)
import { useEffect, useState } from 'react';
import { Radio, Archive, BookOpen, Waves, Satellite, Activity, ArrowRight, Terminal } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { useRouter, goToLostRoute } from '@/lib/router';

export function HomePage() {
  const { t } = useApp();
  const { navigate } = useRouter();
  const [uptime, setUptime] = useState(0);

  // Station uptime counter (deterministic-ish flavor)
  useEffect(() => {
    const start = Date.UTC(2087, 0, 1) / 1000;
    const tick = () => setUptime(Math.floor(Date.now() / 1000) - start);
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  const formatUptime = (s: number) => {
    const d = Math.floor(s / 86400);
    const h = Math.floor((s % 86400) / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = s % 60;
    return `${d}d ${String(h).padStart(2, '0')}h ${String(m).padStart(2, '0')}m ${String(sec).padStart(2, '0')}s`;
  };

  const testRoutes = [
    { path: '/ghost', label: t('home.testGhost') },
    { path: '/lost/signal', label: t('home.testLost') },
    { path: '/deep/lost/page', label: t('home.testDeep') },
  ];

  const navCards = [
    { to: '/archive', icon: Archive, title: t('home.navArchive'), desc: t('home.navArchiveDesc') },
    { to: '/manifesto', icon: BookOpen, title: t('home.navManifesto'), desc: t('home.navManifestoDesc') },
    { to: '/signals', icon: Waves, title: t('home.navSignals'), desc: t('home.navSignalsDesc') },
  ];

  return (
    <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 py-8 sm:py-12">
      {/* Hero */}
      <section className="grid lg:grid-cols-[1.2fr_1fr] gap-6 items-stretch">
        <div className="panel crt-curve p-6 sm:p-8 relative overflow-hidden crt-grid">
          <div className="relative z-10">
            <div className="flex items-center gap-2 mb-4">
              <Satellite className="h-5 w-5 text-phosphor text-glow" aria-hidden />
              <span className="text-[0.65rem] tracking-[0.25em] text-phosphor/80 text-glow">
                ORBITAL RELAY — STATION 40.4
              </span>
            </div>
            <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-terminal text-glow leading-[1.1] flicker">
              THE LAST<br />TRANSMISSION
            </h1>
            <p className="mt-4 text-sm leading-relaxed text-text/85 max-w-md">
              {t('home.intro')}
            </p>
            <p className="mt-3 text-[0.7rem] leading-relaxed text-muted">
              You are not lost. You are the signal operator.
            </p>

            <div className="mt-6 flex flex-wrap gap-2">
              <button onClick={() => goToLostRoute('/ghost')} className="btn">
                <Radio className="h-4 w-4" aria-hidden />
                {t('home.openLost')}
              </button>
              <button onClick={() => navigate('/manifesto')} className="btn btn-amber">
                {t('home.navManifesto')}
                <ArrowRight className="h-3.5 w-3.5" aria-hidden />
              </button>
            </div>
          </div>
        </div>

        {/* Status panel */}
        <div className="panel p-6 flex flex-col gap-4">
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-phosphor text-glow" aria-hidden />
            <span className="label">{t('home.status')}</span>
          </div>
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="h-2 w-2 rounded-full bg-phosphor text-glow blink" aria-hidden />
              <span className="text-sm text-phosphor text-glow tracking-[0.12em]">
                {t('home.statusOnline')}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2 mt-3">
              <Stat label="UPTIME" value={formatUptime(uptime)} />
              <Stat label="SECTORS MONITORED" value="40.4" />
              <Stat label="LAST CONTACT" value="2087.10.01" />
              <Stat label="OPERATORS" value="0 / 12" />
            </div>
          </div>

          <div className="border-t hairline pt-4">
            <div className="label mb-2">SYSTEM LOG</div>
            <div className="space-y-1 text-[0.65rem] text-muted font-mono leading-relaxed" aria-live="polite">
              <div>&gt; 03:12:07 carrier wave stable</div>
              <div>&gt; 03:12:14 listening on 40.40 MHz</div>
              <div className="text-amber/80">&gt; 03:12:22 anomalous fragment detected</div>
              <div className="text-phosphor/70">&gt; 03:12:30 awaiting operator<span className="blink">_</span></div>
            </div>
          </div>
        </div>
      </section>

      {/* Test lost routes */}
      <section className="mt-10">
        <div className="flex items-center gap-2 mb-4">
          <Terminal className="h-4 w-4 text-amber" aria-hidden />
          <h2 className="text-[0.8rem] tracking-[0.18em] uppercase text-amber text-glow-amber">
            {t('home.testTitle')}
          </h2>
        </div>
        <p className="text-[0.72rem] text-muted mb-4">{t('home.testDesc')}</p>
        <div className="grid sm:grid-cols-3 gap-3">
          {testRoutes.map((r) => (
            <button
              key={r.path}
              onClick={() => goToLostRoute(r.path)}
              className="panel p-4 text-left hover:border-phosphor/40 transition-colors group"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-[0.7rem] text-phosphor/70">ROUTE</span>
                <ArrowRight className="h-3.5 w-3.5 text-muted group-hover:text-phosphor transition-colors" aria-hidden />
              </div>
              <div className="text-base text-terminal text-glow">{r.label}</div>
              <div className="text-[0.6rem] text-muted mt-1">HTTP 404 — INTERCEPT SIGNAL</div>
            </button>
          ))}
        </div>
      </section>

      {/* Navigation cards */}
      <section className="mt-10">
        <div className="grid md:grid-cols-3 gap-4">
          {navCards.map((card) => {
            const Icon = card.icon;
            return (
              <button
                key={card.to}
                onClick={() => navigate(card.to)}
                className="panel p-5 text-left hover:border-phosphor/40 transition-colors group"
              >
                <Icon className="h-6 w-6 text-phosphor text-glow mb-3" aria-hidden />
                <h3 className="text-[0.78rem] tracking-[0.14em] uppercase text-terminal mb-1">{card.title}</h3>
                <p className="text-[0.68rem] text-muted leading-relaxed">{card.desc}</p>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="border hairline rounded px-2.5 py-2 bg-base/40">
      <div className="label mb-0.5">{label}</div>
      <div className="text-[0.72rem] text-terminal tabular-nums">{value}</div>
    </div>
  );
}
