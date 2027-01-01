// SecLists に載っている名前と順位（1始まり）
export type Ranks = ReadonlyMap<string, number>;

export type Level = 'danger' | 'warning' | 'caution' | 'none';

export type SortOrder = 'severity' | 'input' | 'name';

// 候補名が「元の名前 + 付け足し」に分解できたときの内訳
export type Derivation = {
  pattern: string;
  seed: string;
  // 元の名前が SecLists に載っていなければ null
  seedRank: number | null;
  token: string;
};

export type Judgement = {
  name: string;
  level: Level;
  rank: number | null;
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
