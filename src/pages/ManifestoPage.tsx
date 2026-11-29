// STATION 40.4 — Manifesto page (route /manifesto)
import { BookOpen } from 'lucide-react';
import { useApp } from '@/context/AppContext';

export function ManifestoPage() {
  const { t } = useApp();

  return (
    <div className="relative z-10 mx-w-3xl mx-auto max-w-3xl px-4 sm:px-6 py-8 sm:py-12">
      <div className="flex items-center gap-2 mb-3">
        <BookOpen className="h-5 w-5 text-phosphor text-glow" aria-hidden />
        <span className="text-[0.65rem] tracking-[0.25em] text-phosphor/80 text-glow">STATION 40.4 — MANIFESTO</span>
      </div>
      <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-terminal text-glow mb-3">
        {t('manifesto.title')}
      </h1>
      <p className="text-sm text-text/80 mb-8 max-w-2xl">{t('manifesto.intro')}</p>

      <div className="panel p-6 sm:p-8 space-y-6 leading-relaxed">
        <Section title="I. PURPOSE">
          <p>
            Station 40.4 was the last orbital communication relay maintained by the
            United Earth Signal Corps. Its function was to listen. To record every
            fragment of every frequency that crossed its orbital path, and to archive
            them against the day the network fell silent.
          </p>
          <p>
            The network fell silent on the first of October, 2087.
          </p>
        </Section>

        <Section title="II. THE COLLAPSE">
          <p>
            The relay grid was not destroyed. It was abandoned. One by one, the
            operators were recalled to the surface. The last operator, whose name
            the logs record only as "the last one," remained aboard for nine days
            after the final evacuation order. They left no recorded message. They
            left only a carrier wave, still broadcasting on 40.40 MHz, tuned to a
            sector that does not appear on any surviving map.
          </p>
        </Section>

        <Section title="III. THE SIGNAL">
          <p>
            Every URL that does not exist is a signal this station was meant to
            intercept. The path you entered is not an error. It is an identity. A
            frequency. A fragment of a transmission that was logged, but never
            opened. The station has been waiting for an operator to tune it in.
          </p>
          <p>
            You are that operator.
          </p>
        </Section>

        <Section title="IV. SECTOR ZERO">
          <p>
            There is a frequency the archive will not name. It is near 40.40 MHz.
            The logs refer to it only as Sector Zero. No transmission from Sector
            Zero was ever decoded. No operator who tuned it was ever found in the
            crew registry. The station does not forbid access. It simply does not
            mention it. Until now.
          </p>
        </Section>

        <Section title="V. THE LAST MESSAGE">
          <p className="text-amber text-glow-amber">
            If you receive this, tell the station I tried. The signal is stronger
            near the old archive. Do not tune past 40.40 unless you are ready.
          </p>
          <p className="text-muted text-[0.7rem] mt-2">
            — recovered fragment, transmission TX-7A91, logged 2087.10.01, never opened.
          </p>
        </Section>
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="text-[0.78rem] tracking-[0.18em] uppercase text-phosphor text-glow mb-2">{title}</h2>
      <div className="space-y-3 text-[0.82rem] text-text/85">{children}</div>
    </section>
  );
}
