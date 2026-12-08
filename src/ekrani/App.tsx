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
  dodajDogadaj,
  urediDogadaj,
  obrisiDogadaj,
  vratiDogadaj,
  crtaDanas,
  sljedeciDogadajDanas,
  type Dogadaj,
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
import { PlanoviPopis } from './PlanoviPopis';
import { UnosPlana, type NovaStavkaPlana } from './UnosPlana';
import { imeBoje, useBojaStranice } from './bojaStranice';
import { danasnjiDatum, sat, trenutniTrenutak } from './datum';
import { prikaziIznos } from './iznos';
import { Pocetak } from './Pocetak';
import { Pregled } from './Pregled';
import { RacuniIPretplate } from './RacuniIPretplate';
import type { Poruka } from './poruka';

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
  /** Prozor za unos u Planove: nova Obaveza ili Događaj, ili postojeći (uređivanje). */
  const [unosPlana, setUnosPlana] = useState<UredjivanjePlana | 'novo' | null>(null);
  const [poruka, setPoruka] = useState<Poruka | null>(null);
  useOsvjeziSvakeMinute();
  const danas = danasnjiDatum();
  const sada = trenutniTrenutak();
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
            sljedeciDogadaj={sljedeciDogadajDanas(podaci, sada)}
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
              <RacuniIPretplate
                podaci={podaci}
                danas={danas}
                izvrsi={izvrsi}
                onPoruka={(p) => (p.ponisti ? setPoruka(p) : javi(p.tekst))}
              />
              <DanasFinancije
                danas={danasFinancije(podaci, danas)}
                onUredi={(id) => {
                  zatvoriPorukuBezPonisti();
                  setBrziUnos({ id });
                }}
              />
            </>
          ) : (
            <PlanoviPopis
              planovi={planoviDanas(podaci, danas)}
              crta={crtaDanas(podaci, sada)}
              onUrediObavezu={(obaveza) => {
                zatvoriPorukuBezPonisti();
                setUnosPlana({ vrsta: 'Obaveza', stavka: obaveza });
              }}
              onUrediDogadaj={(dogadaj) => {
                zatvoriPorukuBezPonisti();
                setUnosPlana({ vrsta: 'Događaj', stavka: dogadaj });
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
            else setUnosPlana('novo');
          }}
        >
          +
        </button>
      )}
      {unosPlana && (
        <UnosPlana
          key={unosPlana === 'novo' ? 'novo' : unosPlana.stavka.id}
          danas={danas}
          sada={sat(sada)}
          pocetno={
            unosPlana === 'novo' ? undefined : ({ vrsta: unosPlana.vrsta, ...unosPlana.stavka } as NovaStavkaPlana)
          }
          onZatvori={() => setUnosPlana(null)}
          onSpremi={async (nova) => {
            const id = unosPlana === 'novo' ? undefined : unosPlana.stavka.id;
            await izvrsi((p) => {
              if (nova.vrsta === 'Događaj') {
                const { vrsta: _, ...dogadaj } = nova;
                return id ? urediDogadaj(p, id, dogadaj) : dodajDogadaj(p, dogadaj);
              }
              const { vrsta: _, ...obaveza } = nova;
              return id ? urediObavezu(p, id, obaveza) : dodajObavezu(p, obaveza);
            });
            setUnosPlana(null);
            javi(`Spremljeno: ${nova.naziv.trim()}`);
          }}
          onObrisi={
            unosPlana === 'novo'
              ? undefined
              : async () => {
                  const obrisano = unosPlana;
                  await izvrsi((p) =>
                    obrisano.vrsta === 'Događaj'
                      ? obrisiDogadaj(p, obrisano.stavka.id)
                      : obrisiObavezu(p, obrisano.stavka.id),
                  );
                  setUnosPlana(null);
                  setPoruka({
                    tekst: `Obrisano: ${obrisano.stavka.naziv}`,
                    ponisti: () =>
                      izvrsi((p) =>
                        obrisano.vrsta === 'Događaj'
                          ? vratiDogadaj(p, obrisano.stavka)
                          : vratiObavezu(p, obrisano.stavka),
                      ),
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

/** Postojeća Obaveza ili Događaj otvoren za uređivanje. */
type UredjivanjePlana = { vrsta: 'Obaveza'; stavka: Obaveza } | { vrsta: 'Događaj'; stavka: Dogadaj };

/** Ponovno iscrtavanje svake minute i pri povratku u aplikaciju, da „sada“ i današnji dan ostanu točni. */
function useOsvjeziSvakeMinute() {
  const [, setTik] = useState(0);
  useEffect(() => {
    const osvjezi = () => setTik((t) => t + 1);
    const t = setInterval(osvjezi, 60_000);
    const priPovratku = () => document.visibilityState === 'visible' && osvjezi();
    document.addEventListener('visibilitychange', priPovratku);
    return () => {
      clearInterval(t);
      document.removeEventListener('visibilitychange', priPovratku);
    };
  }, []);
}
