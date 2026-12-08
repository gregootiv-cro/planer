import { useEffect, useRef, useState } from 'react';
import {
  danasFinancije,
  dodajKategoriju,
  dodajStavku,
  jePostavljeno,
  kategorijaPoNazivu,
  kategorijeVrste,
  noviPodaci,
  obrisiStavku,
  dodajObavezu,
  obrisiObavezu,
  urediObavezu,
  vratiObavezu,
  type Obaveza,
  oznaciGotovom,
  planoviDanas,
  pregledPlanova,
  ponistiGotovo,
  pregledFinancija,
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
import { DanasFinancije, nazivStavke } from './DanasFinancije';
import { GlavniEkran, insetKartice, OtvoreniDio, type Dio } from './GlavniEkran';
import { ObavezeDanas } from './ObavezeDanas';
import { UnosObaveze } from './UnosObaveze';
import { imeBoje, useBojaStranice } from './bojaStranice';
import { danasnjiDatum, trenutniTrenutak } from './datum';
import { prikaziIznos } from './iznos';
import { Pocetak } from './Pocetak';
import { Pregled } from './Pregled';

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
  /** Glavni ekran (null) ili Dio otvoren preko cijelog ekrana. */
  const [otvoreno, setOtvoreno] = useState<Dio | null>(null);
  /** Pregled preko Glavnog ekrana. */
  const [pregled, setPregled] = useState(false);
  useBojaStranice(pregled ? 'Pregled' : otvoreno);
  /** Dio koji se upravo zatvara: njegova boja se skuplja natrag u karticu. */
  const [zatvaranje, setZatvaranje] = useState<Dio | null>(null);
  /** Gdje je kartica otvorenog Dijela: iz nje se Dio otvara i u nju se zatvara. */
  const [odKartice, setOdKartice] = useState<string>();
  const [brziUnos, setBrziUnos] = useState<OtvoreniBrziUnos | null>(null);
  /** Prozor za Obavezu: nova ili postojeća (uređivanje). */
  const [unosObaveze, setUnosObaveze] = useState<'nova' | Obaveza | null>(null);
  const [poruka, setPoruka] = useState<Poruka | null>(null);
  const danas = danasnjiDatum();
  const nacin = brziUnos && nacinBrzogUnosa(brziUnos, podaci);

  /** Obična poruka se makne čim se nešto otvori; poruka s Poništi ostaje svojih 5 sekundi. */
  const zatvoriPorukuBezPonisti = () => setPoruka((p) => (p?.ponisti ? p : null));
  /** Nova poruka ne istiskuje poruku s Poništi. */
  const javi = (tekst: string) => setPoruka((p) => (p?.ponisti ? p : { tekst }));
  /** „Hrana 14,50 €“, „Prihod 100 €“ ili „Tekući → Štedni 200 €“, za poruke. */
  const opisZaPoruku = (s: PromjenaStavke) => {
    const sto =
      s.vrsta === 'Prijenos'
        ? nazivStavke(s)
        : nazivStavke({
            vrsta: s.vrsta,
            kategorija: kategorijeVrste(podaci, s.vrsta).find((k) => k.id === s.kategorija)!,
          });
    return `${sto} ${prikaziIznos(s.iznos)}`;
  };

  useEffect(() => {
    if (!poruka) return;
    const t = setTimeout(() => setPoruka(null), poruka.ponisti ? 5000 : 2500);
    return () => clearTimeout(t);
  }, [poruka]);

  return (
    <>
      {otvoreno === null && (
        <>
          <GlavniEkran
            slobodno={slobodno(podaci, danas)}
            potrosenoDanas={danasFinancije(podaci, danas).potroseno}
            planovi={planoviDanas(podaci, danas)}
            onOtvori={(dio, kartica) => {
              zatvoriPorukuBezPonisti();
              setOdKartice(insetKartice(kartica));
              setOtvoreno(dio);
            }}
          />
          <Pregled
            otvoren={pregled}
            onOtvori={() => {
              zatvoriPorukuBezPonisti();
              setPregled(true);
            }}
            onZatvori={() => setPregled(false)}
            financije={(r) => pregledFinancija(podaci, danas, r)}
            planovi={(r) => pregledPlanova(podaci, danas, r)}
          />
        </>
      )}
      {zatvaranje && (
        <div
          className="zastor"
          aria-hidden="true"
          style={
            {
              background: `var(--${imeBoje(zatvaranje)})`,
              ...(odKartice && { '--od-kartice': odKartice }),
            } as React.CSSProperties
          }
          data-dio={imeBoje(zatvaranje)}
          onAnimationEnd={() => setZatvaranje(null)}
        />
      )}
      {otvoreno !== null && (
        <OtvoreniDio
          dio={otvoreno}
          odKartice={odKartice}
          onNatrag={() => {
            zatvoriPorukuBezPonisti();
            setZatvaranje(otvoreno);
            setOtvoreno(null);
          }}
        >
          {otvoreno === 'Financije' ? (
            <>
              <BlokSlobodno slobodno={slobodno(podaci, danas)} />
              <DanasFinancije
                danas={danasFinancije(podaci, danas)}
                onUredi={(id) => {
                  zatvoriPorukuBezPonisti();
                  setBrziUnos({ id });
                }}
              />
            </>
          ) : (
            <ObavezeDanas
              planovi={planoviDanas(podaci, danas)}
              onUredi={(o) => {
                zatvoriPorukuBezPonisti();
                setUnosObaveze(o);
              }}
              onKvacica={(o) =>
                izvrsi((p) => (o.gotova ? ponistiGotovo(p, o.id) : oznaciGotovom(p, o.id, trenutniTrenutak())))
              }
            />
          )}
        </OtvoreniDio>
      )}
      {otvoreno !== null && (
        <button
          type="button"
          className="plus"
          aria-label={otvoreno === 'Financije' ? 'Dodaj u Financije' : 'Dodaj u Planove'}
          onClick={() => {
            zatvoriPorukuBezPonisti();
            if (otvoreno === 'Financije') setBrziUnos({ novi: true });
            else setUnosObaveze('nova');
          }}
        >
          +
        </button>
      )}
      {unosObaveze && (
        <UnosObaveze
          key={unosObaveze === 'nova' ? 'nova' : unosObaveze.id}
          danas={danas}
          pocetna={unosObaveze === 'nova' ? undefined : unosObaveze}
          onZatvori={() => setUnosObaveze(null)}
          onSpremi={async (promjena) => {
            await izvrsi((p) =>
              unosObaveze === 'nova' ? dodajObavezu(p, promjena) : urediObavezu(p, unosObaveze.id, promjena),
            );
            setUnosObaveze(null);
            javi(`Spremljeno: ${promjena.naziv.trim()}`);
          }}
          onObrisi={
            unosObaveze === 'nova'
              ? undefined
              : async () => {
                  const obrisana = unosObaveze;
                  await izvrsi((p) => obrisiObavezu(p, obrisana.id));
                  setUnosObaveze(null);
                  setPoruka({
                    tekst: `Obrisano: ${obrisana.naziv}`,
                    ponisti: () => izvrsi((p) => vratiObavezu(p, obrisana)),
                  });
                }
          }
        />
      )}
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
