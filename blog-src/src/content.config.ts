import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const posts = defineCollection({
  loader: glob({
    // Either a flat file — "my-post.mdx" (slug = my-post) — or a folder with
    // "my-post/index.mdx" (slug = my-post; the folder lets images live next to
    // the post). Both work; use a folder only when the post has local images.
    // Password-locked posts go under "locked/" (gitignored); it isn't part of the slug.
    pattern: '**/*.{md,mdx}',
    base: './src/content/posts',
    // "<slug>.en.mdx" / "<slug>/index.en.mdx" is the English body of <slug>.
    // It gets the id "<slug>__en" so both live in one collection and pair up by
    // name; nothing but the post page renders the __en entries.
    generateId: ({ entry }) => {
      const noExt = entry.replace(/\.(md|mdx)$/, '').replace(/^locked\//, '');
      const isEn = /\.en$/.test(noExt);
      const slug = noExt.replace(/\.en$/, '').replace(/\/index$/, '');
      return isEn ? `${slug}__en` : slug;
    },
  }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      date: z.coerce.date(),
      author: z.string().default('mu1aq'),
      tags: z.array(z.string()).default([]),
      description: z.string().optional(),
      cover: image().optional(),
      draft: z.boolean().default(false),
      // fixed set on purpose: a free string would let "thought"/"thoughts" both
      // become categories and quietly split the filter a year from now
      categories: z
        .array(z.enum(['tech', 'thought', 'research', 'dev', 'series']))
        .default([]),
      password: z.string().optional(), // set → body is encrypted at build (see Locked.astro)
    }),
});

export const collections = { posts };
