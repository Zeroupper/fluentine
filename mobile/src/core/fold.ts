/** Without accents: "kör" and "kor" fold to the same. */
export const fold = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/æ/g, "a")
    .replace(/ø/g, "o");
