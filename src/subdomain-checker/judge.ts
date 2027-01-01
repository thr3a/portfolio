import { NUMBERS, REGIONS, WORDS } from './data/alterx';
import type { Derivation, DerivedName, ExplanationPart, Judgement, Level, Ranks, SortOrder } from './types';

const DANGER_RANK_LIMIT = 5000;
const LIST_SIZE = 110000;

// 付け足しが名前の先頭に来る型
const PREFIX_PATTERNS = new Set(['{{word}}.{{sub}}', '{{region}}.{{sub}}', '{{word}}-{{sub}}']);

const WORD_SET = new Set(WORDS);
const REGION_SET = new Set(REGIONS);

const LEVELS: readonly Level[] = ['danger', 'warning', 'caution', 'none'];

export const LEVEL_LABEL: Record<Level, string> = {
  danger: '危険',
  warning: '警告',
  caution: '注意',
  none: '圏外'
};

export const LEVEL_COLOR: Record<Level, string> = {
  danger: 'red',
  warning: 'orange',
  caution: 'yellow',
  none: 'gray'
};

// SecLists の1行1件のテキストを、名前から順位を引ける形にする
export const parseRanks = (text: string): Ranks =>
  new Map(
    text
      .trim()
      .split(/\r?\n/)
      .map((name, index) => [name, index + 1])
  );

// 空白・改行区切りの入力を正規化する。親ドメインがあれば末尾から取り除く
export const parseNames = (text: string, parentDomain: string): string[] => {
  const parent = parentDomain
    .trim()
    .toLowerCase()
    .replace(/^\.+|\.+$/g, '');
  const names = text
    .split(/\s+/)
    .map((line) => line.toLowerCase().replace(/\.+$/, ''))
    .map((name) => (parent !== '' && name.endsWith(`.${parent}`) ? name.slice(0, -(parent.length + 1)) : name))
    .filter((name) => name !== '' && name !== parent);
  return [...new Set(names)];
};

const joinLabels = (...labels: string[]): string => labels.filter((label) => label !== '').join('.');

const splitFirstLabel = (name: string): [string, string] => {
  const index = name.indexOf('.');
  if (index === -1) return [name, ''];
  return [name.slice(0, index), name.slice(index + 1)];
};

const toSortKey = (derivation: Derivation): number => derivation.seedRank ?? Number.MAX_SAFE_INTEGER;

// SecLists にない元の名前は、数字を含むもの（ランダムな文字列など）と、ハイフンで途切れたものを除く
const isPlausibleSeed = (seed: string): boolean =>
  !/\d/.test(seed) && seed.split('.').every((label) => label !== '' && !label.startsWith('-') && !label.endsWith('-'));

// 候補名を alterx の型に当てはめ、「元の名前 + 付け足し」に分解できるかを調べる
const findDerivations = (name: string, ranks: Ranks): Derivation[] => {
  const [first, rest] = splitFirstLabel(name);
  const [second, afterSecond] = splitFirstLabel(rest);
  const found: Derivation[] = [];

  const add = (pattern: string, seed: string, token: string) => {
    if (seed === '' || seed === name) return;
    const seedRank = ranks.get(seed) ?? null;
    // 区切りなしの単語の連結は「nyukin = nyuk + in」のような誤検出が多いため、SecLists にある名前だけを認める
    if (seedRank === null && (pattern === '{{sub}}{{word}}' || !isPlausibleSeed(seed))) return;
    found.push({ pattern, seed, seedRank, token });
  };

  if (rest !== '' && WORD_SET.has(first)) add('{{word}}.{{sub}}', rest, first);
  if (rest !== '' && REGION_SET.has(first)) add('{{region}}.{{sub}}', rest, first);
  if (WORD_SET.has(second)) add('{{sub}}.{{word}}', joinLabels(first, afterSecond), second);

  for (const number of NUMBERS) {
    if (!first.endsWith(number) || first === number) continue;
    add('{{sub}}{{number}}', joinLabels(first.slice(0, -number.length), rest), number);
  }
  for (const word of WORDS) {
    if (first === word) continue;
    if (first.endsWith(`-${word}`)) {
      add('{{sub}}-{{word}}', joinLabels(first.slice(0, -(word.length + 1)), rest), word);
      continue;
    }
    if (first.startsWith(`${word}-`)) add('{{word}}-{{sub}}', joinLabels(first.slice(word.length + 1), rest), word);
    if (first.endsWith(word)) add('{{sub}}{{word}}', joinLabels(first.slice(0, -word.length), rest), word);
  }
  // 順位の高い元の名前、SecLists にない元の名前の順に並べる
  return found.toSorted((a, b) => toSortKey(a) - toSortKey(b));
};

// 元の名前が攻撃者の手元のリストにあり、確実に試される派生か
const isFromKnownList = (derivation: Derivation): boolean => derivation.seedRank !== null;

const decideLevel = (rank: number | null, derivations: Derivation[]): Level => {
  if (rank !== null && rank <= DANGER_RANK_LIMIT) return 'danger';
  if (derivations.some(isFromKnownList)) return 'warning';
  if (rank !== null || derivations.length > 0) return 'caution';
  return 'none';
};

export const judge = (name: string, ranks: Ranks): Judgement => {
  const rank = ranks.get(name) ?? null;
  const derivations = findDerivations(name, ranks);
  return { name, level: decideLevel(rank, derivations), rank, derivations };
};

const describePosition = (name: string, { pattern, token }: Derivation): string => {
  if (PREFIX_PATTERNS.has(pattern)) return '先頭の';
  return name.endsWith(token) ? '末尾の' : '途中の';
};

const plain = (text: string): ExplanationPart => ({ text, bold: false });
const bold = (text: string): ExplanationPart => ({ text, bold: true });

// 判定の決め手になった理由を一文で説明する。圏外なら null
export const explain = ({ name, rank, derivations }: Judgement): ExplanationPart[] | null => {
  if (rank !== null && rank <= DANGER_RANK_LIMIT) return [plain(`SecListsの上位${DANGER_RANK_LIMIT}に登録`)];
  const derivation = derivations.at(0);
  if (derivation && derivation.seedRank !== null) {
    return [
      bold(derivation.seed),
      plain(`(${derivation.seedRank.toLocaleString()}位) + ${describePosition(name, derivation)}`),
      bold(derivation.token),
      plain('は推測されやすい')
    ];
  }
  if (rank !== null) return [plain(`SecListsの上位${LIST_SIZE}に登録`)];
  if (derivation) {
    return [
      plain(`${derivation.seed}はリスト外だが${describePosition(name, derivation)}`),
      bold(derivation.token),
      plain('は推測されやすい')
    ];
  }
  return null;
};

export const sortBySeverity = (judgements: readonly Judgement[]): Judgement[] =>
  judgements.toSorted(
    (a, b) =>
      LEVELS.indexOf(a.level) - LEVELS.indexOf(b.level) ||
      (a.rank ?? Number.POSITIVE_INFINITY) - (b.rank ?? Number.POSITIVE_INFINITY) ||
      a.name.localeCompare(b.name)
  );

// 入力順に並んだ判定結果を、指定された順に並べ替える
export const sortJudgements = (judgements: readonly Judgement[], order: SortOrder): Judgement[] => {
  if (order === 'severity') return sortBySeverity(judgements);
  if (order === 'name') return judgements.toSorted((a, b) => a.name.localeCompare(b.name));
  return [...judgements];
};

// alterx の型のうち、元の名前を使う7つで、元の名前から派生名を生成する
export const deriveNames = (name: string): DerivedName[] => {
  const [sub, rest] = splitFirstLabel(name);
  const build = (pattern: string, tokens: readonly string[], toLabel: (token: string) => string): DerivedName[] =>
    tokens.map((token) => ({ pattern, name: joinLabels(toLabel(token), rest) }));

  const all = [
    ...build('{{sub}}{{number}}', NUMBERS, (number) => `${sub}${number}`),
    ...build('{{word}}.{{sub}}', WORDS, (word) => `${word}.${sub}`),
    ...build('{{sub}}-{{word}}', WORDS, (word) => `${sub}-${word}`),
    ...build('{{sub}}.{{word}}', WORDS, (word) => `${sub}.${word}`),
    ...build('{{region}}.{{sub}}', REGIONS, (region) => `${region}.${sub}`),
    ...build('{{word}}-{{sub}}', WORDS, (word) => `${word}-${sub}`),
    ...build('{{sub}}{{word}}', WORDS, (word) => `${sub}${word}`)
  ];
  const unique = new Map<string, DerivedName>();
  for (const derived of all) {
    if (derived.name === name || unique.has(derived.name)) continue;
    unique.set(derived.name, derived);
  }
  return [...unique.values()];
};
