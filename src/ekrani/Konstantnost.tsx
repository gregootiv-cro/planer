import { useState } from 'react';
import { ISHODI, type Datum, type Ishod, type Konstantnost, type OznakaTermina } from '../jezgra';
import { kratkiDatum } from './datum';
import { Prozor } from './Prozor';

/** Ishod termina praćenog Događaja: id Događaja, dan termina i novi Ishod. */
export type OznaciIshod = (id: string, termin: Datum, ishod: Ishod) => void;

/** Znak za svaku oznaku u redu termina. */
const ZNAK: Record<OznakaTermina, string> = { odrađeno: '✓', propušteno: '✗', neoznačeno: '·', dolazi: '' };

/**
 * Pitanje „Odrađeno?“ uz prošli termin praćenog Događaja: ✓ i ✗. Označeni gumb ostaje pritisnut;
 * dodir na njega vraća termin na neoznačeno, a dodir na drugi mijenja Ishod.
 */
export function PitanjeIshoda({ naziv, ishod, onIshod }: { naziv: string; ishod: Ishod; onIshod: (i: Ishod) => void }) {
  const gumb = (i: 'odrađeno' | 'propušteno', ime: string) => (
    <button
      type="button"
      className={`gumb-ishoda ${i === 'odrađeno' ? 'odradeno' : 'propusteno'}`}
      aria-label={`${ime} ${naziv}`}
      aria-pressed={ishod === i}
      onClick={() => onIshod(ishod === i ? 'neoznačeno' : i)}
    >
      {ZNAK[i]}
    </button>
  );
  return (
    <span className="pitanje-ishoda">
      {ishod === 'neoznačeno' && <span className="sitno">Odrađeno?</span>}
      {gumb('odrađeno', 'Odrađeno')}
      {gumb('propušteno', 'Propušteno')}
    </span>
  );
}

/** Konstantnost praćenih stavki (po nazivu) u Mjesecu: odrađeno od planiranih, niz, prošli Mjesec i red oznaka. */
export function KonstantnostPopis({ stavke, onIshod }: { stavke: readonly Konstantnost[]; onIshod: OznaciIshod }) {
  const [odabran, setOdabran] = useState<{ naziv: string; ishodZa: string; dan: Datum; ishod: Ishod } | null>(null);
  if (stavke.length === 0)
    return (
      <p className="napomena">Još ništa ne pratiš. Uključi „Prati Konstantnost“ kad upisuješ Obavezu ili Događaj.</p>
    );
  return (
    <>
      <ul className="konstantnost" aria-label="Konstantnost">
        {stavke.map((k) => (
          <li key={k.naziv} aria-label={k.naziv}>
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
                const { ishodZa } = t;
                return (
                  <li key={t.dan} className={`oznaka ${t.oznaka}`}>
                    {ishodZa && t.oznaka !== 'dolazi' ? (
                      <button
                        type="button"
                        aria-label={opis}
                        onClick={() => setOdabran({ naziv: k.naziv, ishodZa, dan: t.dan, ishod: t.oznaka as Ishod })}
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
        <Prozor naslov={`${odabran.naziv} ${kratkiDatum(odabran.dan)}`} onZatvori={() => setOdabran(null)}>
          <div className="izbor-ishoda" role="radiogroup" aria-label="Ishod">
            {ISHODI.map((i) => (
              <button
                key={i}
                type="button"
                role="radio"
                aria-checked={odabran.ishod === i}
                onClick={() => {
                  onIshod(odabran.ishodZa, odabran.dan, i);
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
