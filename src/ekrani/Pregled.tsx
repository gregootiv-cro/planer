import { useState } from 'react';
import {
  RAZDOBLJA,
  type Konstantnost,
  type PregledFinancija,
  type PregledPlanova,
  type Razdoblje,
  type Tjedan,
  type MjesecFinancija,
  type FiltarStavki,
  type StavkaZaPrikaz,
  type DanKalendara,
  type Datum,
  type Godina,
} from '../jezgra';
import { FinancijeGodine, KonstantnostGodine } from './GodinaPregled';
import { FinancijeMjeseca, KalendarMjeseca, StavkeMjeseca } from './MjesecPregled';
import { PotrosnjaPoDanima, PlanoviTjedna } from './TjedanPregled';
import { KonstantnostPopis, type OznaciIshod } from './Konstantnost';
import { prikaziIznos } from './iznos';
import { usePovlacenje } from './povlacenje';

/**
 * Pregled: crni list s cik-cak rubom koji zatvoren viri na dnu Glavnog ekrana samo s natpisom „pregled“.
 * Dodir ili povlačenje prema gore izvlači ga preko cijelog ekrana (cijeli list prati prst);
 * povlačenje vrha prema dolje (ili „otiv“) ga spušta natrag.
 */
export function Pregled({
  otvoren,
  onOtvori,
  onZatvori,
  ...sadrzaj
}: {
  otvoren: boolean;
  onOtvori: () => void;
  onZatvori: () => void;
} & PodaciPregleda) {
  const gore = usePovlacenje('gore', onOtvori);
  const dolje = usePovlacenje('dolje', onZatvori);
  const pomak = otvoren ? dolje.pomak : gore.pomak;
  // Zatvoren list stoji ispod ekrana tako da viri samo traka; prst ga pomiče od tog mjesta.
  const polozaj = otvoren ? `${pomak}px` : `calc(100% - var(--visina-trake-s-rubom) + ${pomak}px)`;

  return (
    <div className={pomak ? 'list-pregleda vuce' : 'list-pregleda'} style={{ transform: `translateY(${polozaj})` }}>
      {!otvoren && (
        <button type="button" className="traka-pregleda" aria-expanded="false" onClick={onOtvori} {...gore.hvatiste}>
          pregled
        </button>
      )}
      {/* Sadržaj se crta tek kad list izlazi, pa iz zatvorene trake ništa ne proviruje. */}
      {(otvoren || pomak !== 0) && <SadrzajPregleda {...sadrzaj} onZatvori={onZatvori} hvatiste={dolje.hvatiste} />}
    </div>
  );
}

interface PodaciPregleda {
  financije: (razdoblje: Razdoblje) => PregledFinancija;
  planovi: (razdoblje: Razdoblje) => PregledPlanova;
  /** Tjedan od ponedjeljka: kad je odabrano Razdoblje Tjedan, raspored i potrošnja po danima. */
  tjedan: Tjedan;
  /** Konstantnost je uvijek za kalendarski Mjesec, bez obzira na odabrano Razdoblje. */
  konstantnost: readonly Konstantnost[];
  /** Kad je odabran Mjesec: Plaćni mjesec u Financijama, kalendarski u Planovima. */
  mjesec: {
    financije: MjesecFinancija;
    stavke: (filtar: FiltarStavki) => readonly StavkaZaPrikaz[];
    kalendar: readonly DanKalendara[];
  };
  /** Kad je odabrana Godina. */
  godina: Godina;
  danas: Datum;
  /** Naziv kalendarskog Mjeseca, npr. „prosinac“. */
  nazivMjeseca: string;
  onIshod: OznaciIshod;
}

function SadrzajPregleda({
  financije,
  planovi,
  tjedan,
  konstantnost,
  mjesec,
  godina,
  danas,
  nazivMjeseca,
  onIshod,
  onZatvori,
  hvatiste,
}: PodaciPregleda & {
  onZatvori: () => void;
  hvatiste: ReturnType<typeof usePovlacenje>['hvatiste'];
}) {
  const [razdoblje, setRazdoblje] = useState<Razdoblje>('Danas');
  const f = financije(razdoblje);
  const p = planovi(razdoblje);
  const brojke: [string, number][] = [
    ['Slobodno do plaće', f.slobodno],
    ['potrošeno', f.potroseno],
    ['prihodi', f.prihodi],
    ['Štednja', f.stednja],
  ];
  return (
    <section className="pregled" aria-labelledby="naslov-pregleda">
      {/* Za vrh se Pregled hvata i povlači prema dolje. */}
      <header className="zaglavlje vrh-pregleda" {...hvatiste}>
        <h1 id="naslov-pregleda">Pregled</h1>
        <button type="button" className="ime-aplikacije" onClick={onZatvori}>
          otiv
        </button>
      </header>

      <div role="radiogroup" aria-label="Razdoblje" className="novcanici razdoblja">
        {RAZDOBLJA.map((r) => (
          <button key={r} type="button" role="radio" aria-checked={r === razdoblje} onClick={() => setRazdoblje(r)}>
            {r}
          </button>
        ))}
      </div>

      <h2 id="pregled-financije" className="blok-pregleda">
        <i className="tocka-financije" aria-hidden="true" />
        Financije
      </h2>
      <ul aria-labelledby="pregled-financije" className="brojke">
        {brojke.map(([naziv, iznos]) => (
          <li key={naziv}>
            <b className="broj">{prikaziIznos(iznos)}</b>
            <span>{naziv}</span>
          </li>
        ))}
      </ul>
      {razdoblje === 'Tjedan' && <PotrosnjaPoDanima tjedan={tjedan} />}
      {razdoblje === 'Godina' && <FinancijeGodine godina={godina} />}
      {razdoblje === 'Mjesec' && (
        <>
          <FinancijeMjeseca mjesec={mjesec.financije} />
          <StavkeMjeseca stavke={mjesec.stavke} kategorije={mjesec.financije.kategorije} />
        </>
      )}

      <h2 id="pregled-planovi" className="blok-pregleda">
        <i className="tocka-planovi" aria-hidden="true" />
        Planovi
      </h2>
      <ul aria-labelledby="pregled-planovi" className="brojke">
        <li>
          <b className="broj">{p.gotovo}</b>
          <span>Obaveze gotove</span>
        </li>
        <li>
          <b className="broj">{p.kasni}</b>
          <span>kasni</span>
        </li>
      </ul>
      {razdoblje === 'Tjedan' && <PlanoviTjedna tjedan={tjedan} />}
      {razdoblje === 'Godina' && <KonstantnostGodine godina={godina} />}
      {razdoblje === 'Mjesec' && <KalendarMjeseca dani={mjesec.kalendar} danas={danas} />}

      <h3 className="podnaslov">Konstantnost · {nazivMjeseca}</h3>
      <KonstantnostPopis stavke={konstantnost} onIshod={onIshod} />
    </section>
  );
}
