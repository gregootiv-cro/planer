import type { PlanoviDanas, Slobodno } from '../jezgra';
import { dana } from './datum';
import { prikaziIznos } from './iznos';

/** Dio aplikacije koji se otvara preko cijelog ekrana (rječnik: Dio). */
export type Dio = 'Financije' | 'Planovi';

/** Planovi bez ijedne Obaveze (i, od #7, Događaja). */
export const PLANOVI_PRAZNI = 'Još nema Obaveza ni Događaja.';

/**
 * Glavni ekran: „otiv“ i dvije kartice s glavnim brojkama. Ovdje se ništa ne uređuje;
 * dodir na karticu otvara taj Dio preko cijelog ekrana.
 */
export function GlavniEkran({
  slobodno,
  potrosenoDanas,
  planovi,
  onOtvori,
}: {
  slobodno: Slobodno;
  potrosenoDanas: number;
  planovi: PlanoviDanas;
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
        <SazetakPlanova planovi={planovi} />
      </button>
    </main>
  );
}

/** Na kartici Planovi: koliko je današnjih Obaveza gotovo i koliko kasni. */
function SazetakPlanova({ planovi }: { planovi: PlanoviDanas }) {
  const { zaNapraviti } = planovi;
  if (zaNapraviti.length === 0) {
    return (
      <span className="sredina">
        <span className="sitno">Danas nema Obaveza.</span>
      </span>
    );
  }
  const gotovo = zaNapraviti.filter((o) => o.gotova).length;
  const kasni = zaNapraviti.filter((o) => o.kasni).length;
  return (
    <>
      <span className="sredina">
        <span className="velik broj">
          {gotovo} / {zaNapraviti.length}
        </span>
        <span className="sitno">današnje Obaveze gotove</span>
      </span>
      <span className="red-kartice sitno">
        <span>{kasni > 0 ? `${kasni} kasni` : '\u00a0'}</span>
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
