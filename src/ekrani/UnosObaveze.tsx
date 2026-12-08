import { useState } from 'react';
import { GreskaJezgre, NAJDULJI_NAZIV_OBAVEZE, type Datum, type NovaObaveza } from '../jezgra';
import { sutra } from './datum';
import { usePovlacenje } from './povlacenje';

const ROKOVI = ['Danas', 'Sutra', 'Bez roka'] as const;
type Rok = (typeof ROKOVI)[number];

/**
 * Unos Obaveze u Planove: naziv i rok (zadano danas; sutra ili bez roka), Spremi.
 * Zatvara se povlačenjem vrha prema dolje, kao brzi unos u Financijama.
 */
export function UnosObaveze({
  danas,
  onSpremi,
  onZatvori,
}: {
  danas: Datum;
  onSpremi: (nova: NovaObaveza) => Promise<void>;
  onZatvori: () => void;
}) {
  const [naziv, setNaziv] = useState('');
  const [rok, setRok] = useState<Rok>('Danas');
  const [greska, setGreska] = useState<string | null>(null);
  const { pomak, hvatiste } = usePovlacenje('dolje', onZatvori);
  const datumRoka: Record<Rok, Datum | undefined> = { Danas: danas, Sutra: sutra(danas), 'Bez roka': undefined };

  async function spremi() {
    try {
      await onSpremi({ naziv, rok: datumRoka[rok] });
    } catch (e) {
      setGreska(e instanceof GreskaJezgre ? e.message : 'Spremanje nije uspjelo. Pokušaj ponovo.');
    }
  }

  return (
    <div className="pozadina">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="unos-obaveze-naslov"
        className="list"
        style={pomak ? { transform: `translateY(${pomak}px)`, transition: 'none' } : undefined}
        onKeyDown={(e) => e.key === 'Escape' && onZatvori()}
      >
        <div className="vrh" {...hvatiste}>
          <span className="rucica" aria-hidden="true" />
          <span id="unos-obaveze-naslov" className="naslov-lista">
            Nova Obaveza
          </span>
        </div>

        <input
          className="polje-opis polje-naziv"
          aria-label="Naziv"
          placeholder="Što treba napraviti?"
          value={naziv}
          maxLength={NAJDULJI_NAZIV_OBAVEZE}
          autoComplete="off"
          autoFocus
          enterKeyHint="done"
          onChange={(e) => setNaziv(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && spremi()}
        />

        <div role="radiogroup" aria-label="Rok" className="novcanici">
          {ROKOVI.map((r) => (
            <button key={r} type="button" role="radio" aria-checked={r === rok} onClick={() => setRok(r)}>
              {r}
            </button>
          ))}
        </div>

        {greska && (
          <p role="alert" className="greska">
            {greska}
          </p>
        )}
        <button type="button" className="glavni" disabled={!naziv.trim()} onClick={spremi}>
          Spremi
        </button>
      </div>
    </div>
  );
}
