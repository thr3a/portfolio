# インフレーションラボ

## データ取得元

### 最低賃金（`public/data/minimum_wage.csv`）

- 2002年度以降: 厚生労働省 [都道府県別最低賃金額（Excel）](https://www.mhlw.go.jp/stf/seisakunitsuite/bunya/toukei_00001.html)
- 2001年度以前: バイト求人ネット [最低賃金データ](https://parttime00.com/saiteitingin/1977year/)（厚生労働省のデータを元に編集されたもの）

### ビッグマック価格（`public/data/bigmac_price.csv`）

- The Economist [big-mac-data](https://github.com/TheEconomist/big-mac-data)

### 最低賃金の更新方法

```sh
node --import tsx ./src/scripts/fetchMinimumWage.ts
```

2002年度以降は厚生労働省の Excel から取得します。Excel に収録されていない2001年度以前の行は、既存 CSV の値をそのまま残します。
