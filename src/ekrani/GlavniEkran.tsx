import type { Dogadaj, PlanoviDanas, Slobodno } from '../jezgra';
import { kadaStizePlaca } from './BlokSlobodno';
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
  sljedeciDogadaj,
  podsjetiNaIzvoz,
  onOtvori,
  onPostavke,
  onIzvezi,
}: {
  slobodno: Slobodno;
  potrosenoDanas: number;
  planovi: PlanoviDanas;
  /** Sljedeći današnji Događaj, ako ga ima. */
  sljedeciDogadaj?: Dogadaj;
  /** `kartica`: gdje je kartica na ekranu, da se Dio otvori iz nje. */
  onOtvori: (dio: Dio, kartica: DOMRect) => void;
  /** Zadnja sigurnosna kopija starija je od 7 dana (ili je nema). */
  podsjetiNaIzvoz: boolean;
  onPostavke: () => void;
  onIzvezi: () => void;
}) {
  const { iznos, poDanu } = slobodno;
  return (
    <main className="glavni-ekran">
      <header className="zaglavlje">
        <button type="button" className="gumb-postavki" aria-label="Postavke" onClick={onPostavke}>
          <Zupcanik />
        </button>
        <h1 className="ime-aplikacije">otiv</h1>
      </header>

      {podsjetiNaIzvoz && (
        <div role="note" aria-label="Podsjetnik na izvoz" className="podsjetnik-izvoza">
          <span>Prošlo je više od 7 dana od zadnje sigurnosne kopije.</span>
          <button type="button" className="sporedni" onClick={onIzvezi}>
            Izvezi
          </button>
        </div>
      )}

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
          <span>{kadaStizePlaca(slobodno)}</span>
        </span>
      </button>

      <button
        type="button"
        className="kartica kartica-planovi"
        onClick={(e) => onOtvori('Planovi', e.currentTarget.getBoundingClientRect())}
      >
        <h2>Planovi</h2>
        <SazetakPlanova planovi={planovi} sljedeci={sljedeciDogadaj} />
      </button>
    </main>
  );
}

/** Ikona Postavki. */
function Zupcanik() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="26"
      height="26"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
    >
      <circle cx="12" cy="12" r="3.2" />
      <path
        strokeLinejoin="round"
        d="M10.3 2.5h3.4l.5 2.6 1.9.8 2.2-1.5 2.4 2.4-1.5 2.2.8 1.9 2.6.5v3.4l-2.6.5-.8 1.9 1.5 2.2-2.4 2.4-2.2-1.5-1.9.8-.5 2.6h-3.4l-.5-2.6-1.9-.8-2.2 1.5-2.4-2.4 1.5-2.2-.8-1.9-2.6-.5v-3.4l2.6-.5.8-1.9-1.5-2.2 2.4-2.4 2.2 1.5 1.9-.8z"
      />
    </svg>
  );
}

/** Na kartici Planovi: koliko je današnjih Obaveza gotovo, koliko kasni i koji je sljedeći Događaj danas. */
function SazetakPlanova({ planovi, sljedeci }: { planovi: PlanoviDanas; sljedeci?: Dogadaj }) {
  const { zaNapraviti, gotovo, kasni } = planovi;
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
