/** Without case and punctuation. */
const spokenWords = (text: string): string[] =>
  text
    .toLowerCase()
    .replace(/’/g, "'")
    .replace(/[^\p{L}0-9'\s]/gu, "")
    .split(/\s+/)
    .filter(Boolean);

/** After a pause the recognizer starts a new segment with a space, and no longer
 * repeats what came before it. The same first word is a correction. */
export function addHeard(segments: string[], text: string): string[] {
  const last = segments.at(-1);
  const isNew =
    last !== undefined && /^\s/.test(text) && spokenWords(text)[0] !== spokenWords(last)[0];
  return isNew ? [...segments, text] : [...segments.slice(0, -1), text];
}

/** Which words of `target` were said, in order. Extra words are ignored, and a
 * mangled one costs only itself (longest common subsequence). */
export function matchedWords(heard: string, target: string): boolean[] {
  const said = spokenWords(heard);
  const wanted = spokenWords(target);
  const matched = wanted.map(() => false);
  // best[i][j]: how many of wanted[j..] can be found in said[i..].
  const best = Array.from({ length: said.length + 1 }, () => Array(wanted.length + 1).fill(0));
  for (let i = said.length - 1; i >= 0; i--) {
    for (let j = wanted.length - 1; j >= 0; j--) {
      best[i][j] =
        said[i] === wanted[j]
          ? best[i + 1][j + 1] + 1
          : Math.max(best[i + 1][j], best[i][j + 1]);
    }
  }
  for (let i = 0, j = 0; i < said.length && j < wanted.length; ) {
    if (said[i] === wanted[j]) {
      matched[j] = true;
      i++;
      j++;
    } else if (best[i + 1][j] >= best[i][j + 1]) i++;
    else j++;
  }
  return matched;
}

/** How many words of a sentence written down by ear are wrong, missing or too
 * many. */
export function writtenMistakes(written: string, target: string): number {
  const matched = matchedWords(written, target);
  return Math.max(matched.length, spokenWords(written).length) - matched.filter(Boolean).length;
}

/** The share of it that is right, 0-1. */
export const writtenShare = (written: string, target: string) =>
  Math.max(0, 1 - writtenMistakes(written, target) / spokenWords(target).length);

/** Recognition often mangles a word, so a longer sentence may miss one. */
export function saidRight(heard: string, target: string): boolean {
  const matched = matchedWords(heard, target);
  return matched.filter((m) => !m).length <= (matched.length >= 5 ? 1 : 0);
}
