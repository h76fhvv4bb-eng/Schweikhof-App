import { BALLENARTEN } from './typen';

/** Wie geerntet wurde: als Ballen (mit Ballenart) oder lose/gedroschen in kg */
export type Ernteform = (typeof BALLENARTEN)[number] | 'kg';
export const ERNTEFORMEN: { form: Ernteform; text: string }[] = [
  { form: 'Rundballen', text: 'Rundballen' },
  { form: 'Quaderballen', text: 'Quaderballen' },
  { form: 'Kleinballen', text: 'Kleinballen' },
  { form: 'Siloballen', text: 'Siloballen' },
  { form: 'kg', text: 'Gedroschen / lose (kg)' },
];

export const istBallen = (f: Ernteform) => f !== 'kg';

/** Üblicher Vorschlag je Produkt */
export function formAusProdukt(produkt: string): Ernteform {
  if (produkt === 'Heu' || produkt === 'Emd') return 'Rundballen';
  if (produkt === 'Grassilage') return 'Siloballen';
  if (produkt === 'Stroh') return 'Quaderballen';
  return 'kg';
}

/** Form einer gespeicherten Ernte */
export const formAus = (p: { ballen: number | null; ballenart: string | null }): Ernteform =>
  p.ballen != null ? ((p.ballenart as Ernteform | null) ?? 'Rundballen') : 'kg';

/**
 * Gesamtmenge nach Fläche auf die Felder verteilen.
 * Ganzzahlig (Ballen): nach dem grössten Rest, damit die Summe genau stimmt.
 */
export function verteilen(total: number, flaechen: number[], ganzzahlig: boolean): number[] {
  const summe = flaechen.reduce((s, f) => s + Math.max(0, f), 0);
  if (summe <= 0 || !Number.isFinite(total)) return flaechen.map(() => 0);
  const roh = flaechen.map((f) => (total * Math.max(0, f)) / summe);
  if (!ganzzahlig) return roh.map((x) => Math.round(x));
  const ziel = Math.round(total);
  const basis = roh.map(Math.floor);
  let rest = ziel - basis.reduce((s, x) => s + x, 0);
  const reihenfolge = roh.map((x, i) => [x - Math.floor(x), i] as const).sort((a, b) => b[0] - a[0]);
  for (const [, i] of reihenfolge) {
    if (rest <= 0) break;
    basis[i]++;
    rest--;
  }
  return basis;
}
