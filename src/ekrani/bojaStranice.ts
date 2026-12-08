import { useLayoutEffect } from 'react';
import type { Dio } from './GlavniEkran';

/** Što je otvoreno preko cijelog ekrana: Dio ili Pregled. */
type PrekoEkrana = Dio | 'Pregled';

/** Ime CSS boje za svaki Dio i Pregled. */
const BOJA: Record<PrekoEkrana, string> = { Financije: 'financije', Planovi: 'planovi', Pregled: 'pregled' };

/**
 * Otvoreni Dio boji cijelu stranicu (oznaka na <html>, nijanse u stil.css) i pozadinu iza nje.
 * Pregled je list preko Glavnog ekrana: boji samo sebe, pa iza njega dok se povlači ostaje
 * pozadina Glavnog ekrana. I jedno i drugo boji područje sata na iPhoneu (theme-color).
 * Boje se čitaju iz stil.css, da su vlasnikove boje zapisane na jednom mjestu.
 */
export function useBojaStranice(otvoreno: PrekoEkrana | null) {
  // Prije iscrtavanja, da se otvoreni Dio ni na tren ne pokaže u bojama Glavnog ekrana.
  useLayoutEffect(() => {
    const html = document.documentElement;
    if (otvoreno && otvoreno !== 'Pregled') html.dataset.otvoreno = BOJA[otvoreno];
    else delete html.dataset.otvoreno;
    const boja = getComputedStyle(html)
      .getPropertyValue(otvoreno ? `--${BOJA[otvoreno]}` : '--pozadina')
      .trim();
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', boja);
  }, [otvoreno]);
}
