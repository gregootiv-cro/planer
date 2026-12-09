import {
  dodajDane,
  KATEGORIJA_UPISANOG_PRIHODA,
  type Datum,
  type DanasFinancije as Upit,
  type Kategorija,
  type NoviPrijenos,
  type StavkaZaPrikaz,
} from '../jezgra';
import { danUTjednu, kratkiDatum, sat } from './datum';
import { prikaziIznos } from './iznos';

/** Financije jednog dana (zadano danas): vremenska crta Troškova, Prihoda i Prijenosa i ukupno potrošeno.
 *  Strelicama se ide na ranije dane (najranije do dana prvog pokretanja), da se i starija Stavka može urediti. */
export function DanasFinancije({
  dan,
  danas,
  najraniji,
  stavkeDana,
  onDan,
  onUredi,
}: {
  dan: Datum;
  danas: Datum;
  /** Dan prvog pokretanja; ranije se ne ide. */
  najraniji?: Datum;
  stavkeDana: Upit;
  onDan: (dan: Datum) => void;
  onUredi: (id: string) => void;
}) {
  const jeDanas = dan === danas;
  const naziv = jeDanas ? 'Danas' : dan === dodajDane(danas, -1) ? 'Jučer' : `${danUTjednu(dan)} ${kratkiDatum(dan)}`;
  return (
    <>
      <h2 className="podnaslov">
        <span className="dan-financija">
          <button
            type="button"
            className="strelica-dana"
            aria-label="Prethodni dan"
            disabled={najraniji !== undefined && dan <= najraniji}
            onClick={() => onDan(dodajDane(dan, -1))}
          >
            ‹
          </button>
          <span>{naziv}</span>
          {!jeDanas && (
            <button
              type="button"
              className="strelica-dana"
              aria-label="Sljedeći dan"
              onClick={() => onDan(dodajDane(dan, 1))}
            >
              ›
            </button>
          )}
        </span>
        <span className="broj">potrošeno {prikaziIznos(stavkeDana.potroseno)}</span>
      </h2>
      {stavkeDana.stavke.length === 0 ? (
        <p className="napomena">{jeDanas ? 'Danas još ništa nije upisano.' : 'Taj dan ništa nije upisano.'}</p>
      ) : (
        <ul aria-label={jeDanas ? 'Današnje Stavke' : `Stavke: ${naziv}`} className="crta">
          {stavkeDana.stavke.map((s) => (
            <RedCrte key={s.id} stavka={s} onUredi={() => onUredi(s.id)} />
          ))}
        </ul>
      )}
    </>
  );
}

/** „Tekući → Štedni“ */
function smjerPrijenosa({ iz, u }: Pick<NoviPrijenos, 'iz' | 'u'>): string {
  return `${iz} → ${u}`;
}

/** Predznak iznosa i CSS klasa reda za svaku vrstu Stavke. */
const IZGLED = {
  Trošak: { predznak: '−', klasa: 'vrsta-trosak' },
  Prihod: { predznak: '+', klasa: 'vrsta-prihod' },
  Prijenos: { predznak: '', klasa: 'vrsta-prijenos' },
} as const;

/** „−“ za Trošak, „+“ za Prihod, ništa za Prijenos. */
export const predznak = (vrsta: keyof typeof IZGLED) => IZGLED[vrsta].predznak;

/** Kako se Stavka zove na crti i u porukama: Kategorija Troška, „Prihod“ (ili Plaća), smjer Prijenosa. */
export function nazivStavke(
  s: Pick<NoviPrijenos, 'vrsta' | 'iz' | 'u'> | { vrsta: 'Trošak' | 'Prihod'; kategorija: Kategorija },
): string {
  if (s.vrsta === 'Prijenos') return smjerPrijenosa(s);
  if (s.vrsta === 'Prihod' && s.kategorija.id === KATEGORIJA_UPISANOG_PRIHODA) return 'Prihod';
  return s.kategorija.naziv;
}

/** Jedan red: Trošak s −iznosom, Prihod s +iznosom, Prijenos „Tekući → Štedni“ bez predznaka. */
function RedCrte({ stavka: s, onUredi }: { stavka: StavkaZaPrikaz; onUredi: () => void }) {
  const naziv = nazivStavke(s);
  const boja = s.vrsta === 'Prijenos' ? undefined : s.kategorija.boja;
  const podnaslov = [s.vrsta === 'Prijenos' ? s.stednja && 'Štednja' : s.uskladivanje && 'Usklađivanje', s.opis]
    .filter(Boolean)
    .join(' · ');
  const { predznak, klasa } = IZGLED[s.vrsta];
  return (
    <li className={klasa} style={{ '--c': boja } as React.CSSProperties}>
      {/* Dodir na Stavku otvara uređivanje. */}
      <button type="button" className="red-crte" onClick={onUredi}>
        <span className="sat broj">{sat(s.kada)}</span>
        <span className="kategorija-naziv">
          {naziv}
          {podnaslov && <span className="opis-stavke">{podnaslov}</span>}
        </span>
        <b className="broj">
          {predznak}
          {prikaziIznos(s.iznos)}
        </b>
      </button>
    </li>
  );
}
