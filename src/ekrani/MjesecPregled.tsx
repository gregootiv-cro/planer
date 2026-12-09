import { useState } from 'react';
import {
  NOVCANICI,
  type Datum,
  type DanKalendara,
  type Iznos,
  type Kategorija,
  type KategorijaStavke,
  type FiltarStavki,
  type MjesecFinancija,
  type Novcanik,
  type StavkaKalendara,
  type StavkaZaPrikaz,
} from '../jezgra';
import { nazivStavke, predznak } from './DanasFinancije';
import { kratkiDatum } from './datum';
import { prikaziIznos } from './iznos';
import { nazivDana, satDogadaja } from './PlanoviPopis';

/** Plaćni mjesec s datumima, usporedba s prošlim i potrošnja po Kategorijama. */
export function FinancijeMjeseca({ mjesec: m }: { mjesec: MjesecFinancija }) {
  return (
    <div className="mjesec-financija">
      <p className="sitno">
        Plaćni mjesec {kratkiDatum(m.od)}–{kratkiDatum(m.do)} · plaća {kratkiDatum(m.ocekivanaPlaca)}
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
      <PotrosnjaPoKategorijama poKategorijama={m.poKategorijama} />
    </div>
  );
}

/** Troškovi po Kategorijama, od najveće: traka u boji Kategorije (uz naziv, pa boja nije jedini znak) i iznos. */
export function PotrosnjaPoKategorijama({
  poKategorijama,
}: {
  poKategorijama: readonly { readonly kategorija: Kategorija; readonly iznos: Iznos }[];
}) {
  if (poKategorijama.length === 0) return null;
  const najvise = Math.max(...poKategorijama.map((k) => k.iznos), 1);
  return (
    <ul className="po-danima po-kategorijama" aria-label="Potrošnja po Kategorijama">
      {poKategorijama.map(({ kategorija, iznos }) => (
        <li key={kategorija.id} aria-label={`${kategorija.naziv} ${prikaziIznos(iznos)}`}>
          <span className="naziv-kategorije">{kategorija.naziv}</span>
          <span className="traka-dana" aria-hidden="true">
            <span style={{ width: `${(iznos / najvise) * 100}%`, background: kategorija.boja }} />
          </span>
          <b className="broj">{prikaziIznos(iznos)}</b>
        </li>
      ))}
    </ul>
  );
}

const SVE = '';

/** Sve Stavke ovog Plaćnog mjeseca, s filtrom po Kategoriji i Novčaniku (samo za pogled). */
export function StavkeMjeseca({
  stavke,
  kategorije,
}: {
  stavke: (filtar: FiltarStavki) => readonly StavkaZaPrikaz[];
  kategorije: readonly KategorijaStavke[];
}) {
  const [kategorija, setKategorija] = useState(SVE);
  const [novcanik, setNovcanik] = useState<Novcanik | typeof SVE>(SVE);
  const popis = stavke({
    ...(kategorija !== SVE ? { kategorija } : {}),
    ...(novcanik !== SVE ? { novcanik } : {}),
  });
  return (
    <section className="stavke-mjeseca" aria-label="Stavke Plaćnog mjeseca">
      <div className="filtri">
        <select aria-label="Kategorija" value={kategorija} onChange={(e) => setKategorija(e.target.value)}>
          <option value={SVE}>Sve Kategorije</option>
          {kategorije.map((k) => (
            <option key={k.kategorija.id} value={k.kategorija.id}>
              {nazivStavke(k)}
            </option>
          ))}
        </select>
        <select
          aria-label="Novčanik"
          value={novcanik}
          onChange={(e) => setNovcanik(NOVCANICI.find((n) => n === e.target.value) ?? SVE)}
        >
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
                {predznak(s.vrsta)}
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
export function KalendarMjeseca({ dani, danas }: { dani: readonly DanKalendara[]; danas: Datum }) {
  const [odabran, setOdabran] = useState(danas);
  const prazno = dani[0].danUTjednu - 1; // dani prije 1. u prvom tjednu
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
                <i key={i} className={`tockica ${prikaz(s).tockica}`} />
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
          {dan.stavke.map(prikaz).map((p) => (
            <li key={p.kljuc}>
              <span className="sat">{p.oznaka}</span>
              {p.naziv}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Kako se stavka kalendara prikazuje: ključ, vrsta točkice, oznaka (sat, ✓ ! ○ ili „Račun“) i naziv. */
function prikaz(s: StavkaKalendara): { kljuc: string; tockica: string; oznaka: string; naziv: string } {
  switch (s.vrsta) {
    case 'Događaj':
      return { kljuc: `d-${s.dogadaj.id}`, tockica: 'dogadaj', oznaka: satDogadaja(s.dogadaj), naziv: s.dogadaj.naziv };
    case 'Obaveza': {
      const o = s.obaveza;
      return { kljuc: `o-${o.id}`, tockica: 'obaveza', oznaka: o.gotova ? '✓' : o.kasni ? '!' : '○', naziv: o.naziv };
    }
    case 'Račun': {
      const r = s.racun;
      return {
        kljuc: `r-${r.id}`,
        tockica: 'racun',
        oznaka: r.placeno ? '✓ Račun' : 'Račun',
        naziv: `${r.naziv} ${prikaziIznos(r.iznos)}`,
      };
    }
  }
}
