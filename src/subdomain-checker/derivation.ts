import { NUMBERS, REGIONS, WORDS } from './data/alterx';
import type { Derivation, DerivedName, Dictionary } from './types';

export const REPLACE_PATTERN = '似た語への置き換え';
export const STEP_PATTERN = '連番';

// alterx が数字をずらす幅
const NUMBER_STEPS = [1, -1, 2, -2, 3, -3];
// 区切りなしで連結された単語がこの長さ以下なら、偶然の一致とみなして判定を弱める
const WEAK_WORD_LENGTH = 2;

const WORD_SET = new Set(WORDS);
const REGION_SET = new Set(REGIONS);

// 判定の決め手として優先する順
const PATTERN_ORDER = [
  '{{word}}.{{sub}}',
  '{{label}}.{{sub}}',
  '{{region}}.{{sub}}',
  '{{sub}}{{number}}',
  '{{sub}}-{{word}}',
  '{{sub}}.{{word}}',
  '{{word}}-{{sub}}',
  STEP_PATTERN,
  REPLACE_PATTERN,
  '{{sub}}{{word}}'
];

const joinLabels = (...labels: string[]): string => labels.filter((label) => label !== '').join('.');

const splitFirstLabel = (name: string): [string, string] => {
  const index = name.indexOf('.');
  if (index === -1) return [name, ''];
  return [name.slice(0, index), name.slice(index + 1)];
};

// 名前を . と - で部品に区切り、部品を1つだけ差し替えられるようにする
const splitParts = (name: string) => {
  const parts = name.split(/[.-]/);
  const separators = name.match(/[.-]/g) ?? [];
  const replaceAt = (index: number, replacement: string): string =>
    parts.map((part, i) => `${i === index ? replacement : part}${separators[i] ?? ''}`).join('');
  return { parts, replaceAt };
};

// 部品の最初の数字をずらす。ゼロ埋めの桁数は保ち、0未満になるなら null
const stepNumber = (part: string, delta: number): string | null => {
  const digits = part.match(/\d+/)?.[0];
  if (digits === undefined) return null;
  const next = Number(digits) + delta;
  if (next < 0) return null;
  return part.replace(digits, String(next).padStart(digits.length, '0'));
};

// ずらすと part になる、元の部品を求める。桁が変わる境目では、ゼロ埋めの有無で2通りありうる
const findStepSources = (part: string): string[] => {
  const digits = part.match(/\d+/)?.[0];
  if (digits === undefined) return [];
  const sources = NUMBER_STEPS.flatMap((delta) => {
    const previous = Number(digits) - delta;
    if (previous < 0) return [];
    return [String(previous), String(previous).padStart(digits.length, '0')]
      .map((text) => part.replace(digits, text))
      .filter((source) => stepNumber(source, delta) === part);
  });
  return [...new Set(sources)];
};

// 数字が1か所だけで部品の末尾にあるか。ランダムな文字列を連番と見誤らないための条件
const hasSingleTrailingNumber = (name: string): boolean => /[a-z]/.test(name) && /^\D*\d+(?:[.-]\D*)?$/.test(name);

const isWeak = ({ pattern, token }: Derivation): boolean =>
  pattern === '{{sub}}{{word}}' && token.length <= WEAK_WORD_LENGTH;

// 元の名前が何も知らなくても見つかり、そこから確実に試される変形か
export const isStrong = (derivation: Derivation): boolean => derivation.isSeedGuessable && !isWeak(derivation);

const toPatternOrder = (derivation: Derivation): number => {
  const [first] = splitFirstLabel(derivation.seed);
  // web05 を web0 + 5 と見るような、数字の途中で切れる分解は後回しにする
  if (derivation.pattern === '{{sub}}{{number}}' && /\d$/.test(first)) return PATTERN_ORDER.length;
  return PATTERN_ORDER.indexOf(derivation.pattern);
};

const toNumber = (part: string): number => Number(part.match(/\d+/)?.[0] ?? 0);

// 連番の元は近い数字を、置き換えの元はよく使われる語（word の並び順）を優先する
const toReplacedOrder = ({ pattern, token, replaced }: Derivation): number => {
  if (replaced === null) return 0;
  if (pattern === STEP_PATTERN) return Math.abs(toNumber(token) - toNumber(replaced));
  const index = WORDS.indexOf(replaced);
  return index === -1 ? WORDS.length : index;
};

const compareDerivations = (a: Derivation, b: Derivation): number =>
  Number(isStrong(b)) - Number(isStrong(a)) ||
  toPatternOrder(a) - toPatternOrder(b) ||
  toReplacedOrder(a) - toReplacedOrder(b) ||
  (a.seedRank ?? Number.MAX_SAFE_INTEGER) - (b.seedRank ?? Number.MAX_SAFE_INTEGER);

// 候補名を alterx の生成方法に当てはめ、「元の名前 + 変形」に分解できるかを調べる。決め手になる順に返す
export const findDerivations = (name: string, { ranks, labels, siblingSources }: Dictionary): Derivation[] => {
  const [first, rest] = splitFirstLabel(name);
  const [second, afterSecond] = splitFirstLabel(rest);
  const found: Derivation[] = [];

  const add = (
    pattern: string,
    seed: string,
    token: string,
    { allowUnknownSeed = true, replaced = null }: { allowUnknownSeed?: boolean; replaced?: string | null } = {}
  ) => {
    if (seed === '' || seed === name) return;
    const seedRank = ranks.get(seed) ?? null;
    const isSeedGuessable = seedRank !== null || labels.has(seed);
    if (!isSeedGuessable && !allowUnknownSeed) return;
    found.push({ pattern, seed, seedRank, isSeedGuessable, token, replaced });
  };

  if (WORD_SET.has(first)) add('{{word}}.{{sub}}', rest, first);
  else if (labels.has(first)) add('{{label}}.{{sub}}', rest, first);
  if (REGION_SET.has(first)) add('{{region}}.{{sub}}', rest, first);
  // alterx は元の名前と重なる単語を省く（api-api など）ため、逆引きでも除く
  if (WORD_SET.has(second) && !first.startsWith(second) && !first.endsWith(second)) {
    add('{{sub}}.{{word}}', joinLabels(first, afterSecond), second);
  }

  for (const word of WORDS) {
    if (first.startsWith(`${word}-`)) {
      const sub = first.slice(word.length + 1);
      if (sub !== '' && !sub.endsWith(word)) add('{{word}}-{{sub}}', joinLabels(sub, rest), word);
    }
    if (!first.endsWith(word)) continue;
    const sub = first.slice(0, -word.length);
    if (sub === '' || sub === '-' || sub.startsWith(word)) continue;
    if (!sub.endsWith('-')) {
      // 単語の連結は「nyukin = nyuk + in」のような誤検出が多いため、見つけられる名前だけを認める
      add('{{sub}}{{word}}', joinLabels(sub, rest), word, { allowUnknownSeed: false });
      continue;
    }
    add('{{sub}}-{{word}}', joinLabels(sub.slice(0, -1), rest), word);
  }

  const isSequential = hasSingleTrailingNumber(name);
  for (const number of NUMBERS) {
    if (!first.endsWith(number)) continue;
    const sub = first.slice(0, -number.length);
    if (sub === '' || sub.startsWith(number)) continue;
    add('{{sub}}{{number}}', joinLabels(sub, rest), number, {
      allowUnknownSeed: isSequential && /[^\d-]$/.test(sub)
    });
  }

  const { parts, replaceAt } = splitParts(name);
  for (const [index, part] of parts.entries()) {
    for (const source of findStepSources(part)) {
      add(STEP_PATTERN, replaceAt(index, source), part, { allowUnknownSeed: isSequential, replaced: source });
    }
    for (const source of siblingSources.get(part) ?? []) {
      add(REPLACE_PATTERN, replaceAt(index, source), part, { allowUnknownSeed: parts.length > 1, replaced: source });
    }
  }

  // 置き換えと連番は元の名前の候補が多いため、同じ変形では最も決め手になるものだけを残す
  const best = new Map<string, Derivation>();
  for (const derivation of found.toSorted(compareDerivations)) {
    const key = `${derivation.pattern}:${derivation.token}`;
    if (!best.has(key)) best.set(key, derivation);
  }
  return [...best.values()];
};

// 元の名前を1回変形して作れる名前を、alterx と同じ方法で生成する
export const deriveNames = (name: string, { siblings }: Dictionary): DerivedName[] => {
  const [sub, rest] = splitFirstLabel(name);
  const build = (pattern: string, tokens: readonly string[], toLabel: (token: string) => string): DerivedName[] =>
    tokens.map((token) => ({ pattern, name: joinLabels(toLabel(token), rest) }));

  // alterx は元の名前と重なる単語を省く（api-api など）
  const notPrefix = (token: string): boolean => !sub.startsWith(token);
  const notSuffix = (token: string): boolean => !sub.endsWith(token);
  const suffixWords = WORDS.filter(notPrefix);

  const { parts, replaceAt } = splitParts(name);
  const replaced = parts.flatMap((part, index) =>
    (siblings.get(part) ?? []).map((word) => ({ pattern: REPLACE_PATTERN, name: replaceAt(index, word) }))
  );
  const stepped = parts.flatMap((part, index) =>
    NUMBER_STEPS.flatMap((delta) => {
      const next = stepNumber(part, delta);
      return next === null ? [] : [{ pattern: STEP_PATTERN, name: replaceAt(index, next) }];
    })
  );

  const all = [
    ...replaced,
    ...stepped,
    ...build('{{sub}}{{number}}', NUMBERS.filter(notPrefix), (number) => `${sub}${number}`),
    ...build('{{word}}.{{sub}}', WORDS, (word) => `${word}.${sub}`),
    ...build('{{sub}}-{{word}}', suffixWords, (word) => `${sub}-${word}`),
    ...build('{{sub}}.{{word}}', suffixWords.filter(notSuffix), (word) => `${sub}.${word}`),
    ...build('{{region}}.{{sub}}', REGIONS, (region) => `${region}.${sub}`),
    ...build('{{word}}-{{sub}}', WORDS.filter(notSuffix), (word) => `${word}-${sub}`),
    ...build('{{sub}}{{word}}', suffixWords, (word) => `${sub}${word}`)
  ];
  const unique = new Map<string, DerivedName>();
  for (const derived of all) {
    if (derived.name === name || unique.has(derived.name)) continue;
    unique.set(derived.name, derived);
  }
  return [...unique.values()];
};
