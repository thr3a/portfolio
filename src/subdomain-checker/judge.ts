import { findDerivations, isStrong, REPLACE_PATTERN, STEP_PATTERN } from './derivation';
import type { Derivation, Dictionary, ExplanationPart, Judgement, Level, SortOrder } from './types';

export const DANGER_RANK_LIMIT = 5000;

// 付け足しが名前の先頭に来る型
const PREFIX_PATTERNS = new Set(['{{word}}.{{sub}}', '{{label}}.{{sub}}', '{{region}}.{{sub}}', '{{word}}-{{sub}}']);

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

// 空白・改行区切りの入力を正規化する。親ドメインがあれば末尾から取り除く
export const parseNames = (text: string, parentDomain: string): string[] => {
  const parent = parentDomain
    .trim()
    .toLowerCase()
    .replace(/^\.+|\.+$/g, '');
  const names = text
    .split(/\s+/)
    .map((line) => line.toLowerCase().replace(/^\*\.|\.+$/g, ''))
    .map((name) => (parent !== '' && name.endsWith(`.${parent}`) ? name.slice(0, -(parent.length + 1)) : name))
    .filter((name) => name !== '' && name !== parent);
  return [...new Set(names)];
};

const decideLevel = ({ rank, isLabel, derivations }: Omit<Judgement, 'name' | 'level'>): Level => {
  if (rank !== null && rank <= DANGER_RANK_LIMIT) return 'danger';
  if (rank !== null || isLabel || derivations.some(isStrong)) return 'warning';
  if (derivations.length > 0) return 'caution';
  return 'none';
};

export const judge = (name: string, dictionary: Dictionary): Judgement => {
  const evidence = {
    rank: dictionary.ranks.get(name) ?? null,
    isLabel: dictionary.labels.has(name),
    derivations: findDerivations(name, dictionary)
  };
  return { name, level: decideLevel(evidence), ...evidence };
};

export const formatRank = (rank: number): string => `${rank.toLocaleString()}位`;

// 元の名前がどのリストにあるかを示す
export const describeSeed = ({ seedRank, isSeedGuessable }: Derivation): string => {
  if (seedRank !== null) return formatRank(seedRank);
  return isSeedGuessable ? 'alterxのラベル' : 'リスト外';
};

const describePosition = (name: string, { pattern, token }: Derivation): string => {
  if (PREFIX_PATTERNS.has(pattern)) return '先頭の';
  return name.endsWith(token) ? '末尾の' : '途中の';
};

const plain = (text: string): ExplanationPart => ({ text, bold: false });
const bold = (text: string): ExplanationPart => ({ text, bold: true });

const explainDerivation = (name: string, derivation: Derivation): ExplanationPart[] => {
  const { pattern, seed, token, replaced, isSeedGuessable } = derivation;
  const source = isSeedGuessable
    ? [bold(seed), plain(`(${describeSeed(derivation)})`)]
    : [plain(`${seed}はリスト外だが`)];

  if (pattern === STEP_PATTERN)
    return [...source, plain(isSeedGuessable ? 'の連番は推測されやすい' : '連番は推測されやすい')];
  if (pattern === REPLACE_PATTERN) {
    return [
      ...source,
      plain(`${isSeedGuessable ? 'の' : ''}${replaced}を`),
      bold(token),
      plain('に変えた名前は推測されやすい')
    ];
  }
  return [
    ...source,
    plain(`${isSeedGuessable ? ' + ' : ''}${describePosition(name, derivation)}`),
    bold(token),
    plain('は推測されやすい')
  ];
};

// 判定の決め手になった理由を一文で説明する。圏外なら null
export const explain = ({ name, rank, isLabel, derivations }: Judgement): ExplanationPart[] | null => {
  if (rank !== null) return [plain(`SecListsの${formatRank(rank)}に登録`)];
  if (isLabel) return [plain('alterxがどのドメインでも試すラベル')];
  const derivation = derivations.at(0);
  return derivation ? explainDerivation(name, derivation) : null;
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
