import type { APIRoute } from 'astro';

/** Libera os buscadores e aponta o mapa do site. Antes do lançamento, quem esconde o site é o `noindex`. */
export const GET: APIRoute = ({ site }) =>
  new Response(`User-agent: *\nAllow: /\n\nSitemap: ${new URL('sitemap-index.xml', site)}\n`);
