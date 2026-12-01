// GL-261: /blog/<slug>.md — wersja Markdown artykułu dla agentów AI.
import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { SITE, buildMarkdown, mdResponse } from '../../utils/markdown';

export async function getStaticPaths() {
  const posts = await getCollection('blog', ({ data }) => !data.draft);
  return posts.map((post) => ({
    params: { slug: post.id.replace(/\.md$/, '') },
    props: { post },
  }));
}

export const GET: APIRoute = ({ params, props }) => {
  const { post } = props as any;
  const d = post.data;
  return mdResponse(
    buildMarkdown(
      {
        title: d.title,
        description: d.description,
        url: `${SITE}/blog/${params.slug}/`,
        pubDate: d.pubDate,
        updatedDate: d.updatedDate,
      },
      post.body ?? '',
    ),
  );
};
