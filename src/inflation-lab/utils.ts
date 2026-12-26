export const findByYearOrLatest = <T extends { year: number }>(data: T[], year: number): T | undefined =>
  data
    .filter((d) => d.year <= year)
    .reduce<T | undefined>((latest, d) => (latest && latest.year >= d.year ? latest : d), undefined);
