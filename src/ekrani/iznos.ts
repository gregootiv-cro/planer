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

/** Centi → tekst kakav bi se upisao tipkovnicom: 1450 → „14,50“, 900 → „9“. Suprotno od procitajIznos. */
export function tekstIznosa(centi: Iznos): string {
  const euri = Math.floor(centi / 100);
  const ostatak = centi % 100;
  return ostatak ? `${euri},${String(ostatak).padStart(2, '0')}` : String(euri);
}
