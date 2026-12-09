import { useState } from 'react';
import {
  dodajArtikl,
  dodajDucan,
  GreskaJezgre,
  NAJDULJI_NAZIV_ARTIKLA,
  NAJDULJI_NAZIV_DUCANA,
  obrisiArtikl,
  obrisiDucan,
  obrisiKupljeno,
  oznaciKupljeno,
  shoppingLista,
  vratiDucan,
  type PodaciJezgre,
} from '../jezgra';
import { Brisanje } from './Brisanje';
import type { Izvrsi } from './izvrsi';
import type { Poruka } from './poruka';

/**
 * Oblačić Shopping liste u Planovima: zatvoren pokazuje koliko još treba kupiti i gdje;
 * dodir na vrh ga raširi u Dućane s Artiklima (kvačica za kupljeno) i ponovo skupi.
 */
export function ShoppingLista({
  podaci,
  izvrsi,
  onPoruka,
}: {
  podaci: PodaciJezgre;
  izvrsi: Izvrsi;
  onPoruka: (p: Poruka) => void;
}) {
  const { ducani, zaKupiti } = shoppingLista(podaci);
  const [rasiren, setRasiren] = useState(false);
  const poDucanima = ducani
    .map((d) => ({ naziv: d.naziv, broj: d.artikli.filter((a) => !a.kupljeno).length }))
    .filter((d) => d.broj > 0);
  const [greska, setGreska] = useState<string | null>(null);
  const imaKupljenih = ducani.some((d) => d.artikli.some((a) => a.kupljeno));

  /** Izvrši naredbu; poruku Jezgre pokaže ispod liste. Vraća je li uspjelo. */
  async function napravi(naredba: (p: PodaciJezgre) => PodaciJezgre): Promise<boolean> {
    setGreska(null);
    try {
      await izvrsi(naredba);
      return true;
    } catch (e) {
      setGreska(e instanceof GreskaJezgre ? e.message : 'Spremanje nije uspjelo. Pokušaj ponovo.');
      return false;
    }
  }

  return (
    <section className="oblacic-shopping" aria-label="Shopping lista">
      <button type="button" className="vrh-oblacica" aria-expanded={rasiren} onClick={() => setRasiren((r) => !r)}>
        <span className="naslov-oblacica">Shopping lista</span>
        <span className="sitno">
          {zaKupiti === 0
            ? 'Ništa za kupiti.'
            : `${zaKupiti} za kupiti · ${poDucanima.map((d) => `${d.naziv} ${d.broj}`).join(' · ')}`}
        </span>
      </button>
      {rasiren && sadrzajListe()}
    </section>
  );

  /** Dućani, Artikli i polja za upis (obična funkcija, ne komponenta, da polja ne izgube upisano). */
  function sadrzajListe() {
    return (
      <div className="sadrzaj-oblacica">
        {ducani.map((d) => (
          <section key={d.id} className="ducan" aria-label={d.naziv}>
            <h3 className="naslov-odjeljka">{d.naziv}</h3>
            <ul className="artikli">
              {d.artikli.map((a) => (
                <li key={a.id} className={a.kupljeno ? 'kupljeno' : undefined}>
                  <label>
                    <input
                      type="checkbox"
                      checked={a.kupljeno}
                      onChange={(e) => napravi((p) => oznaciKupljeno(p, a.id, e.target.checked))}
                    />
                    <span>{a.naziv}</span>
                  </label>
                  <button
                    type="button"
                    className="makni"
                    aria-label={`Obriši ${a.naziv}`}
                    onClick={() => napravi((p) => obrisiArtikl(p, a.id))}
                  >
                    ×
                  </button>
                </li>
              ))}
            </ul>
            <Upis
              natpis={`Dodaj u ${d.naziv}`}
              najdulji={NAJDULJI_NAZIV_ARTIKLA}
              onDodaj={(naziv) => napravi((p) => dodajArtikl(p, d.id, naziv))}
            />
            <Brisanje
              sto={`Obriši Dućan ${d.naziv}`}
              pitanje={`Obrisati ${d.naziv} sa svim stvarima?`}
              onObrisi={async () => {
                const spremljen = podaci.ducani!.find((x) => x.id === d.id)!;
                const mjesto = podaci.ducani!.indexOf(spremljen);
                await izvrsi((p) => obrisiDucan(p, d.id));
                onPoruka({
                  tekst: `Obrisano: ${d.naziv}`,
                  ponisti: () => izvrsi((p) => vratiDucan(p, spremljen, mjesto)),
                });
              }}
              onGreska={setGreska}
            />
          </section>
        ))}

        <section className="ducan novi-ducan">
          <Upis
            natpis="Novi Dućan"
            najdulji={NAJDULJI_NAZIV_DUCANA}
            onDodaj={(naziv) => napravi((p) => dodajDucan(p, naziv))}
          />
        </section>

        {imaKupljenih && (
          <button type="button" className="sporedni makni-kupljeno" onClick={() => napravi(obrisiKupljeno)}>
            Makni kupljeno
          </button>
        )}
        {greska && (
          <p role="alert" className="greska">
            {greska}
          </p>
        )}
      </div>
    );
  }
}

/** Polje s gumbom Dodaj (i tipkom Enter). */
function Upis({
  natpis,
  najdulji,
  onDodaj,
}: {
  natpis: string;
  najdulji: number;
  onDodaj: (tekst: string) => Promise<boolean>;
}) {
  const [tekst, setTekst] = useState('');
  return (
    <form
      className="upis"
      onSubmit={async (e) => {
        e.preventDefault();
        // Polje se prazni odmah, da se može upisivati dalje; ako dodavanje ne uspije, tekst se vraća.
        const upisano = tekst;
        setTekst('');
        if (!(await onDodaj(upisano))) setTekst(upisano);
      }}
    >
      <input
        className="polje-opis"
        aria-label={natpis}
        placeholder={natpis}
        value={tekst}
        maxLength={najdulji}
        autoComplete="off"
        enterKeyHint="done"
        onChange={(e) => setTekst(e.target.value)}
      />
      <button type="submit" className="sporedni" aria-label={natpis}>
        Dodaj
      </button>
    </form>
  );
}
