import type { Dataset } from '../types/data';

export function webUrl(value?: string) {
  if (!value) return undefined;
  try {
    const url = new URL(value);
    return ['http:', 'https:'].includes(url.protocol) ? url.href : undefined;
  } catch {
    return undefined;
  }
}

export async function loadDataset(signal: AbortSignal): Promise<Dataset> {
  const response = await fetch('/data/manifest.json', { signal, cache: 'no-cache' });
  if (!response.ok) throw new Error('Manifest tidak tersedia');
  const manifest = await response.json();
  if (manifest.schemaVersion !== 1 || !/^[a-f0-9]{16}$/.test(manifest.datasetVersion) ||
      manifest.catalog !== 'catalog-' + manifest.datasetVersion + '.json') {
    throw new Error('Versi manifest tidak dikenali');
  }
  const catalog = await fetch('/data/' + manifest.catalog, { signal });
  if (!catalog.ok) throw new Error('Katalog tidak tersedia');
  const data: Dataset = await catalog.json();
  if (data.schemaVersion !== 1 || data.datasetVersion !== manifest.datasetVersion ||
      !Array.isArray(data.ingredients) || !Array.isArray(data.recipes) ||
      !data.recipes.length || data.recipes.length !== manifest.recipeCount ||
      !data.index?.idf || !data.index?.norms || !Array.isArray(data.index?.staples)) {
    throw new Error('Katalog atau indeks tidak sesuai');
  }
  return data;
}
