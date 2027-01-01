// SecLists に載っている名前と順位（1始まり）
export type Ranks = ReadonlyMap<string, number>;

// 判定に使う語彙
export type Dictionary = {
  ranks: Ranks;
  // alterx がどのドメインでも試すラベル
  labels: ReadonlySet<string>;
  // 語から、その置き換え先を引く表
  siblings: ReadonlyMap<string, readonly string[]>;
  // 置き換え先の語から、元の語を引く表（siblings の逆引き）
  siblingSources: ReadonlyMap<string, readonly string[]>;
};

export type Level = 'danger' | 'warning' | 'caution' | 'none';

export type SortOrder = 'severity' | 'input' | 'name';

// 候補名が「元の名前 + 変形」に分解できたときの内訳
export type Derivation = {
  pattern: string;
  seed: string;
  // 元の名前が SecLists に載っていなければ null
  seedRank: number | null;
  // 元の名前が SecLists かラベル一覧にあり、何も知らなくても見つけられるか
  isSeedGuessable: boolean;
  // 付け足した語。置き換えと連番では、変形後の語
  token: string;
  // 置き換えと連番で、変形される前の語。付け足しなら null
  replaced: string | null;
};

export type Judgement = {
  name: string;
  level: Level;
  rank: number | null;
  // alterx のラベル一覧に載っているか
  isLabel: boolean;
  derivations: Derivation[];
};

// 解説文の断片。bold の部分は画面で太字にする
export type ExplanationPart = {
  text: string;
  bold: boolean;
};

export type DerivedName = {
  pattern: string;
  name: string;
};
