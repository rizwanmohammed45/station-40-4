// STATION 40.4 — Route recovery suggestion
import { useMemo } from 'react';
import { ArrowRight, Radar } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { suggestRoute } from '@/lib/signalEngine';
import { useRouter } from '@/lib/router';

export function RouteRecovery({ path }: { path: string }) {
  const { t } = useApp();
  const { navigate } = useRouter();
  const suggestion = useMemo(() => suggestRoute(path), [path]);

  if (!suggestion) {
    return (
      <div className="panel p-3 flex items-center gap-2">
        <Radar className="h-4 w-4 text-muted" aria-hidden />
        <p className="text-[0.7rem] text-muted">{t('recovery.noMatch')}</p>
      </div>
    );
  }

  return (
    <div className="panel panel-amber p-3 fade-up" aria-live="polite">
      <div className="flex items-center gap-2 mb-2">
        <Radar className="h-4 w-4 text-amber" aria-hidden />
        <span className="text-[0.65rem] tracking-[0.15em] uppercase text-amber text-glow-amber">
          {t('recovery.title')}
        </span>
      </div>
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <p className="text-[0.72rem] text-text">
          {t('recovery.didYouMean')} <span className="text-amber text-glow-amber">{suggestion.route}</span> ?
        </p>
        <button onClick={() => navigate(suggestion.route)} className="btn btn-amber">
          {t('recovery.open')}
          <ArrowRight className="h-3.5 w-3.5" aria-hidden />
        </button>
      </div>
    </div>
  );
}
