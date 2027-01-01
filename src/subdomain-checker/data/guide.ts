import { REPLACE_PATTERN, STEP_PATTERN } from '../derivation';
import { DANGER_RANK_LIMIT } from '../judge';
import type { Level } from '../types';

type Criterion = {
  condition: string;
  level: Level;
  // 変形で作れる名前の例にだけ、元の名前を付ける
  seed: string | null;
  example: string;
};

type Transformation = {
  label: string;
  // 判定結果の「alterx での生成」に出る型
  pattern: string;
  seed: string;
  example: string;
  // 元の名前がリスト外のときの扱い
  unknownSeed: string;
};

const dangerLimit = DANGER_RANK_LIMIT.toLocaleString();
const warningStart = (DANGER_RANK_LIMIT + 1).toLocaleString();

// 上から順に調べ、最初に当てはまったものが判定になる。例は judge.test.ts で実際の判定と照合している
export const CRITERIA: readonly Criterion[] = [
  { condition: `SecListsの${dangerLimit}位以内にある`, level: 'danger', seed: null, example: 'admin' },
  { condition: `SecListsの${warningStart}〜110,000位にある`, level: 'warning', seed: null, example: 'airflow' },
  { condition: 'alterxのラベル一覧にある', level: 'warning', seed: null, example: 'eks' },
  { condition: 'リストにある名前を1回変形すると作れる', level: 'warning', seed: 'jenkins', example: 'jenkins-stg' },
  { condition: 'リストにない名前を1回変形すると作れる', level: 'caution', seed: 'kanri', example: 'kanri-dev' },
  { condition: 'どれにも当てはまらない', level: 'none', seed: null, example: 'x7k2p' }
];

export const TRANSFORMATIONS: readonly Transformation[] = [
  {
    label: '前によくあるラベルの階層を足す',
    pattern: '{{label}}.{{sub}}',
    seed: 'kanri',
    example: 'grafana.kanri',
    unknownSeed: '注意'
  },
  {
    label: '前にリージョンの階層を足す',
    pattern: '{{region}}.{{sub}}',
    seed: 'kanri',
    example: 'us-east-1.kanri',
    unknownSeed: '注意'
  },
  {
    label: '後ろに単語の階層を足す',
    pattern: '{{sub}}.{{word}}',
    seed: 'kanri',
    example: 'kanri.dev',
    unknownSeed: '注意'
  },
  {
    label: '後ろに単語をつなぐ',
    pattern: '{{sub}}-{{word}}',
    seed: 'kanri',
    example: 'kanri-dev',
    unknownSeed: '注意'
  },
  {
    label: '前に単語をつなぐ',
    pattern: '{{word}}-{{sub}}',
    seed: 'kanri',
    example: 'dev-kanri',
    unknownSeed: '注意'
  },
  {
    label: '末尾に数字を付ける',
    pattern: '{{sub}}{{number}}',
    seed: 'kanri',
    example: 'kanri2',
    unknownSeed: '数字が末尾の1か所だけなら注意'
  },
  {
    label: '数字を1〜3ずらす',
    pattern: STEP_PATTERN,
    seed: 'web04',
    example: 'web05',
    unknownSeed: '数字が末尾の1か所だけなら注意'
  },
  {
    label: '一部を似た語に置き換える',
    pattern: REPLACE_PATTERN,
    seed: 'grafana-dev',
    example: 'grafana-prd',
    unknownSeed: '「.」か「-」で区切られていれば注意'
  },
  {
    label: '区切りなしで単語をつなぐ',
    pattern: '{{sub}}{{word}}',
    seed: 'web',
    example: 'webstaging',
    unknownSeed: '変形とみなさない'
  }
];
