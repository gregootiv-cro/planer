import type { Slobodno } from '../jezgra';
import { dana, kratkiDatum } from './datum';
import { prikaziIznos } from './iznos';

export function BlokSlobodno({ slobodno }: { slobodno: Slobodno }) {
  const { iznos, poDanu, daniDoPlace, datumPlace, proteklo, placaKasni } = slobodno;
  const kadaPlaca = placaKasni
    ? `plaća kasni (${kratkiDatum(datumPlace)})`
    : daniDoPlace === 0
      ? 'plaća stiže danas'
      : `plaća za ${dana(daniDoPlace)} (${kratkiDatum(datumPlace)})`;

  return (
    <section className="slobodno" aria-labelledby="slobodno-naslov">
      <div id="slobodno-naslov" className="naslov">
        Slobodno do plaće
      </div>
      <div className="veliki broj">{prikaziIznos(iznos)}</div>
      <div className="traka-place" aria-hidden="true">
        <b style={{ width: `${Math.round(proteklo * 100)}%` }} />
      </div>
      <div className="ispod">
        <span>{kadaPlaca}</span>
        <span className="broj">≈ {prikaziIznos(poDanu)}/dan</span>
      </div>
    </section>
  );
}
