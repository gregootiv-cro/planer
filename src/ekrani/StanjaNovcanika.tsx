import { NOVCANICI, stanje, type PodaciJezgre } from '../jezgra';
import { prikaziIznos } from './iznos';

/** Stanje svakog Novčanika (Tekući, Gotovina, Štedni), u Financijama ispod Slobodnog. */
export function StanjaNovcanika({ podaci }: { podaci: PodaciJezgre }) {
  return (
    <ul className="stanja" aria-label="Stanja Novčanika">
      {NOVCANICI.map((n) => (
        <li key={n}>
          <span className="sitno">{n}</span>
          <b className="broj">{prikaziIznos(stanje(podaci, n))}</b>
        </li>
      ))}
    </ul>
  );
}
