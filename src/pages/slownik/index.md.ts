// GL-261: /slownik/index.md — spis haseł słownika GEO w Markdown (serwowany pod /slownik/).
import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { SITE, buildMarkdown, mdResponse } from '../../utils/markdown';

export const GET: APIRoute = async () => {
  const terms = (await getCollection('slownik', ({ data }) => !data.draft)).sort((a, b) =>
    a.data.term.localeCompare(b.data.term, 'pl'),
  );
  const list = terms
    .map((t) => {
      const slug = t.id.replace(/\.md$/, '');
      return `- [${t.data.term}](${SITE}/slownik/${slug}/): ${t.data.description}`;
    })
    .join('\n');
  return mdResponse(
    buildMarkdown(
      {
        title: 'Słownik GEO — GeoLead',
        description: 'Definicje pojęć Generative Engine Optimization: encje, RAG, Entity Salience, JSON-LD i inne.',
        url: `${SITE}/slownik/`,
      },
      list,
    ),
  );
};
