import { useState } from 'react';
import {
  GreskaJezgre,
  NAJDULJI_OPIS,
  NOVCANICI,
  type Kategorija,
  type NovaKategorija,
  type Novcanik,
  type PromjenaTroska,
} from '../jezgra';
import { procitajIznos, tekstIznosa } from './iznos';
import { ObrazacNoveKategorije } from './ObrazacNoveKategorije';
import { pritisni, TIPKE, type Tipka } from './tipkovnica';

const NAZIV_TIPKE: Partial<Record<string, string>> = { ',': 'Zarez', '⌫': 'Obriši zadnji znak' };

/**
 * Brzi unos Troška: iznos, dodir na Kategoriju, Spremi. Novčanik je Tekući dok se ne promijeni.
 * S `pocetno` isti prozor služi za uređivanje postojećeg Troška.
 */
export function BrziUnos({
  naslov,
  pocetno,
  kategorije,
  onSpremi,
  onObrisi,
  onDodajKategoriju,
  onZatvori,
}: {
  naslov: string;
  pocetno?: PromjenaTroska;
  kategorije: readonly Kategorija[];
  onSpremi: (promjena: PromjenaTroska) => Promise<void>;
  /** Samo pri uređivanju: briše Trošak (nakon potvrde). */
  onObrisi?: () => Promise<void>;
  /** Vraća id nove Kategorije. */
  onDodajKategoriju: (nova: NovaKategorija) => Promise<string>;
  onZatvori: () => void;
}) {
  const [tekst, setTekst] = useState(pocetno ? tekstIznosa(pocetno.iznos) : '');
  // Pri uređivanju prva tipka zamjenjuje stari iznos (⌫ ga ipak briše znak po znak).
  const [zamijeniIznos, setZamijeniIznos] = useState(pocetno !== undefined);

  function tipka(t: Tipka) {
    setTekst((x) => pritisni(zamijeniIznos && t !== '⌫' ? '' : x, t));
    setZamijeniIznos(false);
  }
  const [kategorija, setKategorija] = useState<string | null>(pocetno?.kategorija ?? null);
  const [novcanik, setNovcanik] = useState<Novcanik>(pocetno?.novcanik ?? 'Tekući');
  const [opis, setOpis] = useState(pocetno?.opis ?? '');
  const [greska, setGreska] = useState<string | null>(null);
  const [novaOtvorena, setNovaOtvorena] = useState(false);
  const [potvrdaBrisanja, setPotvrdaBrisanja] = useState(false);
  const [brise, setBrise] = useState(false);

  async function obrisi() {
    if (!onObrisi || brise) return; // dvostruki dodir briše samo jednom
    setBrise(true);
    try {
      await onObrisi();
    } catch {
      setBrise(false);
      setGreska('Brisanje nije uspjelo. Pokušaj ponovo.');
    }
  }

  async function dodajKategoriju(nova: NovaKategorija) {
    setKategorija(await onDodajKategoriju(nova)); // greške prikazuje obrazac
    setNovaOtvorena(false);
  }

  // „2,“ se čita kao 2 €: zarez na kraju još čeka decimale.
  const iznos = procitajIznos(tekst.replace(/,$/, '')) ?? 0;
  const spremno = iznos > 0 && kategorija !== null;

  async function spremi() {
    if (!spremno) return;
    try {
      await onSpremi({ iznos, kategorija, novcanik, opis });
    } catch (e) {
      setGreska(e instanceof GreskaJezgre ? e.message : 'Spremanje nije uspjelo. Pokušaj ponovo.');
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
            {naslov}
          </span>
          <span />
        </div>

        <output aria-label="Iznos" className={zamijeniIznos ? 'iznos broj zamjena' : 'iznos broj'}>
          {tekst || '0'} €
        </output>

        <div role="radiogroup" aria-label="Kategorija" className="cipovi">
          {kategorije.map((k) => (
            <button
              key={k.id}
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
          <ObrazacNoveKategorije onDodaj={dodajKategoriju} onOdustani={() => setNovaOtvorena(false)} />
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
            <button key={t} type="button" aria-label={NAZIV_TIPKE[t]} onClick={() => tipka(t)}>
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

        {onObrisi &&
          (potvrdaBrisanja ? (
            <div className="potvrda-brisanja">
              <span>Obrisati ovaj Trošak?</span>
              <button type="button" className="poveznica" onClick={() => setPotvrdaBrisanja(false)}>
                Ne briši
              </button>
              <button type="button" className="opasno" disabled={brise} onClick={obrisi}>
                Da, obriši
              </button>
            </div>
          ) : (
            <button type="button" className="obrisi" onClick={() => setPotvrdaBrisanja(true)}>
              Obriši Trošak
            </button>
          ))}
      </div>
    </div>
  );
}
