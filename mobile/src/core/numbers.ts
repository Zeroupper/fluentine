import type { Language } from "../languages";

/** Speech recognition writes numbers as digits, and "to" and "for" as 2 and 4.
 * Puts the words back: the one in `expected` if it can be read that way. */
export function spellNumbers(text: string, { numbers }: Language, expected: string): string {
  const wanted = ` ${expected.toLowerCase().replace(/[^\p{L}'-]+/gu, " ")} `;
  return text.replace(
    /(\d{1,3}(?:[.,]\d{3})+|\d+)(:00)?(st|nd|rd|th)?(?![\p{L}\d])/gu,
    (_, digits: string, hour?: string, ordinal?: string) => {
      const n = Number(digits.replace(/[.,]/g, ""));
      const readings = [
        numbers.cardinal(n),
        ...(numbers.alsoHeardAs[n] ?? []),
        ...(n > 0 ? [numbers.ordinal(n)] : []),
      ];
      const word =
        readings.find((r) => wanted.includes(` ${r} `)) ??
        (ordinal ? numbers.ordinal(n) : numbers.cardinal(n));
      return hour && numbers.hour ? `${word} ${numbers.hour}` : word;
    },
  );
}
