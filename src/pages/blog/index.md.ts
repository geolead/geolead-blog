// GL-261: /blog/index.md — spis artykułów w Markdown (serwowany pod /blog/ dla Accept: text/markdown).
import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { SITE, buildMarkdown, mdResponse } from '../../utils/markdown';

export const GET: APIRoute = async () => {
  const posts = (await getCollection('blog', ({ data }) => !data.draft)).sort(
    (a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf(),
  );
  const list = posts
    .map((p) => {
      const slug = p.id.replace(/\.md$/, '');
      return `- [${p.data.title}](${SITE}/blog/${slug}/): ${p.data.description}`;
    })
    .join('\n');
  return mdResponse(
    buildMarkdown(
      {
        title: 'Blog GeoLead — Generative Engine Optimization (GEO)',
        description: 'Artykuły o widoczności firm w ChatGPT, Perplexity, Gemini i Google AI Overviews.',
        url: `${SITE}/blog/`,
      },
      list,
    ),
  );
};
