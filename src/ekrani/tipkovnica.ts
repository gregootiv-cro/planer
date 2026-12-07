/** Tipke brojčane tipkovnice za iznos u eurima. */
export const TIPKE = ['1', '2', '3', '4', '5', '6', '7', '8', '9', ',', '0', '⌫'] as const;
export type Tipka = (typeof TIPKE)[number];

/** Što se vidi nakon pritiska tipke: najviše jedan zarez i dvije decimale. */
export function pritisni(tekst: string, tipka: Tipka): string {
  if (tipka === '⌫') return tekst.slice(0, -1);
  const [euri, centi] = tekst.split(',');
  if (tipka === ',') return centi !== undefined ? tekst : `${euri || '0'},`;
  if (centi !== undefined) return centi.length < 2 ? tekst + tipka : tekst;
  if (euri === '0') return tipka;
  return euri.length < 6 ? tekst + tipka : tekst;
}

/** Centi → tekst kakav bi se upisao tipkovnicom: 1450 → „14,50“, 900 → „9“. */
export function tekstIznosa(centi: number): string {
  const euri = Math.floor(centi / 100);
  const ostatak = centi % 100;
  return ostatak ? `${euri},${String(ostatak).padStart(2, '0')}` : String(euri);
}
