// Formatação de números em português do Brasil, usada nas páginas do Laboratório.
const reais0 = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
const reais2f = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const num0 = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 });
const num1 = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

export const reais = (n: number) => reais0.format(n);
/** Com centavos, para preços unitários. */
export const reais2 = (n: number) => reais2f.format(n);
export const numero = (n: number) => num0.format(n);
export const pct = (n: number) => `${num1.format(n)}%`;
export const horas = (n: number) => `${num1.format(n)} h`;
/** R$ 667 mil, R$ 1,2 mi: para números grandes em destaque. */
export function reaisCurto(n: number) {
  if (n >= 1_000_000) return `R$ ${num1.format(n / 1_000_000)} mi`;
  if (n >= 1_000) return `R$ ${num0.format(n / 1_000)} mil`;
  return reais(n);
}
