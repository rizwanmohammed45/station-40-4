// STATION 40.4 — The 404 experience (intercepted signal)
import { useEffect, useMemo, useState } from 'react';
import { Home, ArrowLeft, BookMarked, Terminal, Lock, AlertTriangle } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { generateSignal } from '@/lib/signalEngine';
import { useRouter, goToLostRoute } from '@/lib/router';
import { SignalInterceptor } from '@/components/SignalInterceptor';
import { Guestbook } from '@/components/Guestbook';
import { RouteRecovery } from '@/components/RouteRecovery';
import { PacketRescue } from '@/components/PacketRescue';

export function NotFoundPage({ path }: { path: string }) {
  const { t } = useApp();
  const { navigate } = useRouter();
  const signal = useMemo(() => generateSignal(path), [path]);
  const [guestbookOpen, setGuestbookOpen] = useState(false);
  const [sectorZeroOpen, setSectorZeroOpen] = useState(false);
  const [overrideInput, setOverrideInput] = useState('');
  const [overrideError, setOverrideError] = useState(false);

  // OVERRIDE command terminal — second unlock method
  const submitOverride = (e: React.FormEvent) => {
    e.preventDefault();
    if (overrideInput.trim().toUpperCase() === 'OVERRIDE') {
      setOverrideError(false);
      setSectorZeroOpen(true);
      setOverrideInput('');
    } else {
      setOverrideError(true);
    }
  };

  return (
    <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 py-6 sm:py-8">
      {/* offline banner */}
      <OfflineBanner />

      {/* 404 header */}
      <section className="mb-5">
        <div className="flex items-end justify-between gap-4 flex-wrap">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <AlertTriangle className="h-4 w-4 text-alert text-glow-alert" aria-hidden />
              <span className="text-[0.65rem] tracking-[0.25em] text-alert/90">SIGNAL NOT FOUND — HTTP 404</span>
            </div>
            <h1 className="text-4xl sm:text-6xl font-bold tracking-tighter text-terminal text-glow leading-none flicker">
              404
            </h1>
            <p className="mt-2 text-[0.78rem] text-muted">
              {t('telemetry.path')}: <span className="text-amber text-glow-amber break-all">{signal.path}</span>
            </p>
          </div>

          {/* telemetry snapshot */}
          <div className="grid grid-cols-2 gap-2 min-w-[220px]">
            <Snap label={t('telemetry.sector')} value={signal.sector} />
            <Snap label={t('telemetry.frequency')} value={`${signal.frequency.toFixed(2)} MHz`} />
            <Snap label={t('telemetry.transmission')} value={signal.transmissionId} />
            <Snap label={t('telemetry.origin')} value={signal.origin} />
          </div>
        </div>
      </section>

      {/* signal interceptor */}
      <section className="mb-5">
        <SignalInterceptor
          signal={signal}
          onUnlockSectorZero={() => setSectorZeroOpen(true)}
        />
      </section>

      {/* route recovery */}
      <section className="mb-5">
        <RouteRecovery path={signal.path} />
      </section>

      {/* terminal command + guestbook */}
      <section className="grid md:grid-cols-2 gap-4 mb-5">
        {/* override terminal */}
        <div className="panel p-4">
          <div className="flex items-center gap-2 mb-3">
            <Terminal className="h-4 w-4 text-phosphor/70" aria-hidden />
            <span className="text-[0.65rem] tracking-[0.15em] uppercase text-muted">COMMAND TERMINAL</span>
          </div>
          <form onSubmit={submitOverride} className="flex items-center gap-2">
            <span className="text-phosphor text-glow text-[0.78rem]">&gt;</span>
            <label htmlFor="override" className="sr-only">Command</label>
            <input
              id="override"
              value={overrideInput}
              onChange={(e) => { setOverrideInput(e.target.value); setOverrideError(false); }}
              placeholder="enter command..."
              autoComplete="off"
              spellCheck={false}
              className="flex-1 bg-transparent border-none outline-none text-[0.78rem] text-terminal placeholder:text-muted/50"
              aria-describedby="override-hint"
            />
            <button type="submit" className="btn" aria-label="Execute command">EXEC</button>
          </form>
          <p id="override-hint" className="mt-2 text-[0.6rem] text-muted/70">
            Hint: try <span className="text-amber">OVERRIDE</span>, or tune to exactly <span className="text-amber">40.40 MHz</span>.
          </p>
          {overrideError && (
            <p className="mt-1 text-[0.6rem] text-alert" role="alert">UNRECOGNIZED COMMAND.</p>
          )}
        </div>

        {/* guestbook launcher */}
        <div className="panel p-4 flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <BookMarked className="h-4 w-4 text-amber" aria-hidden />
              <span className="text-[0.7rem] tracking-[0.14em] uppercase text-amber text-glow-amber">
                {t('guestbook.title')}
              </span>
            </div>
            <p className="text-[0.65rem] text-muted">Leave a message for the next operator.</p>
          </div>
          <button onClick={() => setGuestbookOpen(true)} className="btn btn-amber">
            {t('guestbook.open')}
          </button>
        </div>
      </section>

      {/* escape routes */}
      <section className="panel p-4">
        <div className="flex items-center gap-2 mb-3">
          <Lock className="h-4 w-4 text-phosphor/70" aria-hidden />
          <span className="text-[0.65rem] tracking-[0.15em] uppercase text-muted">ESCAPE ROUTE</span>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => navigate('/')} className="btn">
            <Home className="h-3.5 w-3.5" aria-hidden />
            {t('escape.home')}
          </button>
          {window.history.length > 1 && (
            <button onClick={() => window.history.back()} className="btn">
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden />
              {t('escape.previous')}
            </button>
          )}
          <button onClick={() => goToLostRoute('/ghost')} className="btn">
            <Terminal className="h-3.5 w-3.5" aria-hidden />
            /ghost
          </button>
          <button onClick={() => goToLostRoute('/deep/lost/page')} className="btn">
            /deep/lost/page
          </button>
        </div>
        <p className="mt-3 text-[0.58rem] text-muted/70">
          {t('escape.home')} → <span className="text-phosphor/80">/</span> · {t('kbd.tune')}
        </p>
      </section>

      {/* guestbook modal */}
      <Guestbook open={guestbookOpen} onClose={() => setGuestbookOpen(false)} path={signal.path} />

      {/* sector zero modal */}
      <PacketRescue open={sectorZeroOpen} onClose={() => setSectorZeroOpen(false)} />
    </div>
  );
}

function Snap({ label, value }: { label: string; value: string }) {
  return (
    <div className="border hairline rounded px-2.5 py-2 bg-base/40">
      <div className="label mb-0.5">{label}</div>
      <div className="text-[0.72rem] text-terminal truncate">{value}</div>
    </div>
  );
}

function OfflineBanner() {
  const { t, online } = useApp();
  if (online) return null;
  return (
    <div className="panel panel-amber p-3 mb-5 flex items-center gap-3 fade-up" role="status">
      <AlertTriangle className="h-4 w-4 text-amber text-glow-amber flex-shrink-0" aria-hidden />
      <div>
        <div className="text-[0.7rem] tracking-[0.14em] uppercase text-amber text-glow-amber">{t('offline.title')}</div>
        <div className="text-[0.62rem] text-muted">{t('offline.desc')}</div>
      </div>
    </div>
  );
}
