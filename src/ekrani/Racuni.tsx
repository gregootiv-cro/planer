import { useState } from 'react';
import {
  GreskaJezgre,
  NAJDULJI_NAZIV_RACUNA,
  type Mjesec,
  type NoviRacun,
  type RacunZaPrikaz,
  type RacuniPregled,
} from '../jezgra';
import { Brisanje } from './Brisanje';
import { kratkiDatum, nazivMjeseca, pomakniMjesec } from './datum';
import { prikaziIznos, tekstIznosa } from './iznos';
import { iznosIzTeksta, PoljeIznosa } from './PoljeIznosa';
import { Prozor } from './Prozor';

/** „studeni 2026“ */
const mjesecIGodina = (m: Mjesec) => `${nazivMjeseca(m)} ${m.slice(0, 4)}`;

/**
 * Prozor Računi: gore se upisuje plaćeni Račun (vrsta, mjesec na koji se odnosi, iznos),
 * a ispod su svi Računi po mjesecima. Dodir na Račun otvara uređivanje.
 */
export function PopisRacuna({
  racuni,
  vrste,
  prosliMjesec,
  onUpisi,
  onDodajVrstu,
  onUredi,
  onZatvori,
}: {
  racuni: RacuniPregled;
  vrste: readonly string[];
  /** Mjesec koji se nudi pri upisu (računi obično stižu za prošli mjesec). */
  prosliMjesec: Mjesec;
  onUpisi: (r: NoviRacun) => Promise<void>;
  onDodajVrstu: (naziv: string) => Promise<void>;
  onUredi: (r: RacunZaPrikaz) => void;
  onZatvori: () => void;
}) {
  return (
    <Prozor naslov="Računi" onZatvori={onZatvori}>
      <ObrazacRacuna
        vrste={vrste}
        pocetno={{ mjesec: prosliMjesec }}
        gumb={(iznos) => `Upiši ${iznos > 0 ? prikaziIznos(iznos) : ''}`}
        onSpremi={onUpisi}
        onDodajVrstu={onDodajVrstu}
      />
      {racuni.poMjesecima.length === 0 ? (
        <p className="napomena">Još nema upisanih Računa.</p>
      ) : (
        racuni.poMjesecima.map(({ mjesec, ukupno, racuni: uMjesecu }) => (
          <section key={mjesec} className="obaveze">
            <h2 className="podnaslov">
              <span>{mjesecIGodina(mjesec)}</span>
              <span className="broj">{prikaziIznos(ukupno)}</span>
            </h2>
            <ul aria-label={`Računi: ${mjesecIGodina(mjesec)}`}>
              {uMjesecu.map((r) => (
                <li key={r.id} className="obaveza racun">
                  <button type="button" className="obaveza-red" onClick={() => onUredi(r)}>
                    <span className="naziv-obaveze">
                      {r.vrsta}
                      <span className="opis-stavke">plaćeno {kratkiDatum(r.kada.slice(0, 10))}</span>
                    </span>
                    <span className="broj">{prikaziIznos(r.iznos)}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))
      )}
    </Prozor>
  );
}

/** Uređivanje upisanog Računa: vrsta, mjesec i iznos; može se i obrisati. */
export function UnosRacuna({
  racun,
  vrste,
  onSpremi,
  onDodajVrstu,
  onObrisi,
  onZatvori,
}: {
  racun: RacunZaPrikaz;
  vrste: readonly string[];
  onSpremi: (r: NoviRacun) => Promise<void>;
  onDodajVrstu: (naziv: string) => Promise<void>;
  onObrisi: () => Promise<void>;
  onZatvori: () => void;
}) {
  const [greska, setGreska] = useState<string | null>(null);
  return (
    <Prozor naslov="Uredi Račun" onZatvori={onZatvori}>
      <ObrazacRacuna
        vrste={vrste}
        pocetno={racun}
        gumb={() => 'Spremi'}
        onSpremi={onSpremi}
        onDodajVrstu={onDodajVrstu}
      />
      {greska && (
        <p role="alert" className="greska">
          {greska}
        </p>
      )}
      <Brisanje sto="Obriši Račun" pitanje="Obrisati ovaj Račun?" onObrisi={onObrisi} onGreska={setGreska} />
    </Prozor>
  );
}

/** Vrsta (s „+ Nova“), mjesec (strelicama) i iznos. Kod novog upisa iznos se nakon spremanja briše. */
function ObrazacRacuna({
  vrste,
  pocetno,
  gumb,
  onSpremi,
  onDodajVrstu,
}: {
  vrste: readonly string[];
  pocetno: Partial<NoviRacun> & { mjesec: Mjesec };
  gumb: (iznos: number) => string;
  onSpremi: (r: NoviRacun) => Promise<void>;
  onDodajVrstu: (naziv: string) => Promise<void>;
}) {
  const [vrsta, setVrsta] = useState(pocetno.vrsta ?? '');
  const [mjesec, setMjesec] = useState(pocetno.mjesec);
  const [tekst, setTekst] = useState(pocetno.iznos ? tekstIznosa(pocetno.iznos) : '');
  const [nova, setNova] = useState<string | null>(null);
  const [greska, setGreska] = useState<string | null>(null);
  const iznos = iznosIzTeksta(tekst);
  const spremno = vrsta !== '' && iznos > 0;
  const javi = (e: unknown, inace: string) => setGreska(e instanceof GreskaJezgre ? e.message : inace);

  async function spremi() {
    if (!spremno) return;
    try {
      await onSpremi({ vrsta, mjesec, iznos });
      setGreska(null);
      if (pocetno.iznos === undefined) setTekst('');
    } catch (e) {
      javi(e, 'Spremanje nije uspjelo. Pokušaj ponovo.');
    }
  }

  async function dodajVrstu() {
    if (!nova?.trim()) return;
    try {
      await onDodajVrstu(nova);
      setVrsta(nova.trim().replace(/\s+/g, ' '));
      setNova(null);
      setGreska(null);
    } catch (e) {
      javi(e, 'Dodavanje nije uspjelo. Pokušaj ponovo.');
    }
  }

  return (
    <>
      <div role="radiogroup" aria-label="Vrsta Računa" className="cipovi">
        {vrste.map((v) => (
          <button
            key={v}
            type="button"
            role="radio"
            aria-checked={v === vrsta}
            className="cip"
            onClick={() => setVrsta(v)}
          >
            {v}
          </button>
        ))}
        {nova === null && (
          <button type="button" className="cip nova" onClick={() => setNova('')}>
            + Nova
          </button>
        )}
      </div>
      {nova !== null && (
        <div className="upis">
          <input
            className="polje-opis"
            aria-label="Nova vrsta Računa"
            placeholder="npr. Voda"
            value={nova}
            maxLength={NAJDULJI_NAZIV_RACUNA}
            autoComplete="off"
            autoFocus
            onChange={(e) => setNova(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && dodajVrstu()}
          />
          <button type="button" className="mali-gumb" disabled={!nova.trim()} onClick={dodajVrstu}>
            Dodaj
          </button>
          <button type="button" className="mali-gumb tihi" onClick={() => setNova(null)}>
            Odustani
          </button>
        </div>
      )}
      <div className="mjesec-racuna">
        <span className="sitno">Za mjesec</span>
        <span className="dan-financija">
          <button
            type="button"
            className="strelica-dana"
            aria-label="Prethodni mjesec"
            onClick={() => setMjesec(pomakniMjesec(mjesec, -1))}
          >
            ‹
          </button>
          <span aria-label="Mjesec Računa">{mjesecIGodina(mjesec)}</span>
          <button
            type="button"
            className="strelica-dana"
            aria-label="Sljedeći mjesec"
            onClick={() => setMjesec(pomakniMjesec(mjesec, 1))}
          >
            ›
          </button>
        </span>
      </div>
      <PoljeIznosa tekst={tekst} onChange={setTekst} onEnter={spremi} />
      {greska && (
        <p role="alert" className="greska">
          {greska}
        </p>
      )}
      <button type="button" className="glavni" disabled={!spremno} onClick={spremi}>
        {gumb(iznos)}
      </button>
    </>
  );
}
