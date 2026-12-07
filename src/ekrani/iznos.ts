import type { Iznos } from '../jezgra';

/** „1350“, „12,50“ ili „12.5“ → centi. Prazno je 0. Neispravno je null. */
export function procitajIznos(tekst: string): Iznos | null {
  const t = tekst.replace(/\s/g, '');
  if (t === '') return 0;
  const m = /^(\d+)(?:[.,](\d{1,2}))?$/.exec(t);
  if (!m) return null;
  return Number(m[1]) * 100 + Number((m[2] ?? '').padEnd(2, '0'));
}

/** Centi → „1.350 €“ ili „812,50 €“. */
export function prikaziIznos(centi: Iznos): string {
  return (
    (centi / 100).toLocaleString('hr-HR', {
      minimumFractionDigits: centi % 100 ? 2 : 0,
      maximumFractionDigits: 2,
    }) + ' €'
  );
}
