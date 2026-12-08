import { useState } from 'react';
import { RAZDOBLJA, type PregledFinancija, type Razdoblje } from '../jezgra';
import { PLANOVI_PRAZNI } from './GlavniEkran';
import { prikaziIznos } from './iznos';
import { usePovlacenje } from './povlacenje';

/**
 * Pregled: crna traka s cik-cak rubom na dnu Glavnog ekrana. Zatvorena pokazuje samo „pregled“;
 * dodir ili povlačenje prema gore otvara je preko cijelog ekrana, povlačenje vrha prema dolje
 * (ili „otiv“) je zatvara.
 */
export function Pregled({
  otvoren,
  onOtvori,
  onZatvori,
  financije,
}: {
  otvoren: boolean;
  onOtvori: () => void;
  onZatvori: () => void;
  financije: (razdoblje: Razdoblje) => PregledFinancija;
}) {
  const gore = usePovlacenje('gore', onOtvori);
  const dolje = usePovlacenje('dolje', onZatvori);
  const [razdoblje, setRazdoblje] = useState<Razdoblje>('Danas');

  if (!otvoren) {
    // Sadržaj se ne crta dok je traka zatvorena, pa ništa ne proviruje.
    return (
      <button
        type="button"
        className="traka-pregleda"
        aria-expanded="false"
        style={gore.pomak ? { transform: `translateY(${gore.pomak}px)` } : undefined}
        onClick={onOtvori}
        {...gore.hvatiste}
      >
        pregled
      </button>
    );
  }

  const f = financije(razdoblje);
  const brojke: [string, number][] = [
    ['Slobodno do plaće', f.slobodno],
    ['potrošeno', f.potroseno],
    ['prihodi', f.prihodi],
    ['Štednja', f.stednja],
  ];
  return (
    <section
      className="pregled"
      aria-labelledby="naslov-pregleda"
      style={dolje.pomak ? { transform: `translateY(${dolje.pomak}px)` } : undefined}
    >
      {/* Za vrh se Pregled hvata i povlači prema dolje. */}
      <header className="zaglavlje vrh-pregleda" {...dolje.hvatiste}>
        <h1 id="naslov-pregleda">Pregled</h1>
        <button type="button" className="ime-aplikacije" onClick={onZatvori}>
          otiv
        </button>
      </header>

      <div role="radiogroup" aria-label="Razdoblje" className="novcanici razdoblja">
        {RAZDOBLJA.map((r) => (
          <button key={r} type="button" role="radio" aria-checked={r === razdoblje} onClick={() => setRazdoblje(r)}>
            {r}
          </button>
        ))}
      </div>

      <h2 id="pregled-financije" className="blok-pregleda">
        <i className="tocka-financije" aria-hidden="true" />
        Financije
      </h2>
      <ul aria-labelledby="pregled-financije" className="brojke">
        {brojke.map(([naziv, iznos]) => (
          <li key={naziv}>
            <b className="broj">{prikaziIznos(iznos)}</b>
            <span>{naziv}</span>
          </li>
        ))}
      </ul>

      <h2 className="blok-pregleda">
        <i className="tocka-planovi" aria-hidden="true" />
        Planovi
      </h2>
      <p className="napomena">{PLANOVI_PRAZNI}</p>
    </section>
  );
}
