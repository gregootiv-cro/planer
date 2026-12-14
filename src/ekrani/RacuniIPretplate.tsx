import { useState } from 'react';
import {
  dodajPretplatu,
  dodajVrstuRacuna,
  obrisiPretplatu,
  obrisiStavku,
  pretplate,
  racuni,
  stavka,
  upisiRacun,
  urediPretplatu,
  urediRacun,
  vratiPretplatu,
  vratiStavku,
  vrsteRacuna,
  type Datum,
  type PodaciJezgre,
  type Pretplata,
  type RacunZaPrikaz,
} from '../jezgra';
import { nazivMjeseca, pomakniMjesec, trenutniTrenutak } from './datum';
import { prikaziIznos } from './iznos';
import { uzBroj, type Poruka } from './poruka';
import { PopisPretplata, UnosPretplate } from './Pretplate';
import { PopisRacuna, UnosRacuna } from './Racuni';

/** Koji je prozor otvoren; podprozor se zatvara natrag u svoj popis. */
type OtvoreniProzor =
  | { readonly prozor: 'Računi' }
  | { readonly prozor: 'Račun'; readonly racun: RacunZaPrikaz }
  | { readonly prozor: 'Pretplate' }
  | { readonly prozor: 'Pretplata'; readonly pretplata?: Pretplata };

/**
 * U Financijama: prozorčići Računi (lijevo) i Pretplate (desno). Dodir otvara popis u kojem se
 * dodaje, uređuje i briše; u Računima se upisuju plaćeni Računi. Nakon spremanja prozor se vraća
 * na popis, gdje se promjena vidi; poruka (s Poništi) javlja se za upis Računa i brisanje.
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
          <span className="iznos-prozorcica broj">{prikaziIznos(r.ovajMjesec)}</span>
          <span className="sitno">za {nazivMjeseca(danas)}</span>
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
          vrste={vrsteRacuna(podaci)}
          prosliMjesec={pomakniMjesec(danas.slice(0, 7), -1)}
          onZatvori={() => setOtvoreno(null)}
          onUredi={(racun) => setOtvoreno({ prozor: 'Račun', racun })}
          onDodajVrstu={async (naziv) => {
            await izvrsi((d) => dodajVrstuRacuna(d, naziv));
          }}
          onUpisi={async (novi) => {
            let id = '';
            await izvrsi((d) => {
              const upisano = upisiRacun(d, novi, trenutniTrenutak());
              id = upisano.stavke.at(-1)!.id;
              return upisano;
            });
            onPoruka({
              tekst: `Upisano: ${novi.vrsta} ${prikaziIznos(novi.iznos)}`,
              ponisti: () => izvrsi((d) => obrisiStavku(d, id)),
            });
          }}
        />
      )}
      {otvoreno?.prozor === 'Račun' && (
        <UnosRacuna
          racun={otvoreno.racun}
          vrste={vrsteRacuna(podaci)}
          onZatvori={naRacune}
          onDodajVrstu={async (naziv) => {
            await izvrsi((d) => dodajVrstuRacuna(d, naziv));
          }}
          onSpremi={async (promjena) => {
            await izvrsi((d) => urediRacun(d, otvoreno.racun.id, promjena));
            naRacune();
          }}
          onObrisi={async () => {
            const obrisan = stavka(podaci, otvoreno.racun.id)!;
            await izvrsi((d) => obrisiStavku(d, obrisan.id));
            naRacune();
            onPoruka({
              tekst: `Obrisano: ${otvoreno.racun.vrsta}`,
              ponisti: () => izvrsi((d) => vratiStavku(d, obrisan)),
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
