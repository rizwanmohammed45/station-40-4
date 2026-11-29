// STATION 40.4 — Signals registry page (route /signals)
import { Waves, Radio } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { generateSignal } from '@/lib/signalEngine';
import { goToLostRoute } from '@/lib/router';

const SAMPLE_PATHS = [
  '/ghost',
  '/deep/lost/page',
  '/lost/signal',
  '/invalid/sector',
  '/forgotten/relay',
  '/sector/seven/silence',
  '/unknown/frequency',
  '/void/drift/09',
];

export function SignalsPage() {
  const { t } = useApp();

  return (
    <div className="relative z-10 mx-auto max-w-5xl px-4 sm:px-6 py-8 sm:py-12">
      <div className="flex items-center gap-2 mb-3">
        <Waves className="h-5 w-5 text-phosphor text-glow" aria-hidden />
        <span className="text-[0.65rem] tracking-[0.25em] text-phosphor/80 text-glow">STATION 40.4 — REGISTRY</span>
      </div>
      <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-terminal text-glow mb-3">
        {t('signals.title')}
      </h1>
      <p className="text-sm text-text/80 mb-8 max-w-2xl">{t('signals.intro')}</p>

      <div className="grid sm:grid-cols-2 gap-3">
        {SAMPLE_PATHS.map((p) => {
          const sig = generateSignal(p);
          const locked = sig.signalStrength > 60;
          return (
            <button
              key={p}
              onClick={() => goToLostRoute(p)}
              className="panel p-4 text-left hover:border-phosphor/40 transition-colors group"
            >
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Radio className="h-4 w-4 text-phosphor/70 group-hover:text-phosphor transition-colors" aria-hidden />
                  <div>
                    <div className="text-[0.78rem] text-terminal text-glow">{sig.frequency.toFixed(2)} MHz</div>
                    <div className="text-[0.6rem] text-muted">{sig.transmissionId}</div>
                  </div>
                </div>
                <span className={`text-[0.55rem] tracking-[0.12em] uppercase px-1.5 py-0.5 rounded ${
                  locked ? 'text-phosphor bg-phosphor/10' : 'text-amber bg-amber/10'
                }`}>
                  {locked ? 'STRONG' : 'WEAK'}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 text-[0.6rem]">
                <Cell label={t('telemetry.sector')} value={sig.sector} />
                <Cell label={t('telemetry.signal')} value={`${sig.signalStrength}%`} />
                <Cell label={t('telemetry.origin')} value={sig.origin} />
              </div>
              <div className="mt-2 text-[0.6rem] text-muted">PATH: <span className="text-amber/80">{p}</span></div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function Cell({ label, value }: { label: string; value: string }) {
  return (
    <div className="border hairline rounded px-1.5 py-1 bg-base/40">
      <div className="label" style={{ fontSize: '0.5rem' }}>{label}</div>
      <div className="text-[0.62rem] text-terminal truncate">{value}</div>
    </div>
  );
}
