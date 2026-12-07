import { useState } from 'react';
import {
  GreskaJezgre,
  NAJDULJI_OPIS,
  NOVCANICI,
  type Kategorija,
  type NovaKategorija as Nova,
  type NoviTrosak,
  type Novcanik,
} from '../jezgra';
import { trenutniTrenutak } from './datum';
import { procitajIznos } from './iznos';
import { NovaKategorija } from './NovaKategorija';
import { pritisni, TIPKE } from './tipkovnica';

const NAZIV_TIPKE: Partial<Record<string, string>> = { ',': 'Zarez', '⌫': 'Obriši' };

/** Brzi unos Troška: iznos, dodir na Kategoriju, Spremi. Novčanik je Tekući dok se ne promijeni. */
export function BrziUnos({
  kategorije,
  onSpremi,
  onDodajKategoriju,
  onZatvori,
}: {
  kategorije: readonly Kategorija[];
  onSpremi: (trosak: NoviTrosak) => Promise<void>;
  /** Vraća id nove Kategorije. */
  onDodajKategoriju: (nova: Nova) => Promise<string>;
  onZatvori: () => void;
}) {
  const [tekst, setTekst] = useState('');
  const [kategorija, setKategorija] = useState<string | null>(null);
  const [novcanik, setNovcanik] = useState<Novcanik>('Tekući');
  const [opis, setOpis] = useState('');
  const [greska, setGreska] = useState<string | null>(null);
  const [novaOtvorena, setNovaOtvorena] = useState(false);

  const porukaGreske = (e: unknown) =>
    e instanceof GreskaJezgre ? e.message : 'Spremanje nije uspjelo. Pokušaj ponovo.';

  async function dodajKategoriju(nova: Nova) {
    try {
      setKategorija(await onDodajKategoriju(nova));
      setNovaOtvorena(false);
      setGreska(null);
    } catch (e) {
      setGreska(porukaGreske(e));
    }
  }

  // „2,“ se čita kao 2 €: zarez na kraju još čeka decimale.
  const iznos = procitajIznos(tekst.replace(/,$/, '')) ?? 0;
  const spremno = iznos > 0 && kategorija !== null;

  async function spremi() {
    if (!spremno) return;
    try {
      await onSpremi({ iznos, kategorija, novcanik, kada: trenutniTrenutak(), opis });
    } catch (e) {
      setGreska(porukaGreske(e));
    }
  }

  return (
    // Zatvara se samo na Odustani, da slučajan dodir ne obriše upisani iznos.
    <div className="pozadina">
      <div role="dialog" aria-modal="true" aria-labelledby="brzi-unos-naslov" className="list">
        <div className="vrh">
          <button type="button" className="poveznica" onClick={onZatvori}>
            Odustani
          </button>
          <span id="brzi-unos-naslov" className="naslov-lista">
            Novi Trošak
          </span>
          <span />
        </div>

        <output aria-label="Iznos" className="iznos broj">
          {tekst || '0'} €
        </output>

        <div role="radiogroup" aria-label="Kategorija" className="cipovi">
          {kategorije.map((k) => (
            <button
              key={k.naziv}
              type="button"
              role="radio"
              aria-checked={k.id === kategorija}
              className="cip"
              onClick={() => setKategorija(k.id)}
            >
              <i style={{ background: k.boja }} aria-hidden="true" />
              {k.naziv}
            </button>
          ))}
          {!novaOtvorena && (
            <button type="button" className="cip nova" onClick={() => setNovaOtvorena(true)}>
              + Nova
            </button>
          )}
        </div>

        {novaOtvorena && (
          <NovaKategorija
            onDodaj={dodajKategoriju}
            onOdustani={() => {
              setNovaOtvorena(false);
              setGreska(null);
            }}
          />
        )}

        <input
          className="polje-opis"
          aria-label="Opis (nije obavezno)"
          placeholder="Opis (nije obavezno)"
          value={opis}
          maxLength={NAJDULJI_OPIS}
          autoComplete="off"
          enterKeyHint="done"
          onChange={(e) => setOpis(e.target.value)}
        />

        <div className="tipke">
          {TIPKE.map((t) => (
            <button key={t} type="button" aria-label={NAZIV_TIPKE[t]} onClick={() => setTekst((x) => pritisni(x, t))}>
              {t}
            </button>
          ))}
        </div>

        <div role="radiogroup" aria-label="Novčanik" className="novcanici">
          {NOVCANICI.map((n) => (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={n === novcanik}
              onClick={() => setNovcanik(n)}
            >
              {n}
            </button>
          ))}
        </div>

        {greska && (
          <p role="alert" className="greska">
            {greska}
          </p>
        )}
        <button type="button" className="glavni" disabled={!spremno} onClick={spremi}>
          Spremi
        </button>
      </div>
    </div>
  );
}
