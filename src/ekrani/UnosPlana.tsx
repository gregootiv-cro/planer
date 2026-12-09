import { useState } from 'react';
import {
  dodajDane,
  GreskaJezgre,
  NAJDULJI_NAZIV_DOGADAJA,
  NAJDULJI_NAZIV_OBAVEZE,
  VRSTE_PONAVLJANJA,
  type Datum,
  type NoviDogadaj,
  type NovaObaveza,
} from '../jezgra';
import { Brisanje } from './Brisanje';
import { IzborPonavljanja, praviloIzOdabira, usePonavljanje } from './IzborPonavljanja';
import { Prozor } from './Prozor';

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
 * prijedloge, dan i sat ili cijeli dan); oboje može biti Ponavljajuće. S `pocetno` isti prozor
 * služi za uređivanje i brisanje (vrsta se tada ne mijenja). Termin Ponavljajućeg Događaja može
 * se promijeniti ili obrisati sam ili zajedno sa svim terminima.
 */
export function UnosPlana({
  danas,
  sada,
  pocetno,
  terminPonavljajuceg = false,
  pracenaPoNazivu,
  onSpremi,
  onObrisi,
  onZatvori,
}: {
  danas: Datum;
  /** Trenutni sat 'HH:MM', za prijedlog sata Događaja. */
  sada: string;
  pocetno?: NovaStavkaPlana;
  /** Uređuje se jedan termin Ponavljajućeg Događaja: nudi „samo ovaj“ i „sve termine“. */
  terminPonavljajuceg?: boolean;
  /** Je li zadnja stavka tog naziva bila praćena: pri novom upisu prekidač se postavi sam. */
  pracenaPoNazivu: (naziv: string) => boolean;
  /** `samoOvaj`: promjena samo ovog termina Ponavljajućeg Događaja. */
  onSpremi: (nova: NovaStavkaPlana, samoOvaj: boolean) => Promise<void>;
  /** Samo pri uređivanju: briše Obavezu ili Događaj (nakon potvrde); `samoOvaj` kao kod spremanja. */
  onObrisi?: (samoOvaj: boolean) => Promise<void>;
  onZatvori: () => void;
}) {
  const [vrsta, setVrsta] = useState<VrstaPlana>(pocetno?.vrsta ?? 'Obaveza');
  const [naziv, setNaziv] = useState(pocetno?.naziv ?? '');
  const pocetniDan = pocetno ? (pocetno.vrsta === 'Obaveza' ? pocetno.rok : pocetno.dan) : danas;
  const [izbor, setIzbor] = useState<IzborDana>(izborZaDan(pocetniDan, danas));
  const [datum, setDatum] = useState<Datum>(pocetniDan ?? dodajDane(danas, 7));
  const [sat, setSat] = useState(pocetno?.vrsta === 'Događaj' ? (pocetno.sat ?? '') : sljedeciPuniSat(sada));
  const [cijeliDan, setCijeliDan] = useState(pocetno?.vrsta === 'Događaj' && pocetno.sat === undefined);
  const [ponavljanje, setPonavljanje] = usePonavljanje(pocetno?.ponavljanje);
  const [prati, setPrati] = useState(!!pocetno?.pratiKonstantnost);
  /** Kad korisnik sam dirne prekidač, naziv ga više ne mijenja. */
  const [pratiDirnut, setPratiDirnut] = useState(!!pocetno);
  const [greska, setGreska] = useState<string | null>(null);

  function promijeniNaziv(novi: string) {
    setNaziv(novi);
    if (!pratiDirnut) setPrati(pracenaPoNazivu(novi));
  }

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

  const odabraniDan = dan[odabraniIzbor];
  const pravilo = odabraniDan ? praviloIzOdabira(ponavljanje, odabraniDan) : undefined;

  async function spremi(samoOvaj = false) {
    if (!spremno) return;
    try {
      await onSpremi(
        dogadaj
          ? {
              vrsta,
              naziv,
              dan: odabraniDan!,
              sat: cijeliDan ? undefined : sat,
              ponavljanje: pravilo,
              pratiKonstantnost: prati,
            }
          : { vrsta, naziv, rok: odabraniDan, ponavljanje: pravilo, pratiKonstantnost: prati },
        samoOvaj,
      );
    } catch (e) {
      setGreska(e instanceof GreskaJezgre ? e.message : 'Spremanje nije uspjelo. Pokušaj ponovo.');
    }
  }

  return (
    <Prozor naslov={pocetno ? NASLOV[vrsta].uredi : NASLOV[vrsta].novo} onZatvori={onZatvori}>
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
        onChange={(e) => promijeniNaziv(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && !terminPonavljajuceg && spremi()}
      />

      {dogadaj && (
        <div className="cipovi" aria-label="Prijedlozi">
          {PRIJEDLOZI_DOGADAJA.map((p) => (
            <button key={p} type="button" className="cip" onClick={() => promijeniNaziv(p)}>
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

      {odabraniDan && (
        <IzborPonavljanja
          odabrano={ponavljanje}
          onChange={setPonavljanje}
          vrste={VRSTE_PONAVLJANJA}
          prvi={odabraniDan}
        />
      )}

      <label className="prekidac-red">
        Prati Konstantnost
        <input
          type="checkbox"
          role="switch"
          className="prekidac"
          checked={prati}
          onChange={(e) => {
            setPrati(e.target.checked);
            setPratiDirnut(true);
          }}
        />
      </label>

      {greska && (
        <p role="alert" className="greska">
          {greska}
        </p>
      )}
      {terminPonavljajuceg ? (
        <>
          <button type="button" className="glavni" disabled={!spremno} onClick={() => spremi(true)}>
            Spremi samo ovaj termin
          </button>
          <button type="button" className="glavni drugi" disabled={!spremno} onClick={() => spremi(false)}>
            Spremi za sve termine
          </button>
        </>
      ) : (
        <button type="button" className="glavni" disabled={!spremno} onClick={() => spremi()}>
          Spremi
        </button>
      )}
      {onObrisi && terminPonavljajuceg && (
        <>
          <Brisanje
            sto="Obriši samo ovaj termin"
            pitanje="Obrisati samo ovaj termin?"
            onObrisi={() => onObrisi(true)}
            onGreska={setGreska}
          />
          <Brisanje
            sto="Obriši sve termine"
            pitanje="Obrisati sve termine ovog Događaja?"
            onObrisi={() => onObrisi(false)}
            onGreska={setGreska}
          />
        </>
      )}
      {onObrisi && !terminPonavljajuceg && (
        <Brisanje
          sto={dogadaj ? 'Obriši Događaj' : 'Obriši Obavezu'}
          pitanje={dogadaj ? 'Obrisati ovaj Događaj?' : 'Obrisati ovu Obavezu?'}
          onObrisi={() => onObrisi(false)}
          onGreska={setGreska}
        />
      )}
    </Prozor>
  );
}
