import type { Datum, Mjesec, Trenutak } from '../jezgra';

/** Lokalni današnji datum uređaja kao 'GGGG-MM-DD' (Jezgra sama ne gleda sat). */
export function danasnjiDatum(sada = new Date()): Datum {
  const dvije = (n: number) => String(n).padStart(2, '0');
  return `${sada.getFullYear()}-${dvije(sada.getMonth() + 1)}-${dvije(sada.getDate())}`;
}

/** '2026-12-15' → „15. 12.“ */
export function kratkiDatum(datum: Datum): string {
  const [, m, d] = datum.split('-').map(Number);
  return `${d}. ${m}.`;
}

/** 1 dan, 2 dana, 5 dana, 11 dana, 21 dan */
export function dana(n: number): string {
  return `${n} ${n % 10 === 1 && n % 100 !== 11 ? 'dan' : 'dana'}`;
}

/** Lokalno vrijeme uređaja kao 'GGGG-MM-DDTHH:MM'. */
export function trenutniTrenutak(sada = new Date()): Trenutak {
  const dvije = (n: number) => String(n).padStart(2, '0');
  return `${danasnjiDatum(sada)}T${dvije(sada.getHours())}:${dvije(sada.getMinutes())}`;
}

/** '2026-12-07T08:05' → „08:05“ */
export function sat(trenutak: Trenutak): string {
  return trenutak.slice(11, 16);
}

const DANI_U_TJEDNU = ['nedjelja', 'ponedjeljak', 'utorak', 'srijeda', 'četvrtak', 'petak', 'subota'];

/** '2026-12-09' → „srijeda“ */
export function danUTjednu(datum: Datum): string {
  const [g, m, d] = datum.split('-').map(Number);
  return DANI_U_TJEDNU[new Date(Date.UTC(g, m - 1, d)).getUTCDay()];
}

const MJESECI = [
  'siječanj',
  'veljača',
  'ožujak',
  'travanj',
  'svibanj',
  'lipanj',
  'srpanj',
  'kolovoz',
  'rujan',
  'listopad',
  'studeni',
  'prosinac',
];

/** '2026-12-09' → „prosinac“ */
export function nazivMjeseca(datum: Datum | Mjesec): string {
  return MJESECI[Number(datum.slice(5, 7)) - 1];
}

/** 'GGGG-MM' → „sij“, „velj“ … kratki naziv mjeseca */
export function kratkiMjesec(mjesec: Mjesec): string {
  return ['sij', 'velj', 'ožu', 'tra', 'svi', 'lip', 'srp', 'kol', 'ruj', 'lis', 'stu', 'pro'][
    Number(mjesec.slice(5, 7)) - 1
  ];
}

/** '2026-12' pomaknut za `pomak` mjeseci: ('2026-12', 1) → '2027-01' */
export function pomakniMjesec(mjesec: Mjesec, pomak: number): Mjesec {
  const [g, m] = mjesec.split('-').map(Number);
  const ukupno = g * 12 + (m - 1) + pomak;
  return `${Math.floor(ukupno / 12)}-${String((ukupno % 12) + 1).padStart(2, '0')}`;
}
