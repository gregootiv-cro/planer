import { useState } from 'react';
import {
  dodajPretplatu,
  dodajRacun,
  obrisiPretplatu,
  obrisiRacun,
  platiRacun,
  ponistiPlacanje,
  pretplate,
  racuni,
  urediPretplatu,
  urediRacun,
  vratiPretplatu,
  vratiRacun,
  type Datum,
  type PodaciJezgre,
  type Pretplata,
  type RacunZaPrikaz,
} from '../jezgra';
import { trenutniTrenutak } from './datum';
import { prikaziIznos } from './iznos';
import { uzBroj, type Poruka } from './poruka';
import { PopisPretplata, UnosPretplate } from './Pretplate';
import { PlacanjeRacuna, PopisRacuna, UnosRacuna } from './Racuni';

/** Koji je prozor otvoren; podprozor se zatvara natrag u svoj popis. */
type OtvoreniProzor =
  | { readonly prozor: 'Računi' }
  | { readonly prozor: 'Račun'; readonly racun?: RacunZaPrikaz }
  | { readonly prozor: 'Plati'; readonly racun: RacunZaPrikaz }
  | { readonly prozor: 'Pretplate' }
  | { readonly prozor: 'Pretplata'; readonly pretplata?: Pretplata };

/**
 * U Financijama: prozorčići Računi (lijevo) i Pretplate (desno). Dodir otvara popis u kojem se
 * dodaje, uređuje i briše; Račun se iz popisa i plaća. Nakon spremanja prozor se vraća na popis,
 * gdje se promjena vidi; poruka (s Poništi) javlja se samo za plaćanje i brisanje.
 */
export function RacuniIPretplate({
  podaci,
  danas,
  izvrsi,
  onPoruka,
}: {
  podaci: PodaciJezgre;
  danas: Datum;
  izvrsi: (naredba: (p: PodaciJezgre) => PodaciJezgre) => Promise<unknown>;
  onPoruka: (p: Poruka) => void;
}) {
  const [otvoreno, setOtvoreno] = useState<OtvoreniProzor | null>(null);
  const r = racuni(podaci, danas);
  const p = pretplate(podaci);
  const naRacune = () => setOtvoreno({ prozor: 'Računi' });
  const naPretplate = () => setOtvoreno({ prozor: 'Pretplate' });

  return (
    <>
      <div className="prozorcici">
        <button type="button" className="prozorcic" onClick={naRacune}>
          <span className="naslov-prozorcica">Računi</span>
          <span className="iznos-prozorcica broj">{prikaziIznos(r.doPlace)}</span>
          <span className="sitno">
            {r.brojDoPlace === 0
              ? 'ništa do plaće'
              : `${uzBroj(r.brojDoPlace, ['Račun', 'Računa', 'Računa'])} do plaće`}
          </span>
        </button>
        <button type="button" className="prozorcic" onClick={naPretplate}>
          <span className="naslov-prozorcica">Pretplate</span>
          <span className="iznos-prozorcica broj">{prikaziIznos(p.prosjekMjesecno)}</span>
          <span className="sitno">
            {p.popis.length === 0
              ? 'nema Pretplata'
              : `mjesečno · ${uzBroj(p.popis.length, ['Pretplata', 'Pretplate', 'Pretplata'])}`}
          </span>
        </button>
      </div>

      {otvoreno?.prozor === 'Računi' && (
        <PopisRacuna
          racuni={r}
          onZatvori={() => setOtvoreno(null)}
          onDodaj={() => setOtvoreno({ prozor: 'Račun' })}
          onUredi={(racun) => setOtvoreno({ prozor: 'Račun', racun })}
          onPlati={(racun) => setOtvoreno({ prozor: 'Plati', racun })}
          onPonistiPlacanje={async (racun) => {
            await izvrsi((d) => ponistiPlacanje(d, racun.id));
          }}
        />
      )}
      {otvoreno?.prozor === 'Račun' && (
        <UnosRacuna
          danas={danas}
          pocetno={otvoreno.racun}
          onZatvori={naRacune}
          onSpremi={async (novi) => {
            const id = otvoreno.racun?.id;
            await izvrsi((d) => (id ? urediRacun(d, id, novi) : dodajRacun(d, novi)));
            naRacune();
          }}
          onObrisi={
            otvoreno.racun &&
            (async () => {
              const { kasni: _, placeno: __, ...obrisan } = otvoreno.racun!;
              await izvrsi((d) => obrisiRacun(d, obrisan.id));
              naRacune();
              onPoruka({ tekst: `Obrisano: ${obrisan.naziv}`, ponisti: () => izvrsi((d) => vratiRacun(d, obrisan)) });
            })
          }
        />
      )}
      {otvoreno?.prozor === 'Plati' && (
        <PlacanjeRacuna
          racun={otvoreno.racun}
          onZatvori={naRacune}
          onPlati={async (iznos) => {
            const { id, naziv } = otvoreno.racun;
            await izvrsi((d) => platiRacun(d, id, iznos, trenutniTrenutak()));
            naRacune();
            onPoruka({
              tekst: `Plaćeno: ${naziv} ${prikaziIznos(iznos)}`,
              ponisti: () => izvrsi((d) => ponistiPlacanje(d, id)),
            });
          }}
        />
      )}
      {otvoreno?.prozor === 'Pretplate' && (
        <PopisPretplata
          pretplate={p}
          onZatvori={() => setOtvoreno(null)}
          onDodaj={() => setOtvoreno({ prozor: 'Pretplata' })}
          onUredi={(pretplata) => setOtvoreno({ prozor: 'Pretplata', pretplata })}
        />
      )}
      {otvoreno?.prozor === 'Pretplata' && (
        <UnosPretplate
          danas={danas}
          pocetno={otvoreno.pretplata}
          onZatvori={naPretplate}
          onSpremi={async (nova) => {
            const id = otvoreno.pretplata?.id;
            await izvrsi((d) => (id ? urediPretplatu(d, id, nova) : dodajPretplatu(d, nova)));
            naPretplate();
          }}
          onObrisi={
            otvoreno.pretplata &&
            (async () => {
              const obrisana = otvoreno.pretplata!;
              await izvrsi((d) => obrisiPretplatu(d, obrisana.id));
              naPretplate();
              onPoruka({
                tekst: `Obrisano: ${obrisana.naziv}`,
                ponisti: () => izvrsi((d) => vratiPretplatu(d, obrisana)),
              });
            })
          }
        />
      )}
    </>
  );
}
