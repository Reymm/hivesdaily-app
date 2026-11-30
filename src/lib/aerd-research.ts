import dataset from './dataset.json';

/** BroncDaily Learn records, immutable and indexed by ID. Sources are named on every record. */
export const researchEducation = dataset.education;
export const researchResources = dataset.community_resources;
function byId<T extends { id: string }>(rows: T[]): Record<string, T> {
 return Object.fromEntries(rows.map(r => [r.id, r]));
}
export const contentById = { education: byId(researchEducation), resources: byId(researchResources) };
export function resourceLink(record: { access: string; url_or_null: string | null }) {
 return record.access === 'public' && record.url_or_null ? record.url_or_null : null;
}
