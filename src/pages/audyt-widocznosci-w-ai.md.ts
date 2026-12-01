// GL-261: /audyt-widocznosci-w-ai.md — wersja Markdown strony ofertowej Audytu Start.
import type { APIRoute } from 'astro';
import raw from './audyt-widocznosci-w-ai.md?raw';
import { SITE, buildMarkdown, mdResponse, stripFrontmatter } from '../utils/markdown';

const fm = (key: string) => raw.match(new RegExp(`^${key}:\\s*["']?(.+?)["']?\\s*$`, 'm'))?.[1];

export const GET: APIRoute = () =>
  mdResponse(
    buildMarkdown(
      {
        title: fm('title') ?? 'Audyt widoczności w AI — GeoLead',
        description: fm('description'),
        url: `${SITE}/audyt-widocznosci-w-ai/`,
      },
      stripFrontmatter(raw),
    ),
  );
