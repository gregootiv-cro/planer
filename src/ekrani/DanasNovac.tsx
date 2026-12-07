import type { DanasNovac as Upit, Kategorija } from '../jezgra';
import { sat } from './datum';
import { prikaziIznos } from './iznos';

/** Novac na ekranu Danas: vremenska crta današnjih Troškova i ukupno potrošeno. */
export function DanasNovac({ danas, kategorije }: { danas: Upit; kategorije: readonly Kategorija[] }) {
  const boja = (naziv: string) => kategorije.find((k) => k.naziv === naziv)?.boja;

  return (
    <>
      <h2 className="podnaslov">
        <span>Danas</span>
        <span className="broj">potrošeno {prikaziIznos(danas.potroseno)}</span>
      </h2>
      {danas.troskovi.length === 0 ? (
        <p className="napomena">Danas još nema Troškova.</p>
      ) : (
        <ul aria-label="Današnji Troškovi" className="crta">
          {danas.troskovi.map((t) => (
            <li key={t.id} style={{ '--c': boja(t.kategorija) } as React.CSSProperties}>
              <span className="sat broj">{sat(t.kada)}</span>
              <span className="opis">{t.kategorija}</span>
              <b className="broj">−{prikaziIznos(t.iznos)}</b>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
