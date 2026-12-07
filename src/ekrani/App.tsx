import { useState } from 'react';

const EKRANI = ['Danas', 'Tjedan', 'Mjesec', 'Godina'] as const;
type Ekran = (typeof EKRANI)[number];

const STRANE = ['Plan', 'Novac'] as const;
type Strana = (typeof STRANE)[number];

export function App() {
  const [ekran, setEkran] = useState<Ekran>('Danas');
  // Odabrana strana ostaje ista kad se promijeni ekran.
  const [strana, setStrana] = useState<Strana>('Plan');

  return (
    <>
      <main className="ekran">
        <h1>{ekran}</h1>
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
