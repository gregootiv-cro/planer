import type { DanasFinancije as Upit, NoviPrijenos, StavkaZaPrikaz } from '../jezgra';
import { sat } from './datum';
import { prikaziIznos } from './iznos';

/** Današnje Financije: vremenska crta današnjih Troškova, Prihoda i Prijenosa i ukupno potrošeno. */
export function DanasFinancije({ danas, onUredi }: { danas: Upit; onUredi: (id: string) => void }) {
  return (
    <>
      <h2 className="podnaslov">
        <span>Danas</span>
        <span className="broj">potrošeno {prikaziIznos(danas.potroseno)}</span>
      </h2>
      {danas.stavke.length === 0 ? (
        <p className="napomena">Danas još ništa nije upisano.</p>
      ) : (
        <ul aria-label="Današnje Stavke" className="crta">
          {danas.stavke.map((s) => (
            <RedCrte key={s.id} stavka={s} onUredi={() => onUredi(s.id)} />
          ))}
        </ul>
      )}
    </>
  );
}

/** „Tekući → Štedni“ */
export function smjerPrijenosa({ iz, u }: Pick<NoviPrijenos, 'iz' | 'u'>): string {
  return `${iz} → ${u}`;
}

/** Predznak iznosa i CSS klasa reda za svaku vrstu Stavke. */
const IZGLED = {
  Trošak: { predznak: '−', klasa: 'vrsta-trosak' },
  Prihod: { predznak: '+', klasa: 'vrsta-prihod' },
  Prijenos: { predznak: '', klasa: 'vrsta-prijenos' },
} as const;

/** Jedan red: Trošak s −iznosom, Prihod s +iznosom, Prijenos „Tekući → Štedni“ bez predznaka. */
function RedCrte({ stavka: s, onUredi }: { stavka: StavkaZaPrikaz; onUredi: () => void }) {
  const naziv = s.vrsta === 'Prijenos' ? smjerPrijenosa(s) : s.kategorija.naziv;
  const boja = s.vrsta === 'Prijenos' ? undefined : s.kategorija.boja;
  const podnaslov = [s.vrsta === 'Prijenos' && s.stednja && 'Štednja', s.opis].filter(Boolean).join(' · ');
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
