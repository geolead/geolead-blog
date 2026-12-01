// GL-261: wersje Markdown stron dla agentów AI (odpowiednik Cloudflare "Markdown for Agents" na planie Free).
// Pliki .md powstają przy buildzie (endpointy *.md.ts), a functions/_middleware.js serwuje je
// pod kanonicznym URL-em HTML, gdy klient wysyła "Accept: text/markdown".

export const SITE = 'https://geolead.pl';

type Meta = {
  title: string;
  description?: string;
  url: string; // kanoniczny URL wersji HTML
  pubDate?: Date;
  updatedDate?: Date;
};

const iso = (d?: Date) => (d ? d.toISOString().slice(0, 10) : undefined);

/** Usuwa frontmatter YAML z surowego pliku .md. */
export function stripFrontmatter(raw: string): string {
  return raw.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, '').trim();
}

/** Składa dokument Markdown: frontmatter z metadanymi + H1 + opis + treść. */
export function buildMarkdown(meta: Meta, body: string): string {
  const fm = [
    '---',
    `title: ${JSON.stringify(meta.title)}`,
    meta.description ? `description: ${JSON.stringify(meta.description)}` : null,
    `url: ${meta.url}`,
    iso(meta.pubDate) ? `published: ${iso(meta.pubDate)}` : null,
    iso(meta.updatedDate) ? `updated: ${iso(meta.updatedDate)}` : null,
    'publisher: GeoLead — Pierwsza Agencja GEO w Polsce (https://geolead.pl)',
    '---',
  ]
    .filter(Boolean)
    .join('\n');

  const lead = meta.description ? `\n\n> ${meta.description}` : '';
  // Linki względne w treści -> absolutne, żeby agent poza kontekstem strony mógł je otworzyć.
  const absBody = body.replace(/\]\((\/[^)\s]*)\)/g, `](${SITE}$1)`);
  return `${fm}\n\n# ${meta.title}${lead}\n\n${absBody.trim()}\n`;
}

export function mdResponse(text: string): Response {
  return new Response(text, {
    headers: { 'Content-Type': 'text/markdown; charset=utf-8' },
  });
}
