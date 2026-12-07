import { useState } from 'react';
import { NAJDULJI_NAZIV_KATEGORIJE, type NovaKategorija as Nova } from '../jezgra';

/** Boje koje se nude za novu Kategoriju. */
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

/** Mali obrazac unutar brzog unosa: naziv i boja nove Kategorije. */
export function NovaKategorija({ onDodaj, onOdustani }: { onDodaj: (nova: Nova) => void; onOdustani: () => void }) {
  const [naziv, setNaziv] = useState('');
  const [boja, setBoja] = useState<string>(BOJE[0].boja);

  return (
    <div className="nova-kategorija">
      <input
        className="polje-opis"
        aria-label="Naziv nove Kategorije"
        placeholder="Naziv nove Kategorije"
        value={naziv}
        maxLength={NAJDULJI_NAZIV_KATEGORIJE}
        autoComplete="off"
        autoFocus
        onChange={(e) => setNaziv(e.target.value)}
      />
      <div role="radiogroup" aria-label="Boja" className="boje">
        {BOJE.map((b) => (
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
      <div className="gumbi">
        <button type="button" className="poveznica" aria-label="Odustani od nove Kategorije" onClick={onOdustani}>
          Odustani
        </button>
        <button type="button" className="sporedni" onClick={() => onDodaj({ naziv, boja })}>
          Dodaj Kategoriju
        </button>
      </div>
    </div>
  );
}
