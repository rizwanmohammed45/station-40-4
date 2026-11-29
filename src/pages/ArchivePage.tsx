// STATION 40.4 — Archive page (route /archive)
import { Archive } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { generateSignal } from '@/lib/signalEngine';

const ARCHIVE_PATHS = [
  '/ghost',
  '/deep/lost/page',
  '/lost/signal',
  '/invalid/sector',
  '/forgotten/relay',
  '/sector/seven/silence',
];

export function ArchivePage() {
  const { t } = useApp();

  return (
    <div className="relative z-10 mx-auto max-w-5xl px-4 sm:px-6 py-8 sm:py-12">
      <div className="flex items-center gap-2 mb-3">
        <Archive className="h-5 w-5 text-phosphor text-glow" aria-hidden />
        <span className="text-[0.65rem] tracking-[0.25em] text-phosphor/80 text-glow">STATION 40.4 — ARCHIVE</span>
      </div>
      <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-terminal text-glow mb-3">
        {t('archive.title')}
      </h1>
      <p className="text-sm text-text/80 mb-8 max-w-2xl">{t('archive.intro')}</p>

      <div className="space-y-3">
        {ARCHIVE_PATHS.map((p) => {
          const sig = generateSignal(p);
          return (
            <article key={p} className="panel p-4">
              <div className="flex items-center justify-between mb-2 flex-wrap gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-[0.6rem] tracking-[0.15em] text-muted">PATH</span>
                  <span className="text-[0.72rem] text-amber text-glow-amber">{p}</span>
                </div>
                <span className="text-[0.6rem] text-muted">{sig.transmissionId}</span>
              </div>
              <p className="text-[0.82rem] leading-relaxed text-text/90 mb-3">{sig.narrative}</p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <Field label={t('telemetry.sector')} value={sig.sector} />
                <Field label={t('telemetry.frequency')} value={`${sig.frequency.toFixed(2)} MHz`} />
                <Field label={t('telemetry.signal')} value={`${sig.signalStrength}%`} />
                <Field label={t('telemetry.origin')} value={sig.origin} />
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="border hairline rounded px-2 py-1.5 bg-base/40">
      <div className="label mb-0.5">{label}</div>
      <div className="text-[0.68rem] text-terminal">{value}</div>
    </div>
  );
}
