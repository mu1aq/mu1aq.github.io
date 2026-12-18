// One post can ship two bodies: <slug> (Korean) and <slug>__en (English, from
// "<slug>.en.mdx" or "<slug>/index.en.mdx" — see generateId in content.config.ts).
// Both are in the same collection, so every listing has to drop the __en half.
import type { CollectionEntry } from 'astro:content';

export type Post = CollectionEntry<'posts'>;
export const EN_SUFFIX = '__en';

export const isEn = (p: Post) => p.id.endsWith(EN_SUFFIX);

/** Korean posts (the ones that own a URL), newest first, plus a lookup for their English twin. */
export function splitByLang(all: Post[]) {
  const ko = all.filter((p) => !isEn(p)).sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
  const en = new Map(all.filter(isEn).map((p) => [p.id.slice(0, -EN_SUFFIX.length), p]));
  return { ko, en };
}

/** Visible UI strings that are not already English. */
export const UI = {
  empty: { ko: '아직 글이 없습니다.', en: 'No posts yet.' },
  filterEmpty: { ko: '이 카테고리에는 아직 글이 없습니다.', en: 'Nothing in this category yet.' },
  noTranslation: { ko: '', en: 'No English version of this post yet — showing the Korean one.' },
} as const;
