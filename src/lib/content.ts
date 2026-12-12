/**
 * Leitura do conteúdo por idioma, sempre respeitando a trava de confidencialidade.
 * Os componentes usam só estas funções, nunca getCollection direto.
 */
import { getCollection, getEntry } from 'astro:content';
import type { Lang } from '../i18n/ui';
import { splitId } from '../i18n/utils';

const doIdioma = (lang: Lang) => (entry: { id: string; data: { confidencial?: boolean } }) =>
  splitId(entry.id).lang === lang && entry.data.confidencial !== true;

/** Etapas da trajetória, da mais antiga para a mais recente. */
export async function getTrajetoria(lang: Lang) {
  const etapas = await getCollection('trajetoria', doIdioma(lang));
  return etapas.sort((a, b) => a.data.inicio.localeCompare(b.data.inicio));
}

/** Projetos publicáveis, pela ordem definida no campo `ordem` e depois pelo mais recente. */
export async function getProjetos(lang: Lang) {
  const projetos = await getCollection('projetos', doIdioma(lang));
  return projetos.sort((a, b) => a.data.ordem - b.data.ordem || b.data.inicio.localeCompare(a.data.inicio));
}

/** Uma seção de texto corrido ("sobre", "lideranca"). Devolve undefined se for confidencial ou não existir. */
export async function getSecao(lang: Lang, nome: 'sobre' | 'lideranca') {
  const secao = await getEntry('secoes', `${lang}/${nome}`);
  return secao && secao.data.confidencial !== true ? secao : undefined;
}

export async function getCompetencias(lang: Lang) {
  return getEntry('competencias', lang);
}

/** Rotas das páginas de projeto de um idioma (usado no getStaticPaths). */
export async function getProjetoPaths(lang: Lang) {
  const projetos = await getProjetos(lang);
  return projetos.map((projeto) => ({
    params: { slug: splitId(projeto.id).slug },
    props: { lang, projeto },
  }));
}
