import { useState } from 'react';
import {
  dodajDane,
  GreskaJezgre,
  NAJDULJI_NAZIV_DOGADAJA,
  NAJDULJI_NAZIV_OBAVEZE,
  type Datum,
  type NoviDogadaj,
  type NovaObaveza,
} from '../jezgra';
import { Brisanje } from './Brisanje';
import { usePovlacenje } from './povlacenje';

/** Što se upisuje u Planove: Obaveza ili Događaj. */
export type NovaStavkaPlana = ({ vrsta: 'Obaveza' } & NovaObaveza) | ({ vrsta: 'Događaj' } & NoviDogadaj);
type VrstaPlana = NovaStavkaPlana['vrsta'];

const VRSTE_PLANA: readonly VrstaPlana[] = ['Obaveza', 'Događaj'];
const NASLOV: Record<VrstaPlana, { novo: string; uredi: string }> = {
  Obaveza: { novo: 'Nova Obaveza', uredi: 'Uredi Obavezu' },
  Događaj: { novo: 'Novi Događaj', uredi: 'Uredi Događaj' },
};
const PRIJEDLOZI_DOGADAJA = ['Teretana', 'Padel', 'Sastanak', 'Dogovor'];

/** Izbor dana: rok Obaveze (može i bez roka) ili dan Događaja. „Datum“ otvara izbor bilo kojeg dana. */
type IzborDana = 'Danas' | 'Sutra' | 'Datum' | 'Bez roka';

function izborZaDan(dan: Datum | undefined, danas: Datum): IzborDana {
  if (dan === undefined) return 'Bez roka';
  if (dan === danas) return 'Danas';
  if (dan === dodajDane(danas, 1)) return 'Sutra';
  return 'Datum';
}

/** Prvi puni sat nakon sada (najkasnije 23:00), kao prijedlog sata za novi Događaj. */
function sljedeciPuniSat(sada: string): string {
  const sat = Math.min(Number(sada.slice(0, 2)) + 1, 23);
  return `${String(sat).padStart(2, '0')}:00`;
}

/**
 * Unos u Planove: Obaveza (naziv i rok: danas, sutra, datum ili bez roka) ili Događaj (naziv uz
 * prijedloge, dan i sat ili cijeli dan). S `pocetno` isti prozor služi za uređivanje i brisanje
 * (vrsta se tada ne mijenja). Zatvara se povlačenjem vrha prema dolje.
 */
export function UnosPlana({
  danas,
  sada,
  pocetno,
  onSpremi,
  onObrisi,
  onZatvori,
}: {
  danas: Datum;
  /** Trenutni sat 'HH:MM', za prijedlog sata Događaja. */
  sada: string;
  pocetno?: NovaStavkaPlana;
  onSpremi: (nova: NovaStavkaPlana) => Promise<void>;
  /** Samo pri uređivanju: briše Obavezu ili Događaj (nakon potvrde). */
  onObrisi?: () => Promise<void>;
  onZatvori: () => void;
}) {
  const [vrsta, setVrsta] = useState<VrstaPlana>(pocetno?.vrsta ?? 'Obaveza');
  const [naziv, setNaziv] = useState(pocetno?.naziv ?? '');
  const pocetniDan = pocetno ? (pocetno.vrsta === 'Obaveza' ? pocetno.rok : pocetno.dan) : danas;
  const [izbor, setIzbor] = useState<IzborDana>(izborZaDan(pocetniDan, danas));
  const [datum, setDatum] = useState<Datum>(pocetniDan ?? dodajDane(danas, 7));
  const [sat, setSat] = useState(pocetno?.vrsta === 'Događaj' ? (pocetno.sat ?? '') : sljedeciPuniSat(sada));
  const [cijeliDan, setCijeliDan] = useState(pocetno?.vrsta === 'Događaj' && pocetno.sat === undefined);
  const [greska, setGreska] = useState<string | null>(null);
  const { pomak, hvatiste } = usePovlacenje('dolje', onZatvori);

  const dogadaj = vrsta === 'Događaj';
  // Događaj uvijek ima dan, pa „Bez roka“ ima samo Obaveza.
  const izbori: IzborDana[] = dogadaj ? ['Danas', 'Sutra', 'Datum'] : ['Danas', 'Sutra', 'Datum', 'Bez roka'];
  const odabraniIzbor = dogadaj && izbor === 'Bez roka' ? 'Danas' : izbor;
  const dan: Record<IzborDana, Datum | undefined> = {
    Danas: danas,
    Sutra: dodajDane(danas, 1),
    Datum: datum || undefined,
    'Bez roka': undefined,
  };
  const spremno =
    naziv.trim() !== '' && (odabraniIzbor !== 'Datum' || datum !== '') && (!dogadaj || cijeliDan || sat !== '');

  async function spremi() {
    if (!spremno) return;
    try {
      await onSpremi(
        dogadaj
          ? { vrsta, naziv, dan: dan[odabraniIzbor]!, sat: cijeliDan ? undefined : sat }
          : { vrsta, naziv, rok: dan[odabraniIzbor] },
      );
    } catch (e) {
      setGreska(e instanceof GreskaJezgre ? e.message : 'Spremanje nije uspjelo. Pokušaj ponovo.');
    }
  }

  return (
    <div className="pozadina">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="unos-plana-naslov"
        className="list"
        style={pomak ? { transform: `translateY(${pomak}px)`, transition: 'none' } : undefined}
        onKeyDown={(e) => e.key === 'Escape' && onZatvori()}
      >
        <div className="vrh" {...hvatiste}>
          <span className="rucica" aria-hidden="true" />
          <span id="unos-plana-naslov" className="naslov-lista">
            {pocetno ? NASLOV[vrsta].uredi : NASLOV[vrsta].novo}
          </span>
        </div>

        {!pocetno && (
          <div role="radiogroup" aria-label="Vrsta" className="novcanici vrste vrste-plana">
            {VRSTE_PLANA.map((v) => (
              <button key={v} type="button" role="radio" aria-checked={v === vrsta} onClick={() => setVrsta(v)}>
                {v}
              </button>
            ))}
          </div>
        )}

        <input
          className="polje-opis polje-naziv"
          aria-label="Naziv"
          placeholder={dogadaj ? 'Što se događa?' : 'Što treba napraviti?'}
          value={naziv}
          maxLength={dogadaj ? NAJDULJI_NAZIV_DOGADAJA : NAJDULJI_NAZIV_OBAVEZE}
          autoComplete="off"
          autoFocus={!pocetno}
          enterKeyHint="done"
          onChange={(e) => setNaziv(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && spremi()}
        />

        {dogadaj && (
          <div className="cipovi" aria-label="Prijedlozi">
            {PRIJEDLOZI_DOGADAJA.map((p) => (
              <button key={p} type="button" className="cip" onClick={() => setNaziv(p)}>
                {p}
              </button>
            ))}
          </div>
        )}

        <div role="radiogroup" aria-label={dogadaj ? 'Dan' : 'Rok'} className={`novcanici dani-${izbori.length}`}>
          {izbori.map((r) => (
            <button key={r} type="button" role="radio" aria-checked={r === odabraniIzbor} onClick={() => setIzbor(r)}>
              {r}
            </button>
          ))}
        </div>
        {odabraniIzbor === 'Datum' && (
          <input
            type="date"
            className="polje-opis polje-datum"
            aria-label={dogadaj ? 'Datum Događaja' : 'Datum roka'}
            min={pocetno ? undefined : danas}
            value={datum}
            onChange={(e) => setDatum(e.target.value)}
          />
        )}

        {dogadaj && (
          <div className="sat-unosa">
            <input
              type="time"
              className="polje-opis"
              aria-label="Sat"
              value={sat}
              disabled={cijeliDan}
              onChange={(e) => setSat(e.target.value)}
            />
            <label className="cijeli-dan-izbor">
              <input type="checkbox" checked={cijeliDan} onChange={(e) => setCijeliDan(e.target.checked)} />
              Cijeli dan
            </label>
          </div>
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
          <Brisanje
            sto={dogadaj ? 'Obriši Događaj' : 'Obriši Obavezu'}
            pitanje={dogadaj ? 'Obrisati ovaj Događaj?' : 'Obrisati ovu Obavezu?'}
            onObrisi={onObrisi}
            onGreska={setGreska}
          />
        )}
      </div>
    </div>
  );
}
