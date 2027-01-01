import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CRITERIA, TRANSFORMATIONS } from './data/guide';
import { deriveNames } from './derivation';
import { buildDictionary, parseRanks } from './dictionary';
import { explain, judge, parseNames, sortBySeverity, sortJudgements } from './judge';

const readData = (file: string) => fs.readFileSync(`public/data/${file}`, 'utf8');
const dictionary = buildDictionary(
  readData('subdomains-top1million-110000.txt'),
  readData('alterx-labels.txt'),
  readData('alterx-siblings.txt')
);
const { ranks } = dictionary;
const levelOf = (name: string) => judge(name, dictionary).level;

describe('parseRanks', () => {
  it('SecLists の行番号を順位として読み込むこと', () => {
    expect(ranks.size).toBe(110000);
    expect(ranks.get('www')).toBe(1);
    expect(ranks.get('admin')).toBe(30);
  });

  it('CRLF の行末を名前に含めないこと', () => {
    expect(parseRanks('www\r\nmail\r\n').get('mail')).toBe(2);
  });
});

describe('buildDictionary', () => {
  it('ラベル一覧と置き換え表を、コメント行を除いて読み込むこと', () => {
    expect(dictionary.labels.size).toBe(3026);
    expect(dictionary.siblings.size).toBe(1855);
    expect(dictionary.siblingSources.get('prd')).toContain('dev');
  });
});

describe('parseNames', () => {
  it('先頭のワイルドカードを取り除くこと', () => {
    expect(parseNames('*.dev.example.com', 'example.com')).toEqual(['dev']);
  });

  it('空行と重複を除き、小文字にそろえること', () => {
    expect(parseNames('Admin\n\n admin \r\napi.\n', '')).toEqual(['admin', 'api']);
  });

  it('親ドメインを末尾から取り除き、親ドメインだけの行は捨てること', () => {
    const text = 'dev.api.example.co.jp\nexample.co.jp\nwww';
    expect(parseNames(text, ' .Example.co.jp. ')).toEqual(['dev.api', 'www']);
  });

  it('親ドメインと末尾の文字が同じだけの名前は変えないこと', () => {
    expect(parseNames('myexample.com', 'example.com')).toEqual(['myexample.com']);
  });
});

describe('judge', () => {
  it('SecLists の5,000位以内は危険、5,001位からは警告にし、どちらも順位を返すこと', () => {
    const names = [...ranks.keys()];
    expect(judge(names[4999], dictionary)).toMatchObject({ level: 'danger', rank: 5000 });
    expect(judge(names[5000], dictionary)).toMatchObject({ level: 'warning', rank: 5001 });
    expect(judge(names[109999], dictionary)).toMatchObject({ level: 'warning', rank: 110000 });
  });

  it('alterx のラベル一覧にある名前は、SecLists の5,000位以内でなければ警告にすること', () => {
    expect(judge('eks', dictionary)).toMatchObject({ level: 'warning', rank: null, isLabel: true });
    expect(judge('airflow', dictionary)).toMatchObject({ level: 'warning', rank: 10320, isLabel: true });
  });

  it.each([
    ['jenkins-stg', '{{sub}}-{{word}}', 'jenkins'],
    ['argocd-dev', '{{sub}}-{{word}}', 'argocd'],
    ['grafana-prd', '似た語への置き換え', 'grafana-dev'],
    ['web05', '連番', 'web04'],
    ['webstaging', '{{sub}}{{word}}', 'web']
  ])('見つけられる名前から作れる %s は警告にすること', (name, pattern, seed) => {
    const result = judge(name, dictionary);
    expect(result).toMatchObject({ level: 'warning', rank: null });
    expect(result.derivations[0]).toMatchObject({ pattern, seed, isSeedGuessable: true });
  });

  it.each([
    ['kanri-dev', '{{sub}}-{{word}}', 'kanri'],
    ['dev-kanri', '{{word}}-{{sub}}', 'kanri'],
    ['kanri.dev', '{{sub}}.{{word}}', 'kanri'],
    ['dev.kanri', '{{word}}.{{sub}}', 'kanri'],
    ['grafana.kanri', '{{label}}.{{sub}}', 'kanri'],
    ['us-east-1.kanri', '{{region}}.{{sub}}', 'kanri'],
    ['kanri2', '{{sub}}{{number}}', 'kanri'],
    ['kanri2024', '{{sub}}{{number}}', 'kanri'],
    ['kanri99', '連番', 'kanri98'],
    ['kanri-2', '連番', 'kanri-1'],
    ['kanri-prd', '似た語への置き換え', 'kanri-dev'],
    ['jenkins-stg2', '{{sub}}{{number}}', 'jenkins-stg'],
    ['kanri2-dev', '{{sub}}-{{word}}', 'kanri2'],
    ['x7k2p-dev', '{{sub}}-{{word}}', 'x7k2p']
  ])('推測できない名前から作れる %s は注意にすること', (name, pattern, seed) => {
    const result = judge(name, dictionary);
    expect(result.level).toBe('caution');
    expect(result.derivations[0]).toMatchObject({ pattern, seed, seedRank: null, isSeedGuessable: false });
  });

  it('2文字以下の単語の連結は、見つけられる名前から作れても注意にとどめること', () => {
    expect(judge('kaiin', dictionary)).toMatchObject({ level: 'caution', derivations: [{ seed: 'kai', token: 'in' }] });
  });

  it.each(['kanri', 'tanaka', 'kanridev', 'nyukin', 'kanri-tanaka', 'x7k2p', 'x7k2p9', 'q8zr4'])(
    'どれにも当てはまらない %s は圏外にすること',
    (name) => {
      expect(judge(name, dictionary)).toMatchObject({ level: 'none', derivations: [] });
    }
  );
});

describe('画面の解説', () => {
  it.each(CRITERIA)('条件「$condition」の例 $example が、$level と判定されること', ({ level, seed, example }) => {
    const result = judge(example, dictionary);
    expect(result.level).toBe(level);
    if (seed !== null) expect(result.derivations[0].seed).toBe(seed);
  });

  it.each(TRANSFORMATIONS)('変形「$label」の例 $example が、$seed から分解されること', ({ pattern, seed, example }) => {
    expect(judge(example, dictionary).derivations[0]).toMatchObject({ pattern, seed });
  });
});

describe('explain', () => {
  // 太字の部分を ** で囲んだ文字列にして比べる
  const explainAsText = (name: string): string | null =>
    explain(judge(name, dictionary))
      ?.map(({ text, bold }) => (bold ? `**${text}**` : text))
      .join('') ?? null;

  it.each([
    ['www', 'SecListsの1位に登録'],
    ['grafana-dev', 'SecListsの77,666位に登録'],
    ['airflow', 'SecListsの10,320位に登録'],
    ['eks', 'alterxがどのドメインでも試すラベル'],
    ['jenkins-stg', '**jenkins**(272位) + 末尾の**stg**は推測されやすい'],
    ['eks-dev', '**eks**(alterxのラベル) + 末尾の**dev**は推測されやすい'],
    ['grafana-prd', '**grafana-dev**(77,666位)のdevを**prd**に変えた名前は推測されやすい'],
    ['web05', '**web04**(2,351位)の連番は推測されやすい'],
    ['kanri2', 'kanriはリスト外だが末尾の**2**は推測されやすい'],
    ['dev-kanri', 'kanriはリスト外だが先頭の**dev**は推測されやすい'],
    ['kanri-dev.tanaka', 'kanri.tanakaはリスト外だが途中の**dev**は推測されやすい'],
    ['kanri99', 'kanri98はリスト外だが連番は推測されやすい'],
    ['kanri-prd', 'kanri-devはリスト外だがdevを**prd**に変えた名前は推測されやすい'],
    ['tanaka', null],
    ['x7k2p', null]
  ])('%s の解説は「%s」になること', (name, expected) => {
    expect(explainAsText(name)).toBe(expected);
  });
});

describe('deriveNames', () => {
  it.each(['web', 'grafana-dev', 'web04', 'dev.api', 'dev-api'])(
    '推測できる %s から生成した名前は、2文字以下の単語の連結を除き、すべて警告以上になること',
    (seed) => {
      const missed = deriveNames(seed, dictionary)
        .filter(({ name }) => !['danger', 'warning'].includes(levelOf(name)))
        .filter(({ pattern }) => pattern !== '{{sub}}{{word}}');
      expect(missed).toEqual([]);
    }
  );

  it('重複、元の名前自身、alterx が省く重なりを含まないこと', () => {
    const names = deriveNames('api', dictionary).map((derived) => derived.name);
    expect(new Set(names).size).toBe(names.length);
    expect(names).not.toContain('api');
    expect(names).not.toContain('api-api');
    expect(names).toContain('api.api');
  });

  it('数字のゼロ埋めを保ち、0未満にはしないこと', () => {
    const stepped = (seed: string) =>
      deriveNames(seed, dictionary)
        .filter(({ pattern }) => pattern === '連番')
        .map(({ name }) => name);
    expect(stepped('web09')).toEqual(['web10', 'web08', 'web11', 'web07', 'web12', 'web06']);
    expect(stepped('web1')).toEqual(['web2', 'web0', 'web3', 'web4']);
  });
});

describe('sortBySeverity', () => {
  it('危険、警告、注意、圏外の順に並べること', () => {
    const judgements = ['tanaka', 'kanri-dev', 'jenkins-stg', 'admin'].map((name) => judge(name, dictionary));
    expect(sortBySeverity(judgements).map((judgement) => judgement.name)).toEqual([
      'admin',
      'jenkins-stg',
      'kanri-dev',
      'tanaka'
    ]);
  });
});

describe('sortJudgements', () => {
  const judgements = ['tanaka', 'kanri-dev', 'jenkins-stg', 'admin'].map((name) => judge(name, dictionary));

  it.each([
    ['severity', ['admin', 'jenkins-stg', 'kanri-dev', 'tanaka']],
    ['input', ['tanaka', 'kanri-dev', 'jenkins-stg', 'admin']],
    ['name', ['admin', 'jenkins-stg', 'kanri-dev', 'tanaka']]
  ] as const)('%s を指定すると、その順に並べること', (order, expected) => {
    expect(sortJudgements(judgements, order).map((judgement) => judgement.name)).toEqual(expected);
  });
});
