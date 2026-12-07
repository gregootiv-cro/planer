import type { DanasNovac as Upit, TrosakZaPrikaz } from '../jezgra';
import { sat } from './datum';
import { prikaziIznos } from './iznos';

/** Novac na ekranu Danas: vremenska crta današnjih Troškova i ukupno potrošeno. */
export function DanasNovac({ danas, onUredi }: { danas: Upit; onUredi: (t: TrosakZaPrikaz) => void }) {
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
            <li key={t.id} style={{ '--c': t.kategorija.boja } as React.CSSProperties}>
              {/* Dodir na Trošak otvara uređivanje. */}
              <button type="button" className="red-crte" onClick={() => onUredi(t)}>
                <span className="sat broj">{sat(t.kada)}</span>
                <span className="kategorija-naziv">
                  {t.kategorija.naziv}
                  {t.opis && <span className="opis-stavke">{t.opis}</span>}
                </span>
                <b className="broj">−{prikaziIznos(t.iznos)}</b>
              </button>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
