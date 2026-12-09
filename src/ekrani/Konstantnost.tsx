import { useState } from 'react';
import type { Datum, Ishod, Konstantnost, OznakaTermina } from '../jezgra';
import { kratkiDatum } from './datum';
import { Prozor } from './Prozor';

/** Ishod termina Ponavljajućeg Događaja: id Događaja, dan termina i novi Ishod. */
export type OznaciIshod = (id: string, termin: Datum, ishod: Ishod) => void;

/** Znak za svaku oznaku u redu termina. */
const ZNAK: Record<OznakaTermina, string> = { odrađeno: '✓', propušteno: '✗', neoznačeno: '·', dolazi: '' };

/**
 * Pitanje „Odrađeno?“ uz prošli termin Ponavljajućeg Događaja: ✓ i ✗. Označeni gumb ostaje pritisnut;
 * dodir na njega vraća termin na neoznačeno, a dodir na drugi mijenja Ishod.
 */
export function PitanjeIshoda({ naziv, ishod, onIshod }: { naziv: string; ishod: Ishod; onIshod: (i: Ishod) => void }) {
  const gumb = (i: 'odrađeno' | 'propušteno', znak: string) => (
    <button
      type="button"
      className={`gumb-ishoda ${i === 'odrađeno' ? 'odradeno' : 'propusteno'}`}
      aria-label={`${i === 'odrađeno' ? 'Odrađeno' : 'Propušteno'} ${naziv}`}
      aria-pressed={ishod === i}
      onClick={() => onIshod(ishod === i ? 'neoznačeno' : i)}
    >
      {znak}
    </button>
  );
  return (
    <span className="pitanje-ishoda">
      {ishod === 'neoznačeno' && <span className="sitno">Odrađeno?</span>}
      {gumb('odrađeno', '✓')}
      {gumb('propušteno', '✗')}
    </span>
  );
}

/** Konstantnost svake Ponavljajuće stavke u Mjesecu: odrađeno od planiranih, niz, prošli Mjesec i red oznaka. */
export function KonstantnostPopis({ stavke, onIshod }: { stavke: readonly Konstantnost[]; onIshod: OznaciIshod }) {
  const [odabran, setOdabran] = useState<{ stavka: Konstantnost; dan: Datum; ishod: Ishod } | null>(null);
  if (stavke.length === 0) return <p className="napomena">Još nema Ponavljajućih Obaveza ni Događaja.</p>;
  return (
    <>
      <ul className="konstantnost" aria-label="Konstantnost">
        {stavke.map((k) => (
          <li key={`${k.vrsta}-${k.id}`} aria-label={k.naziv}>
            <div className="redak-konstantnosti">
              <span className="kategorija-naziv">{k.naziv}</span>
              <b className="broj">
                {k.odradeno}/{k.planirano}
              </b>
            </div>
            <p className="sitno">
              niz {k.niz}
              {k.prosliMjesec && ` · prošli Mjesec ${k.prosliMjesec.odradeno}/${k.prosliMjesec.planirano}`}
            </p>
            <ol className="oznake" aria-label={`Termini ${k.naziv}`}>
              {k.termini.map((t) => {
                const opis = `${kratkiDatum(t.dan)} ${t.oznaka}`;
                // Ishod se mijenja samo Događaju kojemu je termin prošao; Obaveza je odrađena kvačicom.
                const mozeSe = k.vrsta === 'Događaj' && t.oznaka !== 'dolazi';
                return (
                  <li key={t.dan} className={`oznaka ${t.oznaka}`}>
                    {mozeSe ? (
                      <button
                        type="button"
                        aria-label={opis}
                        onClick={() => setOdabran({ stavka: k, dan: t.dan, ishod: t.oznaka as Ishod })}
                      >
                        {ZNAK[t.oznaka]}
                      </button>
                    ) : (
                      <span aria-label={opis} role="img">
                        {ZNAK[t.oznaka]}
                      </span>
                    )}
                  </li>
                );
              })}
            </ol>
          </li>
        ))}
      </ul>
      {odabran && (
        <Prozor naslov={`${odabran.stavka.naziv} ${kratkiDatum(odabran.dan)}`} onZatvori={() => setOdabran(null)}>
          <div className="izbor-ishoda" role="radiogroup" aria-label="Ishod">
            {(['odrađeno', 'propušteno', 'neoznačeno'] as const).map((i) => (
              <button
                key={i}
                type="button"
                role="radio"
                aria-checked={odabran.ishod === i}
                onClick={() => {
                  onIshod(odabran.stavka.id, odabran.dan, i);
                  setOdabran(null);
                }}
              >
                {ZNAK[i]} {i}
              </button>
            ))}
          </div>
        </Prozor>
      )}
    </>
  );
}
