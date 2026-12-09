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
  obrisiDogadaj,
  vratiDogadaj,
  urediTermin,
  urediSveTermine,
  dogadaj,
  obrisiTermin,
  vratiTermin,
  type NoviDogadaj,
  crtaDanas,
  sljedeciDogadajDanas,
  type Dogadaj,
  type Obaveza,
  oznaciGotovom,
  oznaciIshod,
  konstantnost,
  godina,
  mjesecFinancija,
  stavkeMjeseca,
  kalendarMjeseca,
  tjedan,
  pratiSeKonstantnost,
  type Ishod,
  planoviDanas,
  pregledPlanova,
  ponistiGotovo,
  pregledFinancija,
  slobodno,
  stavka,
  urediStavku,
  urediKategoriju,
  trebaPodsjetitiNaIzvoz,
  vratiStavku,
  zapocni,
  type Datum,
  type PodaciJezgre,
  type PromjenaStavke,
} from '../jezgra';
import type { Spremiste } from '../spremiste';
import { BlokSlobodno } from './BlokSlobodno';
import type { Izvrsi } from './izvrsi';
import { BrziUnos } from './BrziUnos';
import { DanasFinancije, nazivStavke } from './DanasFinancije';
import { GlavniEkran, insetKartice, OtvoreniDio, type Dio } from './GlavniEkran';
import { PlanoviPopis } from './PlanoviPopis';
import { UnosPlana, type NovaStavkaPlana } from './UnosPlana';
import { imeBoje, useBojaStranice } from './bojaStranice';
import { danasnjiDatum, nazivMjeseca, sat, trenutniTrenutak } from './datum';
import { prikaziIznos } from './iznos';
import { Pocetak } from './Pocetak';
import { Pregled } from './Pregled';
import { Postavke } from './Postavke';
import { ShoppingListaProzor, ShoppingOblacic } from './ShoppingLista';
import { izveziPodatke } from './izvoz';
import { StanjaNovcanika } from './StanjaNovcanika';
import { OcekivanaPlacaBlok } from './Placa';
import { RacuniIPretplate } from './RacuniIPretplate';
import type { Poruka } from './poruka';

export function App({ spremiste }: { spremiste: Spremiste }) {
  const [podaci, setPodaci] = useState<PodaciJezgre | null>(null);
  // Najnoviji podaci (mijenjaju se samo učitavanjem i naredbama), da naredba pokrenuta kasnije
  // (npr. Poništi) ili odmah nakon druge ne radi nad starima.
  const najnoviji = useRef<PodaciJezgre | null>(null);

  useEffect(() => {
    let aktivno = true;
    spremiste.ucitaj().then((ucitano) => {
      if (!aktivno) return;
      najnoviji.current = ucitano ?? noviPodaci();
      setPodaci(najnoviji.current);
    });
    return () => {
      aktivno = false;
    };
  }, [spremiste]);

  if (!podaci) return null;

  /** Izvrši naredbu Jezgre, spremi rezultat i prikaži ga. Greške Jezgre idu pozivatelju. */
  const izvrsi = async (naredba: (p: PodaciJezgre) => PodaciJezgre) => {
    const prije = najnoviji.current!;
    const novi = naredba(prije);
    // Odmah postaje najnovije, da sljedeća brza naredba (npr. druga kvačica) ne radi nad starim podacima;
    // na ekranu se vidi tek kad je spremljeno.
    najnoviji.current = novi;
    try {
      await spremiste.spremi(novi);
    } catch (e) {
      if (najnoviji.current === novi) najnoviji.current = prije;
      throw e;
    }
    setPodaci(najnoviji.current);
    return novi;
  };

  if (!jePostavljeno(podaci)) {
    return <Pocetak onZapocni={(prvo) => izvrsi((p) => zapocni(p, prvo, danasnjiDatum()))} />;
  }

  return <Glavno podaci={podaci} izvrsi={izvrsi} />;
}

function Glavno({ podaci, izvrsi }: { podaci: PodaciJezgre; izvrsi: Izvrsi }) {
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
  /** Dan prikazan u otvorenim Financijama; null je danas. */
  const [danFinancija, setDanFinancija] = useState<Datum | null>(null);
  /** Prozor za unos u Planove: nova Obaveza ili Događaj, ili postojeći (uređivanje). */
  const [unosPlana, setUnosPlana] = useState<UredjivanjePlana | 'novo' | null>(null);
  const [poruka, setPoruka] = useState<Poruka | null>(null);
  const [postavke, setPostavke] = useState(false);
  const [shopping, setShopping] = useState(false);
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

  /** Ishod termina; vrijeme se čita u trenutku dodira, jer ga Jezgra provjerava. */
  const oznaciTermin = (id: string, termin: string, ishod: Ishod) =>
    izvrsi((p) => oznaciIshod(p, id, termin, ishod, trenutniTrenutak())).catch((e: Error) => javi(e.message));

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
            podsjetiNaIzvoz={trebaPodsjetitiNaIzvoz(podaci, danas)}
            onPostavke={() => {
              zatvoriPorukuBezPonisti();
              setPostavke(true);
            }}
            onIzvezi={() => izveziPodatke(podaci, { sada: trenutniTrenutak(), danas }, izvrsi, javi)}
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
            tjedan={tjedan(podaci, danas)}
            konstantnost={konstantnost(podaci, sada)}
            nazivMjeseca={nazivMjeseca(danas)}
            mjesec={{
              financije: mjesecFinancija(podaci, danas),
              stavke: (f) => stavkeMjeseca(podaci, danas, f),
              kalendar: kalendarMjeseca(podaci, danas),
            }}
            godina={godina(podaci, sada)}
            danas={danas}
            onIshod={oznaciTermin}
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
            setDanFinancija(null);
            setZatvaranje(otvoreno);
            setOtvoreno(null);
          }}
        >
          {otvoreno === 'Financije' ? (
            <>
              <BlokSlobodno slobodno={slobodno(podaci, danas)} />
              <StanjaNovcanika
                podaci={podaci}
                izvrsi={izvrsi}
                onPoruka={(p) => (p.ponisti ? setPoruka(p) : javi(p.tekst))}
              />
              <OcekivanaPlacaBlok
                podaci={podaci}
                danas={danas}
                izvrsi={izvrsi}
                onPoruka={(p) => (p.ponisti ? setPoruka(p) : javi(p.tekst))}
              />
              {/* Iznad su Stanja (novac koji imaš), ispod Računi i Pretplate (novac koji odlazi). */}
              <hr className="razdjelnik" />
              <RacuniIPretplate
                podaci={podaci}
                danas={danas}
                izvrsi={izvrsi}
                onPoruka={(p) => (p.ponisti ? setPoruka(p) : javi(p.tekst))}
              />
              <DanasFinancije
                dan={danFinancija ?? danas}
                danas={danas}
                najraniji={podaci.zapoceto}
                stavkeDana={danasFinancije(podaci, danFinancija ?? danas)}
                onDan={(dan) => setDanFinancija(dan === danas ? null : dan)}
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
              shoppingLista={
                <ShoppingOblacic
                  podaci={podaci}
                  onOtvori={() => {
                    zatvoriPorukuBezPonisti();
                    setShopping(true);
                  }}
                />
              }
              onUrediObavezu={(obaveza) => {
                zatvoriPorukuBezPonisti();
                setUnosPlana({ vrsta: 'Obaveza', stavka: obaveza });
              }}
              onUrediDogadaj={(dogadaj) => {
                zatvoriPorukuBezPonisti();
                setUnosPlana({ vrsta: 'Događaj', stavka: dogadaj });
              }}
              onIshod={oznaciTermin}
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
          key={unosPlana === 'novo' ? 'novo' : `${unosPlana.stavka.id}-${terminUredjivanja(unosPlana)}`}
          danas={danas}
          sada={sat(sada)}
          pocetno={
            unosPlana === 'novo' ? undefined : ({ vrsta: unosPlana.vrsta, ...unosPlana.stavka } as NovaStavkaPlana)
          }
          terminPonavljajuceg={unosPlana !== 'novo' && unosPlana.vrsta === 'Događaj' && !!unosPlana.stavka.ponavljanje}
          pracenaPoNazivu={(naziv) => pratiSeKonstantnost(podaci, naziv)}
          onZatvori={() => setUnosPlana(null)}
          onSpremi={async (nova, samoOvaj) => {
            const u = unosPlana;
            await izvrsi((p) => {
              if (u === 'novo') {
                const { vrsta: _, ...novo } = nova;
                return nova.vrsta === 'Događaj' ? dodajDogadaj(p, novo as NoviDogadaj) : dodajObavezu(p, novo);
              }
              if (u.vrsta === 'Obaveza') {
                if (nova.vrsta !== 'Obaveza') throw new Error('Vrsta se pri uređivanju ne mijenja.');
                const { vrsta: _, ...obaveza } = nova;
                return urediObavezu(p, u.stavka.id, obaveza);
              }
              if (nova.vrsta !== 'Događaj') throw new Error('Vrsta se pri uređivanju ne mijenja.');
              const { vrsta: _, ...dogadaj } = nova;
              const { id, dan: termin } = u.stavka;
              return samoOvaj ? urediTermin(p, id, termin, dogadaj) : urediSveTermine(p, id, termin, dogadaj);
            });
            setUnosPlana(null);
            javi(`Spremljeno: ${nova.naziv.trim()}`);
          }}
          onObrisi={
            unosPlana === 'novo'
              ? undefined
              : async (samoOvaj) => {
                  const obrisano = unosPlana;
                  setUnosPlana(null);
                  if (obrisano.vrsta === 'Obaveza') {
                    await izvrsi((p) => obrisiObavezu(p, obrisano.stavka.id));
                    setPoruka({
                      tekst: `Obrisano: ${obrisano.stavka.naziv}`,
                      ponisti: () => izvrsi((p) => vratiObavezu(p, obrisano.stavka)),
                    });
                    return;
                  }
                  const { id, dan: termin, naziv } = obrisano.stavka;
                  if (samoOvaj) {
                    await izvrsi((p) => obrisiTermin(p, id, termin));
                    setPoruka({
                      tekst: `Obrisano: ${naziv}`,
                      ponisti: () => izvrsi((p) => vratiTermin(p, id, termin)),
                    });
                    return;
                  }
                  // Cijeli Događaj (sa svim terminima) vraća se točno kakav je bio.
                  const spremljen = dogadaj(podaci, id)!;
                  await izvrsi((p) => obrisiDogadaj(p, id));
                  setPoruka({ tekst: `Obrisano: ${naziv}`, ponisti: () => izvrsi((p) => vratiDogadaj(p, spremljen)) });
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
          onUrediKategoriju={async (id, promjena) => {
            await izvrsi((p) => urediKategoriju(p, id, promjena));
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
      {shopping && (
        <ShoppingListaProzor
          podaci={podaci}
          izvrsi={izvrsi}
          onPoruka={(p) => setPoruka(p)}
          onZatvori={() => setShopping(false)}
        />
      )}
      {postavke && (
        <Postavke podaci={podaci} izvrsi={izvrsi} onPoruka={(p) => setPoruka(p)} onZatvori={() => setPostavke(false)} />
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

/** Dan Događaja (ili termina) koji se uređuje, da prozor za drugi termin iste serije bude nov. */
function terminUredjivanja(u: UredjivanjePlana): string {
  return u.vrsta === 'Događaj' ? u.stavka.dan : '';
}
