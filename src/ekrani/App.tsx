import { useEffect, useState } from 'react';
import { jePostavljeno, noviPodaci, slobodno, zapocni, type PodaciJezgre, type Pocetak as PodaciPocetka } from '../jezgra';
import type { Spremiste } from '../spremiste';
import { BlokSlobodno } from './BlokSlobodno';
import { danasnjiDatum } from './iznos';
import { Pocetak } from './Pocetak';

const EKRANI = ['Danas', 'Tjedan', 'Mjesec', 'Godina'] as const;
type Ekran = (typeof EKRANI)[number];

const STRANE = ['Plan', 'Novac'] as const;
type Strana = (typeof STRANE)[number];

export function App({ spremiste }: { spremiste: Spremiste }) {
  const [podaci, setPodaci] = useState<PodaciJezgre | null>(null);

  useEffect(() => {
    let aktivno = true;
    spremiste.ucitaj().then((ucitano) => aktivno && setPodaci(ucitano ?? noviPodaci()));
    return () => {
      aktivno = false;
    };
  }, [spremiste]);

  if (!podaci) return null;

  if (!jePostavljeno(podaci)) {
    const naZapocni = async (pocetak: PodaciPocetka) => {
      const novi = zapocni(podaci, pocetak);
      await spremiste.spremi(novi);
      setPodaci(novi);
    };
    return <Pocetak onZapocni={naZapocni} />;
  }

  return <Glavno podaci={podaci} />;
}

function Glavno({ podaci }: { podaci: PodaciJezgre }) {
  const [ekran, setEkran] = useState<Ekran>('Danas');
  // Odabrana strana ostaje ista kad se promijeni ekran.
  const [strana, setStrana] = useState<Strana>('Plan');

  return (
    <>
      <main className="ekran">
        <h1>{ekran}</h1>
        <BlokSlobodno slobodno={slobodno(podaci, danasnjiDatum())} />
        <PrekidacStrane strana={strana} onPromjena={setStrana} />
        <section
          role="tabpanel"
          id={`strana-${strana}`}
          aria-labelledby={`prekidac-${strana}`}
          className="sadrzaj"
        />
      </main>
      <DonjaTraka ekran={ekran} onPromjena={setEkran} />
    </>
  );
}

function PrekidacStrane({ strana, onPromjena }: { strana: Strana; onPromjena: (s: Strana) => void }) {
  return (
    <div role="tablist" aria-label="Plan ili Novac" className="prekidac">
      {STRANE.map((s) => (
        <button
          key={s}
          type="button"
          role="tab"
          id={`prekidac-${s}`}
          aria-selected={s === strana}
          aria-controls={s === strana ? `strana-${s}` : undefined}
          className={s === strana ? 'odabrano' : undefined}
          onClick={() => onPromjena(s)}
        >
          {s}
        </button>
      ))}
    </div>
  );
}

function DonjaTraka({ ekran, onPromjena }: { ekran: Ekran; onPromjena: (e: Ekran) => void }) {
  return (
    <nav aria-label="Ekrani" className="traka">
      <div>
        {EKRANI.map((e) => (
          <button
            key={e}
            type="button"
            aria-current={e === ekran ? 'page' : undefined}
            onClick={() => onPromjena(e)}
          >
            <i aria-hidden="true" />
            {e}
          </button>
        ))}
      </div>
    </nav>
  );
}
