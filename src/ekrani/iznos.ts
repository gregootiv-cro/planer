import type { Datum, Iznos } from '../jezgra';

/** „1350“, „12,50“ ili „12.5“ → centi. Prazno je 0. Neispravno je null. */
export function procitajIznos(tekst: string): Iznos | null {
  const t = tekst.trim().replace(/\s/g, '');
  if (t === '') return 0;
  const m = /^(\d+)(?:[.,](\d{1,2}))?$/.exec(t);
  if (!m) return null;
  return Number(m[1]) * 100 + Number((m[2] ?? '').padEnd(2, '0'));
}

/** Centi → „1.350 €“ ili „812,50 €“. */
export function prikaziIznos(centi: Iznos): string {
  const euri = centi / 100;
  return (
    euri.toLocaleString('hr-HR', {
      minimumFractionDigits: centi % 100 ? 2 : 0,
      maximumFractionDigits: 2,
    }) + ' €'
  );
}

/** Lokalni današnji datum uređaja kao 'GGGG-MM-DD'. */
export function danasnjiDatum(sada = new Date()): Datum {
  const dvije = (n: number) => String(n).padStart(2, '0');
  return `${sada.getFullYear()}-${dvije(sada.getMonth() + 1)}-${dvije(sada.getDate())}`;
}

/** '2026-12-15' → „15. 12.“ */
export function kratkiDatum(datum: Datum): string {
  const [, m, d] = datum.split('-').map(Number);
  return `${d}. ${m}.`;
}

/** 1 dan, 2 dana, 5 dana, 21 dan, 11 dana */
export function dana(n: number): string {
  return `${n} ${n % 10 === 1 && n % 100 !== 11 ? 'dan' : 'dana'}`;
}
