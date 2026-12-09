import type { IznosKategorije } from '../jezgra';
import { prikaziIznos } from './iznos';

/** Troškovi po Kategorijama, od najveće: traka u boji Kategorije (uz naziv, pa boja nije jedini znak) i iznos. */
export function PotrosnjaPoKategorijama({ poKategorijama }: { poKategorijama: readonly IznosKategorije[] }) {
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
