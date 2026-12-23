// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

// Na Vercel, usa o endereço que estiver valendo em produção (o domínio próprio, quando for ligado), para
// a prévia do link funcionar também antes do lançamento.
const naVercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;

// https://astro.build/config
export default defineConfig({
  site: naVercel ? `https://${naVercel}` : 'https://leonardotostes.com.br',

  // PT fica na raiz (/), EN em /en e ES em /es.
  // Não há redirecionamento automático: o site só sugere o idioma do navegador.
  i18n: {
    defaultLocale: 'pt',
    locales: ['pt', 'en', 'es'],
    routing: {
      prefixDefaultLocale: false,
    },
  },

  integrations: [
    sitemap({
      i18n: { defaultLocale: 'pt', locales: { pt: 'pt-BR', en: 'en', es: 'es' } },
    }),
  ],

  vite: {
    plugins: [tailwindcss()],
  },
});
