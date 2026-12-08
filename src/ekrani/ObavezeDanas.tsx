import type { ObavezaZaPrikaz, PlanoviDanas } from '../jezgra';
import { kratkiDatum } from './datum';

/** Planovi bez ijedne Obaveze (i, od #7, Događaja). */
const PLANOVI_PRAZNI = 'Još nema Obaveza ni Događaja.';

/** Obaveze u otvorenim Planovima: Za napraviti (s onima koje kasne), Bez roka i Kasnije. */
export function ObavezeDanas({
  planovi,
  onKvacica,
  onUredi,
}: {
  planovi: PlanoviDanas;
  onKvacica: (o: ObavezaZaPrikaz) => void;
  onUredi: (o: ObavezaZaPrikaz) => void;
}) {
  const { zaNapraviti, bezRoka, kasnije } = planovi;
  if (zaNapraviti.length + bezRoka.length + kasnije.length === 0) {
    return <p className="napomena">{PLANOVI_PRAZNI}</p>;
  }
  return (
    <>
      <Popis naslov="Za napraviti" obaveze={zaNapraviti} onKvacica={onKvacica} onUredi={onUredi} />
      <Popis naslov="Bez roka" obaveze={bezRoka} onKvacica={onKvacica} onUredi={onUredi} />
      <Popis naslov="Kasnije" obaveze={kasnije} onKvacica={onKvacica} onUredi={onUredi} sRokom />
    </>
  );
}

function Popis({
  naslov,
  obaveze,
  onKvacica,
  onUredi,
  sRokom = false,
}: {
  naslov: string;
  obaveze: readonly ObavezaZaPrikaz[];
  onKvacica: (o: ObavezaZaPrikaz) => void;
  onUredi: (o: ObavezaZaPrikaz) => void;
  /** Kasnije: uz svaku piše rok. */
  sRokom?: boolean;
}) {
  if (obaveze.length === 0) return null;
  return (
    <section className="obaveze">
      <h2 className="podnaslov">{naslov}</h2>
      <ul aria-label={naslov}>
        {obaveze.map((o) => (
          <li
            key={o.id}
            className={['obaveza', o.kasni && 'kasni-obaveza', o.gotova && 'gotova-obaveza'].filter(Boolean).join(' ')}
          >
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
            <button type="button" className="obaveza-red" onClick={() => onUredi(o)}>
              <span className="naziv-obaveze">{o.naziv}</span>
              {o.kasni && <span className="kasni">kasni · {kratkiDatum(o.rok!)}</span>}
              {sRokom && o.rok && <span className="rok broj">{kratkiDatum(o.rok)}</span>}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
