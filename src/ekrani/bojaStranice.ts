import { useLayoutEffect } from 'react';
import type { Dio } from './GlavniEkran';

/** Što je otvoreno preko cijelog ekrana: Dio ili Pregled. */
type PrekoEkrana = Dio | 'Pregled';

/** Trajanje otvaranja i zatvaranja (isto kao --prijelaz u stil.css). */
export const PRIJELAZ_MS = 550;

const BOJA: Record<PrekoEkrana, string> = { Financije: 'financije', Planovi: 'planovi', Pregled: 'pregled' };

/** Ime CSS boje (i oznake) za Dio ili Pregled, npr. „financije“. */
export function imeBoje(o: PrekoEkrana): string {
  return BOJA[o];
}

/**
 * Otvoreni Dio boji cijelu stranicu (oznaka na <html>, nijanse u stil.css) i pozadinu iza nje.
 * Pregled je list preko Glavnog ekrana: boji samo sebe, pa iza njega dok se povlači ostaje
 * pozadina Glavnog ekrana. I jedno i drugo boji područje sata na iPhoneu (theme-color):
 * pri otvaranju tek kad boja stigne do vrha ekrana (kraj prijelaza), da sat ne zašteka,
 * a pri povratku na Glavni ekran odmah.
 * Boje se čitaju iz stil.css, da su vlasnikove boje zapisane na jednom mjestu.
 */
export function useBojaStranice(otvoreno: PrekoEkrana | null) {
  // Prije iscrtavanja, da se otvoreni Dio ni na tren ne pokaže u bojama Glavnog ekrana.
  useLayoutEffect(() => {
    const html = document.documentElement;
    if (otvoreno && otvoreno !== 'Pregled') html.dataset.otvoreno = imeBoje(otvoreno);
    else delete html.dataset.otvoreno;
    const boja = getComputedStyle(html)
      .getPropertyValue(otvoreno ? `--${imeBoje(otvoreno)}` : '--pozadina')
      .trim();
    const oboji = () => document.querySelector('meta[name="theme-color"]')?.setAttribute('content', boja);
    if (!otvoreno) return oboji();
    const t = setTimeout(oboji, PRIJELAZ_MS);
    return () => clearTimeout(t);
  }, [otvoreno]);
}
