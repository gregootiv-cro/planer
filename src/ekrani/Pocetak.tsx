import { useState, type FormEvent } from 'react';
import { NOVCANICI, type Novcanik, type Pocetak as PodaciPocetka } from '../jezgra';
import { procitajIznos } from './iznos';

/** Prvo pokretanje: Početno stanje svakog Novčanika i postavke plaće. */
export function Pocetak({ onZapocni }: { onZapocni: (pocetak: PodaciPocetka) => void }) {
  const [greska, setGreska] = useState<string | null>(null);

  function predaj(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const polja = new FormData(e.currentTarget);
    const tekst = (ime: string) => String(polja.get(ime) ?? '');

    const pocetnaStanja = {} as Record<Novcanik, number>;
    for (const n of NOVCANICI) {
      const iznos = procitajIznos(tekst(n));
      if (iznos === null) return setGreska(`Iznos za ${n} nije ispravan.`);
      pocetnaStanja[n] = iznos;
    }
    const iznosPlace = procitajIznos(tekst('placa'));
    if (!iznosPlace) return setGreska('Upiši iznos plaće.');
    const dan = Number(tekst('dan'));
    if (!Number.isInteger(dan) || dan < 1 || dan > 31) return setGreska('Dan plaće mora biti od 1 do 31.');

    onZapocni({ pocetnaStanja, placa: { iznos: iznosPlace, dan } });
  }

  return (
    <main className="ekran">
      <h1>Za početak</h1>
      <form aria-label="Početak" className="obrazac" onSubmit={predaj} noValidate>
        <fieldset>
          <legend>Početno stanje</legend>
          <p className="napomena">Koliko sada imaš u svakom Novčaniku.</p>
          {NOVCANICI.map((n) => (
            <label key={n}>
              <span>{n}</span>
              <input name={n} inputMode="decimal" placeholder="0" autoComplete="off" />
              <span className="valuta">€</span>
            </label>
          ))}
        </fieldset>
        <fieldset>
          <legend>Plaća</legend>
          <label>
            <span>Iznos plaće</span>
            <input name="placa" inputMode="decimal" placeholder="0" autoComplete="off" />
            <span className="valuta">€</span>
          </label>
          <label>
            <span>Dan u mjesecu kad stiže</span>
            <input name="dan" inputMode="numeric" placeholder="15" autoComplete="off" />
            <span className="valuta" />
          </label>
        </fieldset>
        {greska && (
          <p role="alert" className="greska">
            {greska}
          </p>
        )}
        <button type="submit" className="glavni">
          Započni
        </button>
      </form>
    </main>
  );
}
