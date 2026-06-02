export const eurFmt = new Intl.NumberFormat("fr-FR", {
  style: "currency",
  currency: "EUR",
  maximumFractionDigits: 2,
});

export const eurFmt0 = new Intl.NumberFormat("fr-FR", {
  style: "currency",
  currency: "EUR",
  maximumFractionDigits: 0,
});

export const numFmt = new Intl.NumberFormat("fr-FR", {
  maximumFractionDigits: 0,
});

export const numFmt2 = new Intl.NumberFormat("fr-FR", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export const pctFmt = (n: number) => `${n.toFixed(1)} %`;

export function eur(n: number, decimals = 0): string {
  return (decimals === 0 ? eurFmt0 : eurFmt).format(n);
}

export function fmtDate(d?: Date | null): string {
  if (!d) return "—";
  return d.toLocaleDateString("fr-FR");
}
