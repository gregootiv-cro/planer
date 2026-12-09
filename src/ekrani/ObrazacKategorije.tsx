import { useState } from 'react';
import {
  GreskaJezgre,
  smijeSePreimenovati,
  NAJDULJI_NAZIV_KATEGORIJE,
  type Kategorija,
  type NovaKategorija,
} from '../jezgra';

/** Boje koje se nude za Kategoriju. */
const BOJE = [
  { naziv: 'Ljubičasta', boja: '#ae3ec9' },
  { naziv: 'Plava', boja: '#1c7ed6' },
  { naziv: 'Tirkizna', boja: '#0ca678' },
  { naziv: 'Zelena', boja: '#37b24d' },
  { naziv: 'Žuta', boja: '#f59f00' },
  { naziv: 'Narančasta', boja: '#f76707' },
  { naziv: 'Crvena', boja: '#e03131' },
  { naziv: 'Smeđa', boja: '#8d6e63' },
] as const;

/** Mali obrazac unutar brzog unosa: naziv i boja nove Kategorije, ili postojeće (`uredjena`) koja se uređuje. */
export function ObrazacKategorije({
  uredjena,
  onSpremi,
  onOdustani,
}: {
  uredjena?: Kategorija;
  onSpremi: (kategorija: NovaKategorija) => Promise<void>;
  onOdustani: () => void;
}) {
  const [naziv, setNaziv] = useState(uredjena?.naziv ?? '');
  const [boja, setBoja] = useState<string>(uredjena?.boja ?? BOJE[0].boja);
  const [greska, setGreska] = useState<string | null>(null);
  // Sadašnja boja Kategorije nudi se i kad nije među ponuđenima.
  const boje =
    uredjena && !BOJE.some((b) => b.boja === uredjena.boja)
      ? [{ naziv: 'Sadašnja', boja: uredjena.boja }, ...BOJE]
      : BOJE;
  const natpis = uredjena ? 'Naziv Kategorije' : 'Naziv nove Kategorije';

  async function spremi() {
    try {
      await onSpremi({ naziv, boja });
    } catch (e) {
      setGreska(e instanceof GreskaJezgre ? e.message : 'Spremanje nije uspjelo. Pokušaj ponovo.');
    }
  }

  return (
    <div className="nova-kategorija">
      <input
        className="polje-opis"
        aria-label={natpis}
        placeholder={natpis}
        value={naziv}
        readOnly={uredjena !== undefined && !smijeSePreimenovati(uredjena.id)}
        maxLength={NAJDULJI_NAZIV_KATEGORIJE}
        autoComplete="off"
        autoFocus={!uredjena}
        onChange={(e) => setNaziv(e.target.value)}
      />
      <div role="radiogroup" aria-label="Boja" className="boje">
        {boje.map((b) => (
          <button
            key={b.boja}
            type="button"
            role="radio"
            aria-label={b.naziv}
            aria-checked={b.boja === boja}
            style={{ background: b.boja }}
            onClick={() => setBoja(b.boja)}
          />
        ))}
      </div>
      {greska && (
        <p role="alert" className="greska">
          {greska}
        </p>
      )}
      <div className="gumbi">
        <button
          type="button"
          className="poveznica"
          aria-label={uredjena ? 'Odustani od uređivanja Kategorije' : 'Odustani od nove Kategorije'}
          onClick={onOdustani}
        >
          Odustani
        </button>
        <button type="button" className="sporedni" onClick={spremi}>
          {uredjena ? 'Spremi Kategoriju' : 'Dodaj Kategoriju'}
        </button>
      </div>
    </div>
  );
}
