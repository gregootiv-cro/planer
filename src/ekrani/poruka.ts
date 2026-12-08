/** Kratka poruka na dnu ekrana; s `ponisti` nudi gumb Poništi. */
export interface Poruka {
  readonly tekst: string;
  readonly ponisti?: () => Promise<unknown>;
}

/** Hrvatski oblik riječi uz broj: 1 Račun, 2 Računa, 5 Računa. */
export function uzBroj(n: number, [jedan, dva, pet]: readonly [string, string, string]): string {
  const d = n % 10;
  const s = n % 100;
  const rijec = d === 1 && s !== 11 ? jedan : d >= 2 && d <= 4 && (s < 12 || s > 14) ? dva : pet;
  return `${n} ${rijec}`;
}
