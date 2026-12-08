import type { PlanoviDanas, Slobodno, StavkaCrte } from '../jezgra';
import { dana } from './datum';
import { prikaziIznos } from './iznos';

/** Dio aplikacije koji se otvara preko cijelog ekrana (rječnik: Dio). */
export type Dio = 'Financije' | 'Planovi';

/**
 * Glavni ekran: „otiv“ i dvije kartice s glavnim brojkama. Ovdje se ništa ne uređuje;
 * dodir na karticu otvara taj Dio preko cijelog ekrana.
 */
export function GlavniEkran({
  slobodno,
  potrosenoDanas,
  planovi,
  crta,
  onOtvori,
}: {
  slobodno: Slobodno;
  potrosenoDanas: number;
  planovi: PlanoviDanas;
  /** Današnja vremenska crta, za sljedeći Događaj na kartici. */
  crta: readonly StavkaCrte[];
  /** `kartica`: gdje je kartica na ekranu, da se Dio otvori iz nje. */
  onOtvori: (dio: Dio, kartica: DOMRect) => void;
}) {
  const { iznos, poDanu, daniDoPlace } = slobodno;
  return (
    <main className="glavni-ekran">
      <header className="zaglavlje">
        <span />
        <h1 className="ime-aplikacije">otiv</h1>
      </header>

      <button
        type="button"
        className="kartica kartica-financije"
        onClick={(e) => onOtvori('Financije', e.currentTarget.getBoundingClientRect())}
      >
        <h2>Financije</h2>
        <span className="sredina">
          <span className="velik broj">{prikaziIznos(iznos)}</span>
          <span className="sitno">
            Slobodno do plaće · <span className="broj">≈ {prikaziIznos(poDanu)}/dan</span>
          </span>
        </span>
        <span className="red-kartice sitno">
          <span>danas potrošeno {prikaziIznos(potrosenoDanas)}</span>
          <span>{daniDoPlace === 0 ? 'plaća stiže danas' : `plaća za ${dana(daniDoPlace)}`}</span>
        </span>
      </button>

      <button
        type="button"
        className="kartica kartica-planovi"
        onClick={(e) => onOtvori('Planovi', e.currentTarget.getBoundingClientRect())}
      >
        <h2>Planovi</h2>
        <SazetakPlanova planovi={planovi} crta={crta} />
      </button>
    </main>
  );
}

/** Na kartici Planovi: koliko je današnjih Obaveza gotovo, koliko kasni i koji je sljedeći Događaj danas. */
function SazetakPlanova({ planovi, crta }: { planovi: PlanoviDanas; crta: readonly StavkaCrte[] }) {
  const { zaNapraviti, gotovo, kasni } = planovi;
  const iza = crta.slice(crta.findIndex((s) => s.vrsta === 'sada') + 1);
  const sljedeci = iza.find((s) => s.vrsta === 'Događaj')?.dogadaj;
  return (
    <>
      <span className="sredina">
        {zaNapraviti.length === 0 ? (
          <span className="sitno">Danas nema Obaveza.</span>
        ) : (
          <>
            <span className="velik broj">
              {gotovo} / {zaNapraviti.length}
            </span>
            <span className="sitno">Obaveza za napraviti gotovo</span>
          </>
        )}
      </span>
      <span className="red-kartice sitno">
        <span>{kasni > 0 ? `${kasni} kasni` : '\u00a0'}</span>
        {sljedeci && (
          <span>
            sljedeće: {sljedeci.naziv} <span className="broj">{sljedeci.sat}</span>
          </span>
        )}
      </span>
    </>
  );
}

/** CSS inset (gore desno dolje lijevo) koji obrubljuje karticu na ekranu. */
export function insetKartice(k: DOMRect): string {
  return `${k.top}px ${innerWidth - k.right}px ${innerHeight - k.bottom}px ${k.left}px`;
}

/** Otvoreni Dio preko cijelog ekrana, u svojoj boji. „otiv“ vraća na Glavni ekran. */
export function OtvoreniDio({
  dio,
  odKartice,
  onNatrag,
  children,
}: {
  dio: Dio;
  /** Mjesto kartice (CSS inset) iz koje se Dio širi. */
  odKartice?: string;
  onNatrag: () => void;
  children: React.ReactNode;
}) {
  return (
    <section
      className="otvoreni-dio"
      aria-labelledby="naslov-dijela"
      style={odKartice ? ({ '--od-kartice': odKartice } as React.CSSProperties) : undefined}
    >
      <header className="zaglavlje">
        <h1 id="naslov-dijela">{dio}</h1>
        <button type="button" className="ime-aplikacije" onClick={onNatrag}>
          otiv
        </button>
      </header>
      {children}
    </section>
  );
}
