export const formatCount = (value: number) => value.toLocaleString("pt-BR");

// "1 linha", "1.200 linhas".
export const countOf = (value: number, one: string, many: string) =>
  `${formatCount(value)} ${value === 1 ? one : many}`;
