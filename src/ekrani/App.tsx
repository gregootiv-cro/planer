import { useEffect, useState } from 'react';
import {
  danasNovac,
  dodajKategoriju,
  dodajTrosak,
  jePostavljeno,
  kategorijaPoNazivu,
  kategorijeTroskova,
  noviPodaci,
  slobodno,
  zapocni,
  urediTrosak,
  type PodaciJezgre,
  type PromjenaTroska,
  type TrosakZaPrikaz,
} from '../jezgra';
import type { Spremiste } from '../spremiste';
import { BlokSlobodno } from './BlokSlobodno';
import { BrziUnos } from './BrziUnos';
import { DanasNovac } from './DanasNovac';
import { danasnjiDatum, trenutniTrenutak } from './datum';
import { prikaziIznos } from './iznos';
import { Pocetak } from './Pocetak';

const EKRANI = ['Danas', 'Tjedan', 'Mjesec', 'Godina'] as const;
type Ekran = (typeof EKRANI)[number];

const STRANE = ['Plan', 'Novac'] as const;
type Strana = (typeof STRANE)[number];

export function App({ spremiste }: { spremiste: Spremiste }) {
  const [podaci, setPodaci] = useState<PodaciJezgre | null>(null);

  useEffect(() => {
    let aktivno = true;
    spremiste.ucitaj().then((ucitano) => aktivno && setPodaci(ucitano ?? noviPodaci()));
    return () => {
      aktivno = false;
    };
  }, [spremiste]);

  if (!podaci) return null;

  /** Izvrši naredbu Jezgre, spremi rezultat i prikaži ga. Greške Jezgre idu pozivatelju. */
  const izvrsi = async (naredba: (p: PodaciJezgre) => PodaciJezgre) => {
    const novi = naredba(podaci);
    await spremiste.spremi(novi);
    setPodaci(novi);
    return novi;
  };

  if (!jePostavljeno(podaci)) {
    return <Pocetak onZapocni={(prvo) => izvrsi((p) => zapocni(p, prvo))} />;
  }

  return <Glavno podaci={podaci} izvrsi={izvrsi} />;
}

function Glavno({
  podaci,
  izvrsi,
}: {
  podaci: PodaciJezgre;
  izvrsi: (naredba: (p: PodaciJezgre) => PodaciJezgre) => Promise<PodaciJezgre>;
}) {
  const [ekran, setEkran] = useState<Ekran>('Danas');
  // Odabrana strana ostaje ista kad se promijeni ekran.
  const [strana, setStrana] = useState<Strana>('Plan');
  /** Brzi unos: zatvoren, za novi Trošak ili za uređivanje postojećeg. */
  const [brziUnos, setBrziUnos] = useState<null | 'novi' | TrosakZaPrikaz>(null);
  const [poruka, setPoruka] = useState<string | null>(null);
  const danas = danasnjiDatum();
  const kategorije = kategorijeTroskova(podaci);
  const nacin = brziUnos && nacinBrzogUnosa(brziUnos);

  useEffect(() => {
    if (!poruka) return;
    const t = setTimeout(() => setPoruka(null), 2500);
    return () => clearTimeout(t);
  }, [poruka]);

  return (
    <>
      <main className="ekran">
        <h1>{ekran}</h1>
        <BlokSlobodno slobodno={slobodno(podaci, danas)} />
        <PrekidacStrane strana={strana} onPromjena={setStrana} />
        <section
          role="tabpanel"
          id={`strana-${strana}`}
          aria-labelledby={`prekidac-${strana}`}
          className="sadrzaj"
        >
          {ekran === 'Danas' && strana === 'Novac' && (
            <DanasNovac
              danas={danasNovac(podaci, danas)}
              onUredi={(t) => {
                setPoruka(null);
                setBrziUnos(t);
              }}
            />
          )}
        </section>
      </main>
      {strana === 'Novac' && (
        <button
          type="button"
          className="plus"
          aria-label="Dodaj Trošak"
          onClick={() => {
            setPoruka(null);
            setBrziUnos('novi');
          }}
        >
          +
        </button>
      )}
      <DonjaTraka ekran={ekran} onPromjena={setEkran} />
      {nacin && (
        <BrziUnos
          key={nacin.key}
          naslov={nacin.naslov}
          pocetno={nacin.pocetno}
          kategorije={kategorije}
          onZatvori={() => setBrziUnos(null)}
          onDodajKategoriju={async (nova) => {
            const novi = await izvrsi((p) => dodajKategoriju(p, nova));
            return kategorijaPoNazivu(novi, nova.naziv)!.id;
          }}
          onSpremi={async (promjena) => {
            await izvrsi(nacin.naredba(promjena));
            setBrziUnos(null);
            const naziv = kategorije.find((k) => k.id === promjena.kategorija)?.naziv;
            setPoruka(`Spremljeno: ${naziv} ${prikaziIznos(promjena.iznos)}`);
          }}
        />
      )}
      {poruka && (
        <div role="status" className="poruka">
          {poruka}
        </div>
      )}
    </>
  );
}

/** Novi Trošak ili uređivanje postojećeg: naslov, početne vrijednosti i naredba koju Spremi šalje. */
function nacinBrzogUnosa(brziUnos: 'novi' | TrosakZaPrikaz) {
  if (brziUnos === 'novi') {
    return {
      key: 'novi',
      naslov: 'Novi Trošak',
      pocetno: undefined,
      naredba: (promjena: PromjenaTroska) => (p: PodaciJezgre) =>
        dodajTrosak(p, { ...promjena, kada: trenutniTrenutak() }),
    };
  }
  const { id, iznos, kategorija, novcanik, opis } = brziUnos;
  return {
    key: id,
    naslov: 'Uredi Trošak',
    pocetno: { iznos, kategorija: kategorija.id, novcanik, opis },
    naredba: (promjena: PromjenaTroska) => (p: PodaciJezgre) => urediTrosak(p, id, promjena),
  };
}

function PrekidacStrane({ strana, onPromjena }: { strana: Strana; onPromjena: (s: Strana) => void }) {
  return (
    <div role="tablist" aria-label="Plan ili Novac" className="prekidac">
      {STRANE.map((s) => (
        <button
          key={s}
          type="button"
          role="tab"
          id={`prekidac-${s}`}
          aria-selected={s === strana}
          aria-controls={s === strana ? `strana-${s}` : undefined}
          className={s === strana ? 'odabrano' : undefined}
          onClick={() => onPromjena(s)}
        >
          {s}
        </button>
      ))}
    </div>
  );
}

function DonjaTraka({ ekran, onPromjena }: { ekran: Ekran; onPromjena: (e: Ekran) => void }) {
  return (
    <nav aria-label="Ekrani" className="traka">
      <div>
        {EKRANI.map((e) => (
          <button
            key={e}
            type="button"
            aria-current={e === ekran ? 'page' : undefined}
            onClick={() => onPromjena(e)}
          >
            <i aria-hidden="true" />
            {e}
          </button>
        ))}
      </div>
    </nav>
  );
}
