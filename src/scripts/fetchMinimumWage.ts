// Excel に収録されているのは2002年度以降のみのため、それより前の行は既存 CSV の値を残す
import fs from 'node:fs';
import path from 'node:path';
import { inflateRawSync } from 'node:zlib';

type MinimumWage = {
  prefecture: string;
  prefectureEn: string;
  year: number;
  minimumWage: number;
};

type Cells = Map<string, string>;

const STATS_PAGE_URL = 'https://www.mhlw.go.jp/stf/seisakunitsuite/bunya/toukei_00001.html';
const LINK_TEXT = '都道府県別最低賃金額';
const CSV_PATH = path.join(process.cwd(), 'public/data/minimum_wage.csv');
const CSV_HEADER = 'prefecture,prefecture_en,year,minimum_wage';
const NATIONAL_AVERAGE = '全国加重平均';
// 47都道府県 + 全国加重平均
const REGION_COUNT = 48;

const fetchOk = async (url: string): Promise<Response> => {
  const response = await fetch(url, { signal: AbortSignal.timeout(30_000) });
  if (!response.ok) {
    throw new Error(`取得に失敗しました: ${response.status} ${url}`);
  }
  return response;
};

// Excel の URL は更新のたびに変わりうるため、統計ページのリンクから探す
const findExcelUrl = (html: string): string => {
  const links = html.matchAll(/<a\s[^>]*href="([^"]+\.xlsx)"[^>]*>([\s\S]*?)<\/a>/g);
  for (const [, href, label] of links) {
    if (label.replace(/<[^>]*>/g, '').includes(LINK_TEXT)) {
      return new URL(href, STATS_PAGE_URL).href;
    }
  }
  throw new Error(`「${LINK_TEXT}」の Excel リンクが見つかりません: ${STATS_PAGE_URL}`);
};

// xlsx は ZIP 形式のため、セントラルディレクトリをたどって必要なファイルだけ取り出す
const readZipEntry = (zip: Buffer, name: string): string => {
  const endOffset = zip.lastIndexOf(Buffer.from('PK\x05\x06', 'latin1'));
  if (endOffset === -1) {
    throw new Error('Excel ファイルの形式が不正です');
  }

  const entryCount = zip.readUInt16LE(endOffset + 10);
  let offset = zip.readUInt32LE(endOffset + 16);

  for (let i = 0; i < entryCount; i++) {
    const method = zip.readUInt16LE(offset + 10);
    const compressedSize = zip.readUInt32LE(offset + 20);
    const nameLength = zip.readUInt16LE(offset + 28);
    const extraLength = zip.readUInt16LE(offset + 30);
    const commentLength = zip.readUInt16LE(offset + 32);
    const localOffset = zip.readUInt32LE(offset + 42);
    const entryName = zip.toString('utf8', offset + 46, offset + 46 + nameLength);

    if (entryName === name) {
      const dataStart = localOffset + 30 + zip.readUInt16LE(localOffset + 26) + zip.readUInt16LE(localOffset + 28);
      const data = zip.subarray(dataStart, dataStart + compressedSize);
      return (method === 0 ? data : inflateRawSync(data)).toString('utf8');
    }
    offset += 46 + nameLength + extraLength + commentLength;
  }
  throw new Error(`Excel 内に ${name} がありません`);
};

const parseSharedStrings = (xml: string): string[] =>
  [...xml.matchAll(/<si>([\s\S]*?)<\/si>/g)].map(([, item]) =>
    // rPh はふりがななので除外する
    [...item.replace(/<rPh[\s\S]*?<\/rPh>/g, '').matchAll(/<t(?:\s[^>]*)?>([^<]*)<\/t>/g)]
      .map(([, text]) => text)
      .join('')
  );

// 「A5」のようなセル番地をキーにした Map へ変換する
const parseCells = (xml: string, sharedStrings: string[]): Cells => {
  const cells: Cells = new Map();
  for (const [, attributes, body] of xml.matchAll(/<c\s([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
    const ref = attributes.match(/\br="([A-Z]+\d+)"/)?.[1];
    const value = body?.match(/<v>([^<]*)<\/v>/)?.[1];
    if (ref === undefined || value === undefined) {
      continue;
    }
    cells.set(ref, /\bt="s"/.test(attributes) ? sharedStrings[Number(value)] : value);
  }
  return cells;
};

const parseCsv = (text: string): MinimumWage[] =>
  text
    .trim()
    .split('\n')
    .slice(1)
    .map((line) => {
      const [prefecture, prefectureEn, year, minimumWage] = line.trim().split(',');
      return { prefecture, prefectureEn, year: Number(year), minimumWage: Number(minimumWage) };
    });

// 1列目が地域名、2列目以降が年度ごとの金額の表を縦持ちに変換する
const extractWages = (cells: Cells, englishNames: Map<string, string>): MinimumWage[] => {
  const years = [...cells].flatMap(([ref, value]) => {
    const year = value.match(/^(\d{4})年度$/)?.[1];
    return year === undefined ? [] : [{ column: ref.replace(/\d+/, ''), year: Number(year) }];
  });

  return [...cells].flatMap(([ref, value]) => {
    const row = ref.match(/^A(\d+)$/)?.[1];
    const label = value.replace(/\s/g, '');
    const prefecture = label.startsWith(NATIONAL_AVERAGE) ? NATIONAL_AVERAGE : label;
    const prefectureEn = englishNames.get(prefecture);
    if (row === undefined || prefectureEn === undefined) {
      return [];
    }
    return years.map(({ column, year }) => ({
      prefecture,
      prefectureEn,
      year,
      // 全国加重平均には端数付きの年度があるため整数に丸める
      minimumWage: Math.round(Number(cells.get(`${column}${row}`)))
    }));
  });
};

// Excel のレイアウト変更などで壊れたデータを書き込まないための検証
const validate = (wages: MinimumWage[]): void => {
  const regions = new Set(wages.map((wage) => wage.prefecture));
  const years = new Set(wages.map((wage) => wage.year));
  if (regions.size !== REGION_COUNT || wages.length !== REGION_COUNT * years.size) {
    throw new Error(`件数が想定と異なります: ${regions.size}地域 / ${years.size}年度 / ${wages.length}件`);
  }

  const invalid = wages.find(({ minimumWage }) => !(minimumWage >= 500 && minimumWage <= 5000));
  if (invalid) {
    throw new Error(`金額が不正です: ${invalid.prefecture} ${invalid.year}年度 ${invalid.minimumWage}`);
  }
};

const main = async () => {
  const existing = parseCsv(fs.readFileSync(CSV_PATH, 'utf-8'));
  const englishNames = new Map(existing.map((wage) => [wage.prefecture, wage.prefectureEn]));

  const excelUrl = findExcelUrl(await (await fetchOk(STATS_PAGE_URL)).text());
  console.log(`取得元: ${excelUrl}`);

  const zip = Buffer.from(await (await fetchOk(excelUrl)).arrayBuffer());
  const sharedStrings = parseSharedStrings(readZipEntry(zip, 'xl/sharedStrings.xml'));
  const cells = parseCells(readZipEntry(zip, 'xl/worksheets/sheet1.xml'), sharedStrings);
  const fetched = extractWages(cells, englishNames);
  validate(fetched);

  const fetchedYears = new Set(fetched.map((wage) => wage.year));
  const kept = existing.filter((wage) => !fetchedYears.has(wage.year));

  // 地域は既存 CSV の並び順、年度は新しい順
  const regionOrder = [...englishNames.keys()];
  const merged = [...fetched, ...kept].sort(
    (a, b) => regionOrder.indexOf(a.prefecture) - regionOrder.indexOf(b.prefecture) || b.year - a.year
  );

  const lines = merged.map((wage) => [wage.prefecture, wage.prefectureEn, wage.year, wage.minimumWage].join(','));
  fs.writeFileSync(CSV_PATH, `${[CSV_HEADER, ...lines].join('\n')}\n`);

  console.log(`公式データ: ${Math.min(...fetchedYears)}〜${Math.max(...fetchedYears)}年度 ${fetched.length}件`);
  console.log(`既存 CSV から維持: ${kept.length}件`);
  console.log(`合計 ${merged.length}件を書き込みました: ${CSV_PATH}`);
};

await main();
