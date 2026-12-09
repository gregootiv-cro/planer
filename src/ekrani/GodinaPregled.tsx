import type { Godina } from '../jezgra';
import { kratkiMjesec, nazivMjeseca } from './datum';
import { prikaziIznos } from './iznos';
import { PotrosnjaPoKategorijama } from './MjesecPregled';

/** Godina u Financijama: potrošnja i Štednja po Plaćnim mjesecima (u mjesecu u kojem počinju), ukupno i po Kategorijama. */
export function FinancijeGodine({ godina: { financije: f } }: { godina: Godina }) {
  const najvise = Math.max(...f.mjeseci.map((m) => m.potroseno), 1);
  return (
    <div className="mjesec-financija">
      <p className="sitno">Svaki Plaćni mjesec broji se u mjesecu u kojem počinje.</p>
      <ul className="po-danima po-mjesecima" aria-label="Po Plaćnim mjesecima">
        {f.mjeseci.map((m) => (
          <li
            key={m.mjesec}
            aria-label={
              m.placnih
                ? `${nazivMjeseca(`${m.mjesec}-01`)} potrošeno ${prikaziIznos(m.potroseno)}, Štednja ${prikaziIznos(m.stednja)}`
                : `${nazivMjeseca(`${m.mjesec}-01`)} bez Plaćnog mjeseca`
            }
          >
            <span className="dan-kratko">{kratkiMjesec(m.mjesec)}</span>
            <span className="traka-dana" aria-hidden="true">
              <span style={{ width: `${(m.potroseno / najvise) * 100}%` }} />
            </span>
            <b className="broj">{m.placnih ? prikaziIznos(m.potroseno) : '—'}</b>
            <span className="sitno stednja-mjeseca">{m.stednja ? `Štednja ${prikaziIznos(m.stednja)}` : ''}</span>
          </li>
        ))}
      </ul>
      <p className="ukupno-godine" aria-label="Ukupno">
        Ukupno: potrošeno <b className="broj">{prikaziIznos(f.potroseno)}</b> · Štednja{' '}
        <b className="broj">{prikaziIznos(f.stednja)}</b>
      </p>
      <PotrosnjaPoKategorijama poKategorijama={f.poKategorijama} />
    </div>
  );
}

/** Godina u Planovima: Konstantnost svake praćene stavke po mjesecima (12 kućica; jača boja = više odrađeno). */
export function KonstantnostGodine({ godina }: { godina: Godina }) {
  if (godina.konstantnost.length === 0) {
    return <p className="napomena">Još ništa ne pratiš.</p>;
  }
  return (
    <ul className="konstantnost-godine" aria-label="Konstantnost po mjesecima">
      {godina.konstantnost.map((k) => (
        <li key={k.naziv} aria-label={k.naziv}>
          <span className="kategorija-naziv">{k.naziv}</span>
          <ol className="mjeseci-godine">
            {k.mjeseci.map((m, i) => {
              const mjesec = godina.financije.mjeseci[i].mjesec;
              return (
                <li
                  key={mjesec}
                  aria-label={`${nazivMjeseca(`${mjesec}-01`)} ${m ? `${m.odradeno}/${m.planirano}` : 'ništa'}`}
                  style={
                    m ? ({ '--udio': m.planirano ? m.odradeno / m.planirano : 0 } as React.CSSProperties) : undefined
                  }
                  className={m ? 'ima' : undefined}
                >
                  <span className="sitno">{kratkiMjesec(mjesec).slice(0, 1)}</span>
                  <b>{m ? m.odradeno : ''}</b>
                </li>
              );
            })}
          </ol>
        </li>
      ))}
    </ul>
  );
}
