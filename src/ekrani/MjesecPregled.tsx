import { useState } from 'react';
import {
  NOVCANICI,
  type DanKalendara,
  type FiltarStavki,
  type MjesecFinancija,
  type Novcanik,
  type StavkaKalendara,
  type StavkaZaPrikaz,
} from '../jezgra';
import { nazivStavke } from './DanasFinancije';
import { kratkiDatum } from './datum';
import { prikaziIznos } from './iznos';
import { nazivDana, satDogadaja } from './PlanoviPopis';

/** Plaćni mjesec s datumima, usporedba s prošlim i potrošnja po Kategorijama. */
export function FinancijeMjeseca({ mjesec: m }: { mjesec: MjesecFinancija }) {
  const najvise = Math.max(...m.poKategorijama.map((k) => k.iznos), 1);
  return (
    <div className="mjesec-financija">
      <p className="sitno">
        Plaćni mjesec od {kratkiDatum(m.od)} · plaća {kratkiDatum(m.ocekivanaPlaca)}
      </p>
      {m.prosli && (
        <ul className="usporedba" aria-label="Prošli Plaćni mjesec">
          <li className="sitno">
            Prošli ({kratkiDatum(m.prosli.od)}–{kratkiDatum(m.prosli.do)})
          </li>
          <li>potrošeno {prikaziIznos(m.prosli.potroseno)}</li>
          <li>prihodi {prikaziIznos(m.prosli.prihodi)}</li>
          <li>Štednja {prikaziIznos(m.prosli.stednja)}</li>
        </ul>
      )}
      {m.poKategorijama.length > 0 && (
        <ul className="po-danima po-kategorijama" aria-label="Potrošnja po Kategorijama">
          {m.poKategorijama.map(({ kategorija, iznos }) => (
            <li key={kategorija.id} aria-label={`${kategorija.naziv} ${prikaziIznos(iznos)}`}>
              <span className="naziv-kategorije">{kategorija.naziv}</span>
              <span className="traka-dana" aria-hidden="true">
                <span style={{ width: `${(iznos / najvise) * 100}%`, background: kategorija.boja }} />
              </span>
              <b className="broj">{prikaziIznos(iznos)}</b>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

const SVE = '';

/** Sve Stavke ovog Plaćnog mjeseca, s filtrom po Kategoriji i Novčaniku (samo za pogled). */
export function StavkeMjeseca({ stavke }: { stavke: (filtar: FiltarStavki) => readonly StavkaZaPrikaz[] }) {
  const [kategorija, setKategorija] = useState(SVE);
  const [novcanik, setNovcanik] = useState(SVE);
  // Ponuđene su Kategorije koje se ovaj Plaćni mjesec pojavljuju.
  const kategorije = [
    ...new Map(stavke({}).flatMap((s) => (s.vrsta === 'Prijenos' ? [] : ([[s.kategorija.id, s]] as const)))).values(),
  ].map((s) => ({ id: s.kategorija.id, naziv: nazivStavke(s) }));
  const popis = stavke({
    ...(kategorija !== SVE ? { kategorija } : {}),
    ...(novcanik !== SVE ? { novcanik: novcanik as Novcanik } : {}),
  });
  return (
    <section className="stavke-mjeseca" aria-label="Stavke Plaćnog mjeseca">
      <div className="filtri">
        <select aria-label="Kategorija" value={kategorija} onChange={(e) => setKategorija(e.target.value)}>
          <option value={SVE}>Sve Kategorije</option>
          {kategorije.map((k) => (
            <option key={k.id} value={k.id}>
              {k.naziv}
            </option>
          ))}
        </select>
        <select aria-label="Novčanik" value={novcanik} onChange={(e) => setNovcanik(e.target.value)}>
          <option value={SVE}>Svi Novčanici</option>
          {NOVCANICI.map((n) => (
            <option key={n}>{n}</option>
          ))}
        </select>
      </div>
      {popis.length === 0 ? (
        <p className="napomena">Nema Stavki.</p>
      ) : (
        <ul aria-label="Stavke">
          {popis.map((s) => (
            <li key={s.id}>
              <span className="sitno">{kratkiDatum(s.kada.slice(0, 10))}</span>
              <span className="naziv-stavke">
                {nazivStavke(s)}
                {s.vrsta !== 'Prijenos' && s.uskladivanje && <span className="sitno"> · Usklađivanje</span>}
              </span>
              <b className="broj">
                {s.vrsta === 'Trošak' ? '−' : s.vrsta === 'Prihod' ? '+' : ''}
                {prikaziIznos(s.iznos)}
              </b>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

const DANI_ZAGLAVLJA = ['pon', 'uto', 'sri', 'čet', 'pet', 'sub', 'ned'];

/** Kalendar kalendarskog Mjeseca: točka za svaku stavku dana; dodir na dan pokazuje njegove stavke. */
export function KalendarMjeseca({ dani, danas }: { dani: readonly DanKalendara[]; danas: string }) {
  const [odabran, setOdabran] = useState(danas);
  const prazno = (new Date(`${dani[0].dan}T00:00:00Z`).getUTCDay() + 6) % 7; // dani prije 1. u prvom tjednu
  const dan = dani.find((d) => d.dan === odabran) ?? dani[0];
  return (
    <div className="kalendar">
      <div className="mreza-kalendara" role="group" aria-label="Kalendar">
        {DANI_ZAGLAVLJA.map((d) => (
          <span key={d} className="sitno" aria-hidden="true">
            {d}
          </span>
        ))}
        {Array.from({ length: prazno }, (_, i) => (
          <span key={`p${i}`} />
        ))}
        {dani.map((d) => (
          <button
            key={d.dan}
            type="button"
            className={d.dan === danas ? 'danas' : undefined}
            aria-pressed={d.dan === dan.dan}
            aria-label={`${kratkiDatum(d.dan)}${d.stavke.length ? `, ${d.stavke.length}` : ''}`}
            onClick={() => setOdabran(d.dan)}
          >
            <span className="broj">{Number(d.dan.slice(8))}</span>
            <span className="tockice" aria-hidden="true">
              {d.stavke.slice(0, 3).map((s, i) => (
                <i key={i} className={`tockica ${klasaTockice(s)}`} />
              ))}
            </span>
          </button>
        ))}
      </div>
      <h4 className="dan-rasporeda">{nazivDana(dan.dan)}</h4>
      {dan.stavke.length === 0 ? (
        <p className="napomena">Ništa.</p>
      ) : (
        <ul className="stavke-dana" aria-label={nazivDana(dan.dan)}>
          {dan.stavke.map((s) => (
            <li key={kljuc(s)}>
              <span className="sat">{oznaka(s)}</span>
              {naziv(s)}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function klasaTockice(s: StavkaKalendara): string {
  return s.vrsta === 'Događaj' ? 'dogadaj' : s.vrsta === 'Obaveza' ? 'obaveza' : 'racun';
}

function kljuc(s: StavkaKalendara): string {
  if (s.vrsta === 'Događaj') return `d-${s.dogadaj.id}`;
  return s.vrsta === 'Obaveza' ? `o-${s.obaveza.id}` : `r-${s.racun.id}`;
}

/** Sat Događaja; ✓, ! ili ○ za Obavezu; „Račun“ za Račun. */
function oznaka(s: StavkaKalendara): string {
  if (s.vrsta === 'Događaj') return satDogadaja(s.dogadaj);
  if (s.vrsta === 'Račun') return s.racun.placeno ? '✓ Račun' : 'Račun';
  return s.obaveza.gotova ? '✓' : s.obaveza.kasni ? '!' : '○';
}

function naziv(s: StavkaKalendara): string {
  if (s.vrsta === 'Događaj') return s.dogadaj.naziv;
  if (s.vrsta === 'Račun') return `${s.racun.naziv} ${prikaziIznos(s.racun.iznos)}`;
  return s.obaveza.naziv;
}
