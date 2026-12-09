import type { DanPlana, Dogadaj, ObavezaZaPrikaz, PlanoviDanas, StavkaCrte, StavkaPlana } from '../jezgra';
import { PitanjeIshoda, type OznaciIshod } from './Konstantnost';
import { danUTjednu, kratkiDatum } from './datum';
import { OznakaPonavljanja } from './IzborPonavljanja';

/** Poruka kad u Planovima nema ni Obaveza ni Događaja. */
const PORUKA_PRAZNI_PLANOVI = 'Još nema Obaveza ni Događaja.';

interface Radnje {
  onKvacica: (o: ObavezaZaPrikaz) => void;
  onUrediObavezu: (o: ObavezaZaPrikaz) => void;
  onUrediDogadaj: (d: Dogadaj) => void;
  onIshod: OznaciIshod;
}

/**
 * Otvoreni Planovi: današnja vremenska crta Događaja s oznakom „sada“, Obaveze za napraviti,
 * Obaveze bez roka, sljedeći dani i sve kasnije.
 */
export function PlanoviPopis({
  planovi,
  crta,
  shoppingLista,
  ...radnje
}: {
  planovi: PlanoviDanas;
  crta: readonly StavkaCrte[];
  /** Oblačić Shopping liste, između vremenske crte i Obaveza za napraviti. */
  shoppingLista: React.ReactNode;
} & Radnje) {
  const { zaNapraviti, bezRoka, sljedeciDani, kasnije } = planovi;
  if (crta.length + zaNapraviti.length + bezRoka.length + sljedeciDani.length + kasnije.length === 0) {
    return (
      <>
        <p className="napomena">{PORUKA_PRAZNI_PLANOVI}</p>
        {shoppingLista}
      </>
    );
  }
  return (
    <>
      <Crta crta={crta} onUredi={radnje.onUrediDogadaj} onIshod={radnje.onIshod} />
      {shoppingLista}
      <Popis naslov="Za napraviti" stavke={zaNapraviti.map(kaoStavka)} {...radnje} />
      <Popis naslov="Bez roka" stavke={bezRoka.map(kaoStavka)} {...radnje} />
      {sljedeciDani.map((d: DanPlana) => (
        <Popis key={d.dan} naslov={nazivDana(d.dan)} stavke={d.stavke} {...radnje} />
      ))}
      <Popis naslov="Kasnije" stavke={kasnije} {...radnje} sDatumom />
    </>
  );
}

/** „18:30“ ili „cijeli dan“ */
export const satDogadaja = (d: Dogadaj) => d.sat ?? 'cijeli dan';

export const kaoStavka = (obaveza: ObavezaZaPrikaz): StavkaPlana => ({ vrsta: 'Obaveza', obaveza });

/** „srijeda 9. 12.“ */
export function nazivDana(dan: string): string {
  return `${danUTjednu(dan)} ${kratkiDatum(dan)}`;
}

/** Današnji Događaji po satu, s oznakom „sada“ između prošlih i budućih. */
function Crta({
  crta,
  onUredi,
  onIshod,
}: {
  crta: readonly StavkaCrte[];
  onUredi: (d: Dogadaj) => void;
  onIshod: OznaciIshod;
}) {
  if (crta.length === 0) return null;
  return (
    <section className="obaveze">
      <h2 className="podnaslov">Danas</h2>
      <ul aria-label="Danas" className="crta">
        {crta.map((s) =>
          s.vrsta === 'sada' ? (
            <li key="sada" className="sada">
              sada
            </li>
          ) : (
            <li key={s.dogadaj.id} className="s-ishodom">
              <button type="button" className="red-crte" onClick={() => onUredi(s.dogadaj)}>
                <span className={s.dogadaj.sat ? 'sat broj' : 'sat cijeli-dan'}>{satDogadaja(s.dogadaj)}</span>
                <span className="kategorija-naziv">
                  {s.dogadaj.naziv}
                  <OznakaPonavljanja stavka={s.dogadaj} />
                </span>
              </button>
              {s.ishod && (
                <PitanjeIshoda
                  naziv={s.dogadaj.naziv}
                  ishod={s.ishod}
                  onIshod={(ishod) => onIshod(s.dogadaj.id, s.dogadaj.dan, ishod)}
                />
              )}
            </li>
          ),
        )}
      </ul>
    </section>
  );
}

function RedDogadaja({ dogadaj, datum, onUredi }: { dogadaj: Dogadaj; datum?: string; onUredi: (d: Dogadaj) => void }) {
  return (
    <li className="obaveza dogadaj">
      {/* Događaj nema kvačicu: na njenom mjestu je sat. */}
      <span className="sat-dogadaja broj">{satDogadaja(dogadaj)}</span>
      <button type="button" className="obaveza-red" onClick={() => onUredi(dogadaj)}>
        <span className="naziv-obaveze">
          {dogadaj.naziv}
          <OznakaPonavljanja stavka={dogadaj} />
        </span>
        {datum && <span className="rok broj">{datum}</span>}
      </button>
    </li>
  );
}

function RedObaveze({
  obaveza: o,
  datum,
  onKvacica,
  onUrediObavezu,
}: { obaveza: ObavezaZaPrikaz; datum?: string } & Omit<Radnje, 'onUrediDogadaj'>) {
  return (
    <li className={['obaveza', o.kasni && 'kasni-obaveza', o.gotova && 'gotova-obaveza'].filter(Boolean).join(' ')}>
      {/* Kružić je kvačica; dodir na ostatak reda otvara uređivanje. */}
      <button
        type="button"
        role="checkbox"
        aria-checked={o.gotova !== undefined}
        aria-label={o.naziv}
        className="kvacica-gumb"
        onClick={() => onKvacica(o)}
      >
        <span className="kvacica" aria-hidden="true" />
      </button>
      <button type="button" className="obaveza-red" onClick={() => onUrediObavezu(o)}>
        <span className="naziv-obaveze">
          {o.naziv}
          <OznakaPonavljanja stavka={o} />
        </span>
        {o.kasni && <span className="kasni">kasni · {kratkiDatum(o.rok!)}</span>}
        {datum && <span className="rok broj">{datum}</span>}
      </button>
    </li>
  );
}

function Popis({
  naslov,
  stavke,
  sDatumom = false,
  ...radnje
}: {
  naslov: string;
  stavke: readonly StavkaPlana[];
  /** Kasnije: uz svaku piše datum. */
  sDatumom?: boolean;
} & Radnje) {
  if (stavke.length === 0) return null;
  return (
    <section className="obaveze">
      <h2 className="podnaslov">{naslov}</h2>
      <ul aria-label={naslov}>
        {stavke.map((s) =>
          s.vrsta === 'Događaj' ? (
            <RedDogadaja
              key={s.dogadaj.id}
              dogadaj={s.dogadaj}
              datum={sDatumom ? kratkiDatum(s.dogadaj.dan) : undefined}
              onUredi={radnje.onUrediDogadaj}
            />
          ) : (
            <RedObaveze
              key={s.obaveza.id}
              obaveza={s.obaveza}
              datum={sDatumom && s.obaveza.rok ? kratkiDatum(s.obaveza.rok) : undefined}
              {...radnje}
            />
          ),
        )}
      </ul>
    </section>
  );
}
