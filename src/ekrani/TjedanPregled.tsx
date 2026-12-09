import type { ObavezaZaPrikaz, StavkaPlana, Tjedan } from '../jezgra';
import { danUTjednu } from './datum';
import { kaoStavka, nazivDana, satDogadaja } from './PlanoviPopis';
import { prikaziIznos } from './iznos';

/** Potrošnja po danima Tjedna (pon–ned): tanka traka razmjerna najvećem danu i iznos. */
export function PotrosnjaPoDanima({ tjedan }: { tjedan: Tjedan }) {
  const najvise = Math.max(...tjedan.dani.map((d) => d.potroseno), 1);
  return (
    <ul className="po-danima" aria-label="Potrošnja po danima">
      {tjedan.dani.map((d) => (
        <li key={d.dan} aria-label={`${danUTjednu(d.dan)} ${prikaziIznos(d.potroseno)}`}>
          <span className="dan-kratko">{danUTjednu(d.dan).slice(0, 3)}</span>
          <span className="traka-dana" aria-hidden="true">
            <span style={{ width: `${(d.potroseno / najvise) * 100}%` }} />
          </span>
          <b className="broj">{prikaziIznos(d.potroseno)}</b>
        </li>
      ))}
    </ul>
  );
}

/** Planovi Tjedna samo za pogled: Obaveze bez roka na vrhu, one koje kasne od prije, pa dani Tjedna. */
export function PlanoviTjedna({ tjedan }: { tjedan: Tjedan }) {
  const dani = tjedan.dani.filter((d) => d.stavke.length > 0);
  const { bezRoka, kasneOdPrije } = tjedan;
  if (bezRoka.length + kasneOdPrije.length + dani.length === 0) {
    return <p className="napomena">Ovaj Tjedan nema Obaveza ni Događaja.</p>;
  }
  return (
    <div className="planovi-tjedna">
      {bezRoka.length > 0 && <Dan naslov="Bez roka" stavke={bezRoka.map(kaoStavka)} />}
      {kasneOdPrije.length > 0 && <Dan naslov="Kasni od prije" stavke={kasneOdPrije.map(kaoStavka)} />}
      {dani.map((d) => (
        <Dan key={d.dan} naslov={nazivDana(d.dan)} stavke={d.stavke} />
      ))}
    </div>
  );
}

function Dan({ naslov, stavke }: { naslov: string; stavke: readonly StavkaPlana[] }) {
  return (
    <>
      <h4 className="dan-rasporeda">{naslov}</h4>
      <ul aria-label={naslov}>
        {stavke.map((s) =>
          s.vrsta === 'Događaj' ? (
            <li key={`d-${s.dogadaj.id}-${s.dogadaj.dan}`}>
              <span className="sat broj">{satDogadaja(s.dogadaj)}</span>
              {s.dogadaj.naziv}
            </li>
          ) : (
            <li key={`o-${s.obaveza.id}`} className={s.obaveza.kasni ? 'kasni' : undefined}>
              <span className="sat">{oznakaObaveze(s.obaveza)}</span>
              {s.obaveza.naziv}
            </li>
          ),
        )}
      </ul>
    </>
  );
}

/** ✓ gotova, ! kasni, ○ čeka. */
function oznakaObaveze(o: ObavezaZaPrikaz): string {
  if (o.gotova) return '✓';
  return o.kasni ? '!' : '○';
}
