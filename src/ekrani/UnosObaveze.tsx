import { useState } from 'react';
import { dodajDane, GreskaJezgre, NAJDULJI_NAZIV_OBAVEZE, type Datum, type NovaObaveza } from '../jezgra';
import { Brisanje } from './Brisanje';
import { usePovlacenje } from './povlacenje';

/** Što se nudi za rok; „Datum“ otvara izbor bilo kojeg dana. */
const IZBORI_ROKA = ['Danas', 'Sutra', 'Datum', 'Bez roka'] as const;
type IzborRoka = (typeof IZBORI_ROKA)[number];

/** Koji izbor odgovara postojećem roku (pri uređivanju). */
function izborZaRok(rok: Datum | undefined, danas: Datum): IzborRoka {
  if (rok === undefined) return 'Bez roka';
  if (rok === danas) return 'Danas';
  if (rok === dodajDane(danas, 1)) return 'Sutra';
  return 'Datum';
}

/**
 * Unos Obaveze u Planove: naziv i rok (zadano danas; sutra, bilo koji datum ili bez roka), Spremi.
 * S `pocetna` isti prozor služi za uređivanje i brisanje postojeće Obaveze.
 * Zatvara se povlačenjem vrha prema dolje, kao brzi unos u Financijama.
 */
export function UnosObaveze({
  danas,
  pocetna,
  onSpremi,
  onObrisi,
  onZatvori,
}: {
  danas: Datum;
  pocetna?: NovaObaveza;
  onSpremi: (nova: NovaObaveza) => Promise<void>;
  /** Samo pri uređivanju: briše Obavezu (nakon potvrde). */
  onObrisi?: () => Promise<void>;
  onZatvori: () => void;
}) {
  const [naziv, setNaziv] = useState(pocetna?.naziv ?? '');
  const [izbor, setIzbor] = useState<IzborRoka>(pocetna ? izborZaRok(pocetna.rok, danas) : 'Danas');
  const [datum, setDatum] = useState<Datum>(pocetna?.rok ?? dodajDane(danas, 7));
  const [greska, setGreska] = useState<string | null>(null);
  const { pomak, hvatiste } = usePovlacenje('dolje', onZatvori);
  const rok: Record<IzborRoka, Datum | undefined> = {
    Danas: danas,
    Sutra: dodajDane(danas, 1),
    Datum: datum || undefined,
    'Bez roka': undefined,
  };
  const spremno = naziv.trim() !== '' && (izbor !== 'Datum' || datum !== '');

  async function spremi() {
    try {
      if (spremno) await onSpremi({ naziv, rok: rok[izbor] });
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
            {pocetna ? 'Uredi Obavezu' : 'Nova Obaveza'}
          </span>
        </div>

        <input
          className="polje-opis polje-naziv"
          aria-label="Naziv"
          placeholder="Što treba napraviti?"
          value={naziv}
          maxLength={NAJDULJI_NAZIV_OBAVEZE}
          autoComplete="off"
          autoFocus={!pocetna}
          enterKeyHint="done"
          onChange={(e) => setNaziv(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && spremi()}
        />

        <div role="radiogroup" aria-label="Rok" className="novcanici rokovi">
          {IZBORI_ROKA.map((r) => (
            <button key={r} type="button" role="radio" aria-checked={r === izbor} onClick={() => setIzbor(r)}>
              {r}
            </button>
          ))}
        </div>
        {izbor === 'Datum' && (
          <input
            type="date"
            className="polje-opis polje-datum"
            aria-label="Datum roka"
            min={danas}
            value={datum}
            onChange={(e) => setDatum(e.target.value)}
          />
        )}

        {greska && (
          <p role="alert" className="greska">
            {greska}
          </p>
        )}
        <button type="button" className="glavni" disabled={!spremno} onClick={spremi}>
          Spremi
        </button>
        {onObrisi && (
          <Brisanje sto="Obriši Obavezu" pitanje="Obrisati ovu Obavezu?" onObrisi={onObrisi} onGreska={setGreska} />
        )}
      </div>
    </div>
  );
}
