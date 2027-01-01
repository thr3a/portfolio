import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import { deriveNames, explain, judge, parseNames, parseRanks, sortBySeverity, sortJudgements } from './judge';

const ranks = parseRanks(fs.readFileSync('public/data/subdomains-top1million-110000.txt', 'utf8'));
const levelOf = (name: string) => judge(name, ranks).level;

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

describe('parseNames', () => {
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
  it('5,000位以内は危険、5,001位からは危険にしないこと', () => {
    const names = [...ranks.keys()];
    expect(levelOf(names[4999])).toBe('danger');
    expect(levelOf(names[5000])).not.toBe('danger');
  });

  it('リストになくても派生で作れる名前は警告にすること', () => {
    const result = judge('jenkins-stg', ranks);
    expect(result.level).toBe('warning');
    expect(result.rank).toBeNull();
    expect(result.derivations).toContainEqual({
      pattern: '{{sub}}-{{word}}',
      seed: 'jenkins',
      seedRank: 272,
      token: 'stg'
    });
  });

  it('元の名前が110,000位以内なら警告にすること', () => {
    expect(levelOf('argocd-dev')).toBe('warning');
  });

  it('派生で作れる名前は、リストに載っていても注意より警告を優先すること', () => {
    expect(judge('grafana-dev', ranks)).toMatchObject({ level: 'warning', rank: 77666 });
  });

  it('リストの下位にだけ載っている名前は注意にすること', () => {
    expect(levelOf('airflow')).toBe('caution');
  });

  it('どちらにも該当しない名前は圏外にすること', () => {
    expect(levelOf('tanaka')).toBe('none');
  });

  it('元の名前がリストになくても、分解できれば注意にすること', () => {
    const result = judge('kanri2', ranks);
    expect(result.level).toBe('caution');
    expect(result.derivations).toEqual([{ pattern: '{{sub}}{{number}}', seed: 'kanri', seedRank: null, token: '2' }]);
  });

  it.each(['kanri-dev', 'dev-kanri', 'kanri.dev', 'dev.kanri', 'us-east-1.kanri', 'kanri-dev2', 'kanri2024'])(
    '元の名前がリストにない %s は注意にすること',
    (name) => {
      expect(levelOf(name)).toBe('caution');
    }
  );

  it.each(['kanridev', 'nyukin', 'kanri-2', 'kanri99', 'kanri2025', 'x7k2p', 'x7k2p9', 'q8zr4-dev', 'kanri2-dev'])(
    '元の名前がリストになく、型にも合わない %s は圏外にすること',
    (name) => {
      expect(levelOf(name)).toBe('none');
    }
  );
});

describe('explain', () => {
  // 太字の部分を ** で囲んだ文字列にして比べる
  const explainAsText = (name: string): string | null =>
    explain(judge(name, ranks))
      ?.map(({ text, bold }) => (bold ? `**${text}**` : text))
      .join('') ?? null;

  it.each([
    ['www', 'SecListsの上位5000に登録'],
    ['gitlab', 'SecListsの上位5000に登録'],
    ['grafana-dev', '**grafana**(79位) + 末尾の**dev**は推測されやすい'],
    ['jenkins-stg', '**jenkins**(272位) + 末尾の**stg**は推測されやすい'],
    ['kanri2', 'kanriはリスト外だが末尾の**2**は推測されやすい'],
    ['dev-kanri', 'kanriはリスト外だが先頭の**dev**は推測されやすい'],
    ['kanri-dev.tanaka', 'kanri.tanakaはリスト外だが途中の**dev**は推測されやすい'],
    ['airflow', 'SecListsの上位110000に登録'],
    ['tanaka', null],
    ['x7k2p', null]
  ])('%s の解説は「%s」になること', (name, expected) => {
    expect(explainAsText(name)).toBe(expected);
  });
});

describe('deriveNames', () => {
  it.each(['kanri', 'kanri.stg'])('%s から生成した名前は、すべて元の名前からの派生として検出されること', (seed) => {
    const derivedNames = deriveNames(seed);
    const missed = derivedNames.filter((derived) => judge(derived.name, new Map([[seed, 1]])).level !== 'warning');
    expect(missed).toEqual([]);
  });

  it('重複と元の名前自身を含まないこと', () => {
    const names = deriveNames('api').map((derived) => derived.name);
    expect(new Set(names).size).toBe(names.length);
    expect(names).not.toContain('api');
  });
});

describe('sortBySeverity', () => {
  it('危険、警告、注意、圏外の順に並べること', () => {
    const judgements = ['tanaka', 'airflow', 'jenkins-stg', 'admin'].map((name) => judge(name, ranks));
    expect(sortBySeverity(judgements).map((judgement) => judgement.name)).toEqual([
      'admin',
      'jenkins-stg',
      'airflow',
      'tanaka'
    ]);
  });
});

describe('sortJudgements', () => {
  const judgements = ['tanaka', 'airflow', 'jenkins-stg', 'admin'].map((name) => judge(name, ranks));

  it.each([
    ['severity', ['admin', 'jenkins-stg', 'airflow', 'tanaka']],
    ['input', ['tanaka', 'airflow', 'jenkins-stg', 'admin']],
    ['name', ['admin', 'airflow', 'jenkins-stg', 'tanaka']]
  ] as const)('%s を指定すると、その順に並べること', (order, expected) => {
    expect(sortJudgements(judgements, order).map((judgement) => judgement.name)).toEqual(expected);
  });
});
