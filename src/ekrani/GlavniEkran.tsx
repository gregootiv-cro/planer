import type { Slobodno } from '../jezgra';
import { dana } from './datum';
import { prikaziIznos } from './iznos';

/** Dio aplikacije koji se otvara preko cijelog ekrana (rječnik: Dio). */
export type Dio = 'Financije' | 'Planovi';

/** Dok Obaveze (#6) i Događaji (#7) ne postoje, Planovi su prazni. */
export const PLANOVI_PRAZNI = 'Još nema Obaveza ni Događaja.';

/**
 * Glavni ekran: „otiv“ i dvije kartice s glavnim brojkama. Ovdje se ništa ne uređuje;
 * dodir na karticu otvara taj Dio preko cijelog ekrana.
 */
export function GlavniEkran({
  slobodno,
  potrosenoDanas,
  onOtvori,
}: {
  slobodno: Slobodno;
  potrosenoDanas: number;
  onOtvori: (dio: Dio) => void;
}) {
  const { iznos, poDanu, daniDoPlace } = slobodno;
  return (
    <main className="glavni-ekran">
      <header className="zaglavlje">
        <span />
        <h1 className="ime-aplikacije">otiv</h1>
      </header>

      <button type="button" className="kartica kartica-financije" onClick={() => onOtvori('Financije')}>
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

      <button type="button" className="kartica kartica-planovi" onClick={() => onOtvori('Planovi')}>
        <h2>Planovi</h2>
        <span className="sredina">
          <span className="sitno">{PLANOVI_PRAZNI}</span>
        </span>
      </button>
    </main>
  );
}

/** Otvoreni Dio preko cijelog ekrana, u svojoj boji. „otiv“ vraća na Glavni ekran. */
export function OtvoreniDio({
  dio,
  onNatrag,
  children,
}: {
  dio: Dio;
  onNatrag: () => void;
  children: React.ReactNode;
}) {
  return (
    <section className="otvoreni-dio" aria-labelledby="naslov-dijela">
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
