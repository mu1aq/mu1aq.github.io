import rss from '@astrojs/rss';
import { getCollection } from 'astro:content';

// Title/date/description only — never the body, so locked posts stay locked.
export async function GET(context) {
  const posts = (await getCollection('posts', ({ data }) => !data.draft)).sort(
    (a, b) => b.data.date.valueOf() - a.data.date.valueOf()
  );
  return rss({
    title: 'mu1aq — dev blog',
    description: 'mu1aq dev blog — security research notes',
    site: context.site,
    trailingSlash: true,
    items: posts.map((post) => ({
      title: post.data.title,
      pubDate: post.data.date,
      description: post.data.description ?? '',
      categories: post.data.tags,
      author: post.data.author,
      link: `/blog/posts/${post.id}/`,
    })),
    customData: '<language>ko</language>',
  });
}
