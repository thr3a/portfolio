import type { Dictionary, Ranks } from './types';

// SecLists の1行1件のテキストを、名前から順位を引ける形にする
export const parseRanks = (text: string): Ranks =>
  new Map(
    text
      .trim()
      .split(/\r?\n/)
      .map((name, index) => [name, index + 1])
  );

// # で始まる行はコメントとして読み飛ばす
const parseLines = (text: string): string[] =>
  text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line !== '' && !line.startsWith('#'));

// 「語 置き換え先,置き換え先,…」の形の行を読み込む
const parseSiblings = (text: string): Map<string, string[]> =>
  new Map(
    parseLines(text).map((line) => {
      const [word, list = ''] = line.split(' ');
      return [word, list.split(',')];
    })
  );

const invertSiblings = (siblings: ReadonlyMap<string, readonly string[]>): Map<string, string[]> => {
  const sources = new Map<string, string[]>();
  for (const [word, replacements] of siblings) {
    for (const replacement of replacements) {
      const words = sources.get(replacement);
      if (words) words.push(word);
      else sources.set(replacement, [word]);
    }
  }
  return sources;
};

export const buildDictionary = (ranksText: string, labelsText: string, siblingsText: string): Dictionary => {
  const siblings = parseSiblings(siblingsText);
  return {
    ranks: parseRanks(ranksText),
    labels: new Set(parseLines(labelsText)),
    siblings,
    siblingSources: invertSiblings(siblings)
  };
};
