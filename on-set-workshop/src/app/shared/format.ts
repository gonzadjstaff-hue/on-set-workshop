/** Formatea pesos argentinos: 250000 -> "$250.000". */
export function formatARS(amount: number): string {
  return '$' + Math.round(amount).toLocaleString('es-AR');
}
