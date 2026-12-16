/* What a review file holds, and the rules for changing one. Shared by the website and by the
   dev server that saves it (dev/reviewsApi.ts). */

/** What a tag says about a site. It decides the label in the training download. */
export type TagStatus = 'mine' | 'not_mine' | 'unsure' | 'note';
export interface Tag { id: string; name: string; color: string; status: TagStatus; meaning: string }

/** How far the reviewer has got with a site. `todo` is never stored: it means there is no entry yet. */
export type SiteStatus = 'todo' | 'reviewed' | 'check';
export interface SiteReview { status: SiteStatus; tags: string[]; note: string; updated: string }

/** One person's review: reviews/<slug>.json. Only that person edits it, so git never has to merge it. */
export interface Review { slug: string; name: string; created: string; tags: Tag[]; sites: Record<string, SiteReview> }

export const TAG_STATUSES: TagStatus[] = ['mine', 'not_mine', 'unsure', 'note'];
const SITE_STATUSES: SiteStatus[] = ['todo', 'reviewed', 'check'];

/** Every review starts with the same tags, so two people's reviews can be compared later. */
export const STARTER_TAGS: Tag[] = [
  { id: 'iron-mine', name: 'Iron mine', color: '#ff6a2b', status: 'mine', meaning: 'Iron ore is mined here.' },
  { id: 'manganese-mine', name: 'Manganese mine', color: '#b57bff', status: 'mine', meaning: 'Manganese is mined here, not iron.' },
  { id: 'other-mine', name: 'Other mine', color: '#a3e635', status: 'mine', meaning: 'A mine for another mineral, such as coal or limestone.' },
  { id: 'power-plant', name: 'Power plant', color: '#38bdf8', status: 'not_mine', meaning: 'A power station or its ash ponds, with no mine.' },
  { id: 'factory', name: 'Factory', color: '#2dd4bf', status: 'not_mine', meaning: 'A steel, cement or other plant, with no mine.' },
  { id: 'not-a-mine', name: 'Not a mine', color: '#ff5c7a', status: 'not_mine', meaning: 'Anything else that is not a mine.' },
  { id: 'cannot-tell', name: "Can't tell", color: '#f5f0e1', status: 'unsure', meaning: 'The image is not clear enough to decide.' },
];

export class ReviewError extends Error {}

export const slugify = (text: string) =>
  text.normalize('NFKD').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);

const text = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

/** Checks a tag list. Existing ids are kept when a tag is renamed, so sites stay tagged. */
export function cleanTags(input: unknown): Tag[] {
  if (!Array.isArray(input)) throw new ReviewError('The tag list is missing.');
  const ids = new Set<string>(), names = new Set<string>();
  const kept = new Set(input.map((t: Partial<Tag>) => t?.id).filter(Boolean));
  return input.map((t: Partial<Tag>) => {
    const name = text(t?.name, 40);
    if (!name) throw new ReviewError('Every tag needs a name.');
    if (names.has(name.toLowerCase())) throw new ReviewError(`There are two tags called "${name}".`);
    if (!/^#[0-9a-f]{6}$/i.test(t.color ?? '')) throw new ReviewError(`"${name}" needs a colour.`);
    if (!TAG_STATUSES.includes(t.status as TagStatus)) throw new ReviewError(`"${name}" needs a status.`);
    const base = slugify(name) || 'tag';
    let id = text(t.id, 60);
    for (let n = 1; !id; n++) {
      const next = n === 1 ? base : `${base}-${n}`;
      if (!kept.has(next) && !ids.has(next)) id = next;
    }
    if (ids.has(id)) throw new ReviewError(`Two tags share the id "${id}".`);
    ids.add(id); names.add(name.toLowerCase());
    return { id, name, color: t.color!.toLowerCase(), status: t.status as TagStatus, meaning: text(t.meaning, 300) };
  });
}

/** Checks one site's entry. Returns null when there is nothing left to store. */
export function cleanSite(input: Partial<SiteReview>, tags: Tag[], now: string): SiteReview | null {
  if (!SITE_STATUSES.includes(input.status as SiteStatus)) throw new ReviewError('The review status is not valid.');
  const chosen = new Set(Array.isArray(input.tags) ? input.tags : []);
  const entry: SiteReview = {
    status: input.status as SiteStatus,
    tags: tags.map((t) => t.id).filter((id) => chosen.has(id)),
    note: text(input.note, 2000),
    updated: now,
  };
  return entry.status === 'todo' && !entry.tags.length && !entry.note ? null : entry;
}

export function parseReview(slug: string, raw: string): Review {
  const d = JSON.parse(raw) as Partial<Review>;
  const tags = cleanTags(d.tags);
  const sites: Review['sites'] = {};
  for (const [id, s] of Object.entries(d.sites ?? {})) {
    const entry = cleanSite(s, tags, s.updated ?? '');
    if (entry) sites[id] = entry;
  }
  return { slug, name: text(d.name, 40) || slug, created: d.created ?? '', tags, sites };
}

/** One tag and one site per line, in a fixed order, so git shows exactly what changed. */
export function formatReview(r: Review): string {
  const lines = (items: string[]) => (items.length ? `\n    ${items.join(',\n    ')}\n  ` : '');
  const ids = Object.keys(r.sites).sort();
  return `{
  "name": ${JSON.stringify(r.name)},
  "created": ${JSON.stringify(r.created)},
  "tags": [${lines(r.tags.map((t) => JSON.stringify(t)))}],
  "sites": {${lines(ids.map((id) => `${JSON.stringify(id)}: ${JSON.stringify(r.sites[id])}`))}}
}
`;
}
