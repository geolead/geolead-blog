// GL-261: /slownik/<slug>.md — wersja Markdown hasła słownika dla agentów AI.
import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { SITE, buildMarkdown, mdResponse } from '../../utils/markdown';

export async function getStaticPaths() {
  const terms = await getCollection('slownik', ({ data }) => !data.draft);
  return terms.map((term) => ({
    params: { slug: term.id.replace(/\.md$/, '') },
    props: { term },
  }));
}

export const GET: APIRoute = ({ params, props }) => {
  const { term } = props as any;
  const d = term.data;
  const title = d.alternateName ? `${d.term} (${d.alternateName})` : d.term;
  return mdResponse(
    buildMarkdown(
      {
        title,
        description: d.description,
        url: `${SITE}/slownik/${params.slug}/`,
        pubDate: d.pubDate,
        updatedDate: d.updatedDate,
      },
      term.body ?? '',
    ),
  );
};
