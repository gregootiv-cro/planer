import { useState } from 'react';
import {
  dodajDane,
  GreskaJezgre,
  NAJDULJI_NAZIV_RACUNA,
  type Datum,
  type Iznos,
  type NoviRacun,
  type RacunZaPrikaz,
  type RacuniDoPlace,
} from '../jezgra';
import { Brisanje } from './Brisanje';
import { kratkiDatum } from './datum';
import { prikaziIznos, procitajIznos, tekstIznosa } from './iznos';
import { Prozor } from './Prozor';

/** Popis Računa: za platiti (po roku, s „Plati“) i plaćeni od prošle plaće (s „Poništi“). */
export function PopisRacuna({
  racuni,
  onDodaj,
  onUredi,
  onPlati,
  onPonistiPlacanje,
  onZatvori,
}: {
  racuni: RacuniDoPlace;
  onDodaj: () => void;
  onUredi: (r: RacunZaPrikaz) => void;
  onPlati: (r: RacunZaPrikaz) => void;
  onPonistiPlacanje: (r: RacunZaPrikaz) => void;
  onZatvori: () => void;
}) {
  const { zaPlatiti, placeni } = racuni;
  return (
    <Prozor naslov="Računi" onZatvori={onZatvori}>
      {zaPlatiti.length + placeni.length === 0 && <p className="napomena">Još nema Računa.</p>}
      {zaPlatiti.length > 0 && (
        <section className="obaveze">
          <h2 className="podnaslov">Za platiti</h2>
          <ul aria-label="Za platiti">
            {zaPlatiti.map((r) => (
              <li key={r.id} className={r.kasni ? 'obaveza racun kasni-obaveza' : 'obaveza racun'}>
                <button type="button" className="obaveza-red" onClick={() => onUredi(r)}>
                  <span className="naziv-obaveze">
                    {r.naziv}
                    <span className={r.kasni ? 'kasni' : 'opis-stavke'}>
                      {r.kasni ? `kasni · ${kratkiDatum(r.rok)}` : `do ${kratkiDatum(r.rok)}`}
                    </span>
                  </span>
                  <span className="broj">{prikaziIznos(r.iznos)}</span>
                </button>
                <button type="button" className="mali-gumb" aria-label={`Plati ${r.naziv}`} onClick={() => onPlati(r)}>
                  Plati
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
      {placeni.length > 0 && (
        <section className="obaveze">
          <h2 className="podnaslov">Plaćeno od plaće</h2>
          <ul aria-label="Plaćeno">
            {placeni.map((r) => (
              <li key={r.id} className="obaveza racun gotova-obaveza">
                <span className="obaveza-red">
                  <span className="naziv-obaveze">
                    {r.naziv}
                    <span className="opis-stavke">plaćeno {kratkiDatum(r.placeno!.kada.slice(0, 10))}</span>
                  </span>
                  <span className="broj">{prikaziIznos(r.placeno!.iznos)}</span>
                </span>
                <button
                  type="button"
                  className="mali-gumb tihi"
                  aria-label={`Poništi plaćanje ${r.naziv}`}
                  onClick={() => onPonistiPlacanje(r)}
                >
                  Poništi
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
      <button type="button" className="glavni" onClick={onDodaj}>
        Dodaj Račun
      </button>
    </Prozor>
  );
}

/** Novi Račun ili uređivanje postojećeg: naziv, iznos i rok. */
export function UnosRacuna({
  danas,
  pocetno,
  onSpremi,
  onObrisi,
  onZatvori,
}: {
  danas: Datum;
  pocetno?: NoviRacun;
  onSpremi: (r: NoviRacun) => Promise<void>;
  onObrisi?: () => Promise<void>;
  onZatvori: () => void;
}) {
  const [naziv, setNaziv] = useState(pocetno?.naziv ?? '');
  const [tekst, setTekst] = useState(pocetno ? tekstIznosa(pocetno.iznos) : '');
  const [rok, setRok] = useState<Datum>(pocetno?.rok ?? dodajDane(danas, 7));
  const [greska, setGreska] = useState<string | null>(null);
  const iznos = iznosIzTeksta(tekst);
  const spremno = naziv.trim() !== '' && iznos > 0 && rok !== '';

  async function spremi() {
    if (!spremno) return;
    try {
      await onSpremi({ naziv, iznos, rok });
    } catch (e) {
      setGreska(e instanceof GreskaJezgre ? e.message : 'Spremanje nije uspjelo. Pokušaj ponovo.');
    }
  }

  return (
    <Prozor naslov={pocetno ? 'Uredi Račun' : 'Novi Račun'} onZatvori={onZatvori}>
      <input
        className="polje-opis"
        aria-label="Naziv"
        placeholder="Struja, voda, vrtić…"
        value={naziv}
        maxLength={NAJDULJI_NAZIV_RACUNA}
        autoComplete="off"
        autoFocus={!pocetno}
        onChange={(e) => setNaziv(e.target.value)}
      />
      <PoljeIznosa tekst={tekst} onChange={setTekst} onEnter={spremi} />
      <label className="oznaka-polja">
        Rok
        <input
          type="date"
          className="polje-opis"
          aria-label="Rok"
          value={rok}
          onChange={(e) => setRok(e.target.value)}
        />
      </label>
      {greska && (
        <p role="alert" className="greska">
          {greska}
        </p>
      )}
      <button type="button" className="glavni" disabled={!spremno} onClick={spremi}>
        Spremi
      </button>
      {onObrisi && (
        <Brisanje sto="Obriši Račun" pitanje="Obrisati ovaj Račun?" onObrisi={onObrisi} onGreska={setGreska} />
      )}
    </Prozor>
  );
}

/** Plaćanje Računa: ponuđen je iznos Računa, a može se ispraviti. */
export function PlacanjeRacuna({
  racun,
  onPlati,
  onZatvori,
}: {
  racun: RacunZaPrikaz;
  onPlati: (iznos: Iznos) => Promise<void>;
  onZatvori: () => void;
}) {
  const [tekst, setTekst] = useState(tekstIznosa(racun.iznos));
  const [greska, setGreska] = useState<string | null>(null);
  const iznos = iznosIzTeksta(tekst);

  async function plati() {
    if (iznos <= 0) return;
    try {
      await onPlati(iznos);
    } catch (e) {
      setGreska(e instanceof GreskaJezgre ? e.message : 'Plaćanje nije uspjelo. Pokušaj ponovo.');
    }
  }

  return (
    <Prozor naslov={`Plati: ${racun.naziv}`} onZatvori={onZatvori}>
      <p className="napomena">Upisat će se kao Trošak u Kategoriji Računi, s Tekućeg.</p>
      <PoljeIznosa tekst={tekst} onChange={setTekst} onEnter={plati} autoFocus />
      {greska && (
        <p role="alert" className="greska">
          {greska}
        </p>
      )}
      <button type="button" className="glavni" disabled={iznos <= 0} onClick={plati}>
        Plati {iznos > 0 ? prikaziIznos(iznos) : ''}
      </button>
    </Prozor>
  );
}

/** Iznos u eurima, s tipkovnicom za brojeve. */
export function PoljeIznosa({
  tekst,
  onChange,
  onEnter,
  autoFocus = false,
}: {
  tekst: string;
  onChange: (tekst: string) => void;
  onEnter: () => void;
  autoFocus?: boolean;
}) {
  return (
    <div className="polje-iznosa">
      <input
        className="polje-opis broj"
        aria-label="Iznos"
        inputMode="decimal"
        placeholder="0"
        value={tekst}
        autoComplete="off"
        autoFocus={autoFocus}
        onChange={(e) => procitajIznos(e.target.value.replace(/[.,]$/, '')) !== null && onChange(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && onEnter()}
      />
      <span aria-hidden="true">€</span>
    </div>
  );
}

/** Upisani tekst iznosa u centima („12,“ dok se tek upisuje je 12 €). */
export function iznosIzTeksta(tekst: string): Iznos {
  return procitajIznos(tekst.replace(/[.,]$/, '')) ?? 0;
}
