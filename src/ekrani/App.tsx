import { useEffect, useRef, useState } from 'react';
import {
  danasNovac,
  dodajKategoriju,
  dodajStavku,
  jePostavljeno,
  kategorijaPoNazivu,
  kategorijeVrste,
  noviPodaci,
  obrisiStavku,
  slobodno,
  stavka,
  urediStavku,
  vratiStavku,
  zapocni,
  type PodaciJezgre,
  type PromjenaStavke,
} from '../jezgra';
import type { Spremiste } from '../spremiste';
import { BlokSlobodno } from './BlokSlobodno';
import { BrziUnos } from './BrziUnos';
import { DanasNovac, smjerPrijenosa } from './DanasNovac';
import { danasnjiDatum, trenutniTrenutak } from './datum';
import { prikaziIznos } from './iznos';
import { Pocetak } from './Pocetak';

const EKRANI = ['Danas', 'Tjedan', 'Mjesec', 'Godina'] as const;
type Ekran = (typeof EKRANI)[number];

const STRANE = ['Plan', 'Novac'] as const;
type Strana = (typeof STRANE)[number];

export function App({ spremiste }: { spremiste: Spremiste }) {
  const [podaci, setPodaci] = useState<PodaciJezgre | null>(null);
  // Najnoviji podaci, da naredba pokrenuta kasnije (npr. Poništi) ne radi nad starima.
  const najnoviji = useRef<PodaciJezgre | null>(null);
  najnoviji.current = podaci;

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
    const novi = naredba(najnoviji.current!);
    await spremiste.spremi(novi);
    najnoviji.current = novi;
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
  const [brziUnos, setBrziUnos] = useState<OtvoreniBrziUnos | null>(null);
  const [poruka, setPoruka] = useState<Poruka | null>(null);
  const danas = danasnjiDatum();
  const nacin = brziUnos && nacinBrzogUnosa(brziUnos, podaci);

  /** Obična poruka se makne čim se nešto otvori; poruka s Poništi ostaje svojih 5 sekundi. */
  const zatvoriPorukuBezPonisti = () => setPoruka((p) => (p?.ponisti ? p : null));
  /** Nova poruka ne istiskuje poruku s Poništi. */
  const javi = (tekst: string) => setPoruka((p) => (p?.ponisti ? p : { tekst }));
  /** „Hrana 14,50 €“, „Plaća 1.350 €“ ili „Tekući → Štedni 200 €“, za poruke. */
  const opisZaPoruku = (s: PromjenaStavke) => {
    const sto =
      s.vrsta === 'Prijenos'
        ? smjerPrijenosa(s)
        : kategorijeVrste(podaci, s.vrsta).find((k) => k.id === s.kategorija)?.naziv;
    return `${sto} ${prikaziIznos(s.iznos)}`;
  };

  useEffect(() => {
    if (!poruka) return;
    const t = setTimeout(() => setPoruka(null), poruka.ponisti ? 5000 : 2500);
    return () => clearTimeout(t);
  }, [poruka]);

  return (
    <>
      <main className="ekran">
        <div className="zaglavlje">
          <h1>{ekran}</h1>
          <span className="ime-aplikacije">otiv</span>
        </div>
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
              onUredi={(id) => {
                zatvoriPorukuBezPonisti();
                setBrziUnos({ id });
              }}
            />
          )}
        </section>
      </main>
      {strana === 'Novac' && (
        <button
          type="button"
          className="plus"
          aria-label="Dodaj u Novac"
          onClick={() => {
            zatvoriPorukuBezPonisti();
            setBrziUnos({ novi: true });
          }}
        >
          +
        </button>
      )}
      <DonjaTraka ekran={ekran} onPromjena={setEkran} />
      {nacin && (
        <BrziUnos
          key={nacin.key}
          pocetno={nacin.spremljena}
          podaci={podaci}
          onZatvori={() => setBrziUnos(null)}
          onDodajKategoriju={async (nova) => {
            const novi = await izvrsi((p) => dodajKategoriju(p, nova));
            return kategorijaPoNazivu(novi, nova.naziv)!.id;
          }}
          onSpremi={async (promjena) => {
            await izvrsi(nacin.naredba(promjena));
            setBrziUnos(null);
            javi(`Spremljeno: ${opisZaPoruku(promjena)}`);
          }}
          onObrisi={
            nacin.spremljena &&
            (async () => {
              const obrisana = nacin.spremljena!;
              await izvrsi((p) => obrisiStavku(p, obrisana.id));
              setBrziUnos(null);
              setPoruka({
                tekst: `Obrisano: ${opisZaPoruku(obrisana)}`,
                ponisti: () => izvrsi((p) => vratiStavku(p, obrisana)),
              });
            })
          }
        />
      )}
      {poruka && (
        <div role="status" className="poruka">
          {poruka.tekst}
          {poruka.ponisti && (
            <button
              type="button"
              className="ponisti"
              onClick={async () => {
                const ponisti = poruka.ponisti!;
                setPoruka(null);
                try {
                  await ponisti();
                } catch {
                  setPoruka({ tekst: 'Vraćanje nije uspjelo.' });
                }
              }}
            >
              Poništi
            </button>
          )}
        </div>
      )}
    </>
  );
}

/** Kratka poruka na dnu ekrana; uz brisanje ima i Poništi (5 sekundi). */
interface Poruka {
  readonly tekst: string;
  readonly ponisti?: () => Promise<unknown>;
}

/** Brzi unos je otvoren za novu Stavku ili za uređivanje postojeće (po id-u). */
type OtvoreniBrziUnos = { readonly novi: true } | { readonly id: string };

/** Nova Stavka ili uređivanje postojeće: početne vrijednosti i naredba koju Spremi šalje. */
function nacinBrzogUnosa(brziUnos: OtvoreniBrziUnos, podaci: PodaciJezgre) {
  if ('novi' in brziUnos) {
    return {
      key: 'novi',
      spremljena: undefined,
      naredba: (promjena: PromjenaStavke) => (p: PodaciJezgre) =>
        dodajStavku(p, { ...promjena, kada: trenutniTrenutak() }),
    };
  }
  const { id } = brziUnos;
  // Stavka točno kakva je spremljena: početne vrijednosti, brisanje i Poništi.
  const spremljena = stavka(podaci, id);
  if (!spremljena) return null; // u međuvremenu obrisana
  return {
    key: id,
    spremljena,
    naredba: (promjena: PromjenaStavke) => (p: PodaciJezgre) => urediStavku(p, id, promjena),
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
