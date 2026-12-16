// Utilitários canônicos de normalização de texto e slug de municípios/territórios (uso em cliente, scripts e testes).

export function normalizarTexto(s: string): string {
  return String(s || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

export function cidadeSlug(nome: string): string {
  return normalizarTexto(nome)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}
