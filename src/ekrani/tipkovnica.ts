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

