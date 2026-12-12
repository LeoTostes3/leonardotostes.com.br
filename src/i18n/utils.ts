import { getRelativeLocaleUrl } from 'astro:i18n';
import { languages, langs, routes, ui, type Lang, type UiKey } from './ui';

/** Devolve a função de tradução dos textos fixos de um idioma. */
export function useTranslations(lang: Lang) {
  return (key: UiKey): string => ui[lang][key];
}

/**
 * Monta a URL de uma página num idioma.
 * - `localizedPath('en')` → `/en/`
 * - `localizedPath('es', 'projetos', 'meu-projeto')` → `/es/proyectos/meu-projeto/`
 */
export function localizedPath(lang: Lang, route?: keyof typeof routes, slug?: string): string {
  const parts = [route ? routes[route][lang] : '', slug ?? ''].filter(Boolean);
  return getRelativeLocaleUrl(lang, parts.join('/'));
}

/** Mesma página em todos os idiomas, para o seletor e para o hreflang. */
export function alternates(route?: keyof typeof routes, slug?: string) {
  return langs.map((lang) => ({ lang, href: localizedPath(lang, route, slug) }));
}

/** Formata "2009-03" como "mar. de 2009" / "Mar 2009" / "mar 2009". */
export function formatMonth(lang: Lang, yyyyMm: string): string {
  const [year, month] = yyyyMm.split('-').map(Number);
  return new Intl.DateTimeFormat(languages[lang].intl, { month: 'short', year: 'numeric', timeZone: 'UTC' }).format(
    new Date(Date.UTC(year, month - 1, 1)),
  );
}

/** Separa o idioma do nome do arquivo: o id "en/meu-projeto" vira { lang: "en", slug: "meu-projeto" }. */
export function splitId(id: string): { lang: Lang; slug: string } {
  const [lang, ...rest] = id.split('/');
  return { lang: lang as Lang, slug: rest.join('/') };
}
