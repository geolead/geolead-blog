// GL-243: jeden host kanoniczny dla encji GeoLead.
// Każdy adres *.pages.dev (alias produkcyjny geolead-blog.pages.dev oraz adresy
// konkretnych deploymentów, np. 61a0352a.geolead-blog.pages.dev) dostaje 301 na geolead.pl.
// Powód: lustrzana kopia serwisu z "index,follow" rozmywa Entity Salience w crawlerach AI
// (RAG często ignoruje rel=canonical) i zaśmieca GA4 obcym hostem.
const CANONICAL_ORIGIN = 'https://geolead.pl';

// GL-260: przeniesione adresy (301). Klucze bez końcowego ukośnika.
const MOVED = {
  '/blog/audyt-widocznosci-w-ai': '/audyt-widocznosci-w-ai/',
};

// GL-261: Markdown dla agentów AI (odpowiednik Cloudflare "Markdown for Agents", plan Free).
// Klient z "Accept: text/markdown" dostaje pod tym samym URL-em wersję .md wygenerowaną przy buildzie.
const CONTENT_SIGNAL = 'ai-train=yes, search=yes, ai-input=yes';

/** Ścieżka HTML -> ścieżka pliku .md w dist (null = brak wersji Markdown). */
function markdownPath(pathname) {
  if (pathname === '/' || pathname === '/index.html') return '/llms.txt';
  if (pathname === '/blog/' || pathname === '/slownik/') return pathname + 'index.md';
  const m = pathname.match(/^\/(blog|slownik)\/([a-z0-9-]+)\/?$/);
  if (m) return `/${m[1]}/${m[2]}.md`;
  if (/^\/audyt-widocznosci-w-ai\/?$/.test(pathname)) return '/audyt-widocznosci-w-ai.md';
  return null;
}

/** Ścieżka .md -> kanoniczny URL HTML. */
function htmlUrlFor(mdPath) {
  if (mdPath === '/llms.txt') return CANONICAL_ORIGIN + '/';
  return CANONICAL_ORIGIN + mdPath.replace(/index\.md$/, '').replace(/\.md$/, '/');
}

function wantsMarkdown(request) {
  return /\btext\/markdown\b/i.test(request.headers.get('Accept') || '');
}

/** Przybliżona liczba tokenów (~4 znaki/token), jak nagłówek x-markdown-tokens w Cloudflare. */
const estimateTokens = (text) => Math.ceil(text.length / 4);

function markdownResponse(text, canonical) {
  return new Response(text, {
    headers: {
      'Content-Type': 'text/markdown; charset=utf-8',
      'Vary': 'Accept',
      'x-markdown-tokens': String(estimateTokens(text)),
      'Content-Signal': CONTENT_SIGNAL,
      'Link': `<${canonical}>; rel="canonical"`,
      // Wersje .md nie mają konkurować z HTML w indeksie wyszukiwarek.
      'X-Robots-Tag': 'noindex, follow',
      'Cache-Control': 'public, max-age=3600',
    },
  });
}

export async function onRequest({ request, next, env }) {
  const url = new URL(request.url);
  if (url.hostname.endsWith('.pages.dev')) {
    return Response.redirect(CANONICAL_ORIGIN + url.pathname + url.search, 301);
  }
  const moved = MOVED[url.pathname.replace(/\/+$/, '')];
  if (moved) {
    return Response.redirect(CANONICAL_ORIGIN + moved + url.search, 301);
  }

  // GL-261: bezpośrednie wejście na plik .md -> poprawne nagłówki Markdown.
  if (url.pathname.endsWith('.md')) {
    const res = await next();
    if (!res.ok) return res;
    return markdownResponse(await res.text(), htmlUrlFor(url.pathname));
  }

  const mdPath = markdownPath(url.pathname);

  // GL-261: negocjacja treści — ten sam URL, wersja Markdown.
  if (mdPath && wantsMarkdown(request) && (request.method === 'GET' || request.method === 'HEAD')) {
    try {
      const asset = await env.ASSETS.fetch(new URL(mdPath, url.origin));
      if (asset.ok) {
        return markdownResponse(await asset.text(), htmlUrlFor(mdPath));
      }
    } catch (_) {
      // brak pliku .md -> zwykły HTML poniżej
    }
  }

  const res = await next();

  // GL-261: HTML z wersją Markdown ogłasza ją w nagłówkach (discovery dla agentów).
  if (mdPath && res.ok && (res.headers.get('Content-Type') || '').includes('text/html')) {
    const out = new Response(res.body, res);
    out.headers.append('Vary', 'Accept');
    out.headers.append('Link', `<${CANONICAL_ORIGIN}${mdPath}>; rel="alternate"; type="text/markdown"`);
    return out;
  }
  return res;
}
