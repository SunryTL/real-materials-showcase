import { compareFamilies } from '../../lib/material-order.mjs';
import type { ExplorerRecord } from './explorer-data';
export type MaterialClassification = {
  material_system?: string; canonical_host?: string; host_formula?: string; classification_formula?: string;
  source_family?: string; series_label?: string | null; phase_status?: string; material_tags?: string[];
  activator?: string; codopants?: string[]; source_codopant_elements?: string; additives?: string[];
  occupancy_evidence?: { element: string; site: string; source: string; confidence: string }[];
  classification_basis?: string; source_ref?: string; classification_version?: string; sort_order?: number;
};
export type TaxonomyIndex = { version: string; by_sample_id: Record<string, MaterialClassification & { family: string }> };
export const taxonomyRoot = `${import.meta.env.BASE_URL}workbench/public-data/taxonomy/`;
export function compareMaterialRecords(a: ExplorerRecord,b: ExplorerRecord) {
  return compareFamilies(a.family,b.family)||(a.sort_order??1e9)-(b.sort_order??1e9)||a.sample_id.localeCompare(b.sample_id);
}
export function applyMaterialTaxonomy<T extends ExplorerRecord>(records:T[],index:TaxonomyIndex):T[] {
  return records.map(record=>{const entry=index.by_sample_id[record.sample_id];if(!entry)throw new Error(`样品分类缺少映射：${record.sample_id}`);return {...record,...entry,source_family:record.family};}).sort(compareMaterialRecords);
}
