import { useState, type ReactNode } from 'react';
import {
  datumTrenutka,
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
import { IzborPonavljanja, OznakaPonavljanja, praviloIzOdabira, usePonavljanje } from './IzborPonavljanja';
import { kratkiDatum, nazivMjeseca } from './datum';
import { prikaziIznos, tekstIznosa } from './iznos';
import { iznosIzTeksta, PoljeIznosa } from './PoljeIznosa';
import { Prozor } from './Prozor';

/**
 * Popis Računa: za platiti (po roku, s „Plati“), plaćeni od prošle plaće (s „Poništi“) i, na dodir,
 * ranije plaćeni po mjesecima (samo za pogledati i urediti).
 */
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
  const { zaPlatiti, placeni, ranijePlaceni } = racuni;
  const [ranijeRasirene, setRanijeRasirene] = useState(false);
  return (
    <Prozor naslov="Računi" onZatvori={onZatvori}>
      {zaPlatiti.length + placeni.length + ranijePlaceni.length === 0 && <p className="napomena">Još nema Računa.</p>}
      {zaPlatiti.length > 0 && (
        <section className="obaveze">
          <h2 className="podnaslov">Za platiti</h2>
          <ul aria-label="Za platiti">
            {zaPlatiti.map((r) => (
              <li key={r.id} className={r.kasni ? 'obaveza racun kasni-obaveza' : 'obaveza racun'}>
                <button type="button" className="obaveza-red" onClick={() => onUredi(r)}>
                  <span className="naziv-obaveze">
                    {r.naziv}
                    <OznakaPonavljanja stavka={r} />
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
              <PlaceniRacun key={r.id} racun={r} onUredi={onUredi}>
                <button
                  type="button"
                  className="mali-gumb tihi"
                  aria-label={`Poništi plaćanje ${r.naziv}`}
                  onClick={() => onPonistiPlacanje(r)}
                >
                  Poništi
                </button>
              </PlaceniRacun>
            ))}
          </ul>
        </section>
      )}
      {ranijePlaceni.length > 0 && (
        <section className="obaveze" aria-label="Ranije plaćeni">
          <button
            type="button"
            className="podnaslov rasklopi"
            aria-expanded={ranijeRasirene}
            onClick={() => setRanijeRasirene((r) => !r)}
          >
            Ranije plaćeni
            <span aria-hidden="true">{ranijeRasirene ? '▴' : '▾'}</span>
          </button>
          {ranijeRasirene &&
            ranijePlaceni.map(({ mjesec, racuni: uMjesecu }) => (
              <ul key={mjesec} aria-label={`Plaćeno: ${nazivMjeseca(mjesec)} ${mjesec.slice(0, 4)}`}>
                <li className="mjesec-placenih">
                  {nazivMjeseca(mjesec)} {mjesec.slice(0, 4)}
                </li>
                {uMjesecu.map((r) => (
                  <PlaceniRacun key={r.id} racun={r} onUredi={onUredi} />
                ))}
              </ul>
            ))}
        </section>
      )}
      <button type="button" className="glavni" onClick={onDodaj}>
        Dodaj Račun
      </button>
    </Prozor>
  );
}

/** Red plaćenog Računa: dodir ga otvara; `children` su gumbi uz njega. */
function PlaceniRacun({
  racun: r,
  onUredi,
  children,
}: {
  racun: RacunZaPrikaz;
  onUredi: (r: RacunZaPrikaz) => void;
  children?: ReactNode;
}) {
  return (
    <li className="obaveza racun gotova-obaveza">
      <button type="button" className="obaveza-red" onClick={() => onUredi(r)}>
        <span className="naziv-obaveze">
          {r.naziv}
          <span className="opis-stavke">plaćeno {kratkiDatum(datumTrenutka(r.placeno!.kada))}</span>
        </span>
        <span className="broj">{prikaziIznos(r.placeno!.iznos)}</span>
      </button>
      {children}
    </li>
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
  const [ponavljanje, setPonavljanje] = usePonavljanje(pocetno?.ponavljanje);
  const [greska, setGreska] = useState<string | null>(null);
  const iznos = iznosIzTeksta(tekst);
  const spremno = naziv.trim() !== '' && iznos > 0 && rok !== '';

  async function spremi() {
    if (!spremno) return;
    try {
      await onSpremi({ naziv, iznos, rok, ponavljanje: praviloIzOdabira(ponavljanje, rok) });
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
      <IzborPonavljanja odabrano={ponavljanje} onChange={setPonavljanje} vrste={['Mjesečno', 'Godišnje']} />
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
