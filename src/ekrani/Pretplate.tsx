import { useState } from 'react';
import {
  GreskaJezgre,
  NAJDULJI_NAZIV_PRETPLATE,
  PONAVLJANJA_PRETPLATE,
  type Datum,
  type NovaPretplata,
  type Pretplata,
  type PretplatePopis,
} from '../jezgra';
import { Brisanje } from './Brisanje';
import { prikaziIznos, tekstIznosa } from './iznos';
import { Prozor } from './Prozor';
import { iznosIzTeksta, PoljeIznosa } from './PoljeIznosa';

/** „svaki mjesec 5.“ ili „godišnje 3. 4.“ */
export function kadaPretplata(p: NovaPretplata): string {
  return p.ponavljanje === 'Mjesečno' ? `svaki mjesec ${p.dan}.` : `godišnje ${p.dan}. ${p.mjesec}.`;
}

/** Popis Pretplata sa zbrojem mjesečnih i godišnjih. */
export function PopisPretplata({
  pretplate,
  onDodaj,
  onUredi,
  onZatvori,
}: {
  pretplate: PretplatePopis;
  onDodaj: () => void;
  onUredi: (p: Pretplata) => void;
  onZatvori: () => void;
}) {
  const { popis, mjesecno, godisnje } = pretplate;
  return (
    <Prozor naslov="Pretplate" onZatvori={onZatvori}>
      {popis.length === 0 ? (
        <p className="napomena">Još nema Pretplata.</p>
      ) : (
        <>
          <p className="zbroj-pretplata">
            <span>
              Mjesečno <b className="broj">{prikaziIznos(mjesecno)}</b>
            </span>
            {godisnje > 0 && (
              <span>
                Godišnje <b className="broj">{prikaziIznos(godisnje)}</b>
              </span>
            )}
          </p>
          <ul aria-label="Pretplate" className="obaveze-popis">
            {popis.map((p) => (
              <li key={p.id} className="obaveza racun">
                <button type="button" className="obaveza-red" onClick={() => onUredi(p)}>
                  <span className="naziv-obaveze">
                    {p.naziv}
                    <span className="opis-stavke">{kadaPretplata(p)}</span>
                  </span>
                  <span className="broj">{prikaziIznos(p.iznos)}</span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
      <p className="napomena sitno">Kad potvrdiš plaću, Pretplate će se same upisati kao Trošak (uskoro).</p>
      <button type="button" className="glavni" onClick={onDodaj}>
        Dodaj Pretplatu
      </button>
    </Prozor>
  );
}

/** Nova Pretplata ili uređivanje: naziv, iznos, mjesečno (dan u mjesecu) ili godišnje (datum). */
export function UnosPretplate({
  danas,
  pocetno,
  onSpremi,
  onObrisi,
  onZatvori,
}: {
  danas: Datum;
  pocetno?: NovaPretplata;
  onSpremi: (p: NovaPretplata) => Promise<void>;
  onObrisi?: () => Promise<void>;
  onZatvori: () => void;
}) {
  const [naziv, setNaziv] = useState(pocetno?.naziv ?? '');
  const [tekst, setTekst] = useState(pocetno ? tekstIznosa(pocetno.iznos) : '');
  const [ponavljanje, setPonavljanje] = useState<NovaPretplata['ponavljanje']>(pocetno?.ponavljanje ?? 'Mjesečno');
  const [dan, setDan] = useState(String(pocetno?.dan ?? Number(danas.slice(8, 10))));
  // Godišnja: dan i mjesec iz datuma (godina se ne pamti).
  const [datum, setDatum] = useState<Datum>(
    pocetno?.ponavljanje === 'Godišnje'
      ? `${danas.slice(0, 4)}-${String(pocetno.mjesec).padStart(2, '0')}-${String(pocetno.dan).padStart(2, '0')}`
      : danas,
  );
  const [greska, setGreska] = useState<string | null>(null);
  const iznos = iznosIzTeksta(tekst);
  const nova: NovaPretplata =
    ponavljanje === 'Mjesečno'
      ? { naziv, iznos, ponavljanje, dan: Number(dan) }
      : { naziv, iznos, ponavljanje, dan: Number(datum.slice(8, 10)), mjesec: Number(datum.slice(5, 7)) };
  const spremno = naziv.trim() !== '' && iznos > 0 && (ponavljanje === 'Mjesečno' ? dan !== '' : datum !== '');

  async function spremi() {
    if (!spremno) return;
    try {
      await onSpremi(nova);
    } catch (e) {
      setGreska(e instanceof GreskaJezgre ? e.message : 'Spremanje nije uspjelo. Pokušaj ponovo.');
    }
  }

  return (
    <Prozor naslov={pocetno ? 'Uredi Pretplatu' : 'Nova Pretplata'} onZatvori={onZatvori}>
      <input
        className="polje-opis"
        aria-label="Naziv"
        placeholder="Mobitel, streaming, teretana…"
        value={naziv}
        maxLength={NAJDULJI_NAZIV_PRETPLATE}
        autoComplete="off"
        autoFocus={!pocetno}
        onChange={(e) => setNaziv(e.target.value)}
      />
      <PoljeIznosa tekst={tekst} onChange={setTekst} onEnter={spremi} />
      <div role="radiogroup" aria-label="Ponavljanje" className="novcanici vrste-plana">
        {PONAVLJANJA_PRETPLATE.map((p) => (
          <button key={p} type="button" role="radio" aria-checked={p === ponavljanje} onClick={() => setPonavljanje(p)}>
            {p}
          </button>
        ))}
      </div>
      {ponavljanje === 'Mjesečno' ? (
        <label className="oznaka-polja">
          Dan u mjesecu
          <input
            className="polje-opis broj"
            aria-label="Dan u mjesecu"
            inputMode="numeric"
            value={dan}
            onChange={(e) => /^\d{0,2}$/.test(e.target.value) && setDan(e.target.value)}
          />
        </label>
      ) : (
        <label className="oznaka-polja">
          Datum
          <input
            type="date"
            className="polje-opis"
            aria-label="Datum"
            value={datum}
            onChange={(e) => setDatum(e.target.value)}
          />
        </label>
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
        <Brisanje sto="Obriši Pretplatu" pitanje="Obrisati ovu Pretplatu?" onObrisi={onObrisi} onGreska={setGreska} />
      )}
    </Prozor>
  );
}
