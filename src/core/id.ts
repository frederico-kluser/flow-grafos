/** Geração de ids: UUID para entidades internas, slug legível para nós (a IA referencia ids). */

export function generateId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID();
  }
  return `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

/** "Ciclo de Calvin" -> "n-ciclo-de-calvin" */
export function slugId(label: string): string {
  const slug = label
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return `n-${slug || generateId().slice(0, 8)}`;
}

/** Id determinístico de aresta: deduplica add_edge repetido do modelo. */
export function edgeId(source: string, target: string): string {
  return `e:${source}->${target}`;
}
