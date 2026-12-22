/**
 * Formatos do conteúdo do site.
 *
 * Cada coleção tem uma pasta por idioma (pt, en, es) com arquivos de mesmo nome:
 *   src/content/projetos/pt/meu-projeto.md
 *   src/content/projetos/en/meu-projeto.md
 *   src/content/projetos/es/meu-projeto.md
 *
 * Se faltar um campo obrigatório ou um valor vier no formato errado, o build falha
 * e mostra onde está o problema, antes de qualquer coisa ir para o ar.
 */
import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

/** Mês no formato AAAA-MM, por exemplo "2009-03". */
const mes = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Use o formato AAAA-MM, por exemplo 2009-03');

/** Ano no formato AAAA, por exemplo "2009". */
const ano = z.string().regex(/^\d{4}$/, 'Use só o ano, por exemplo 2009');

/**
 * Trava de confidencialidade. É obrigatória para forçar a decisão em cada arquivo:
 * `confidencial: true` faz o item ser ignorado no build e nunca ir para o site.
 */
const confidencial = z.boolean();

/** Uma empresa da trajetória, de 2009 até hoje: um trecho da linha do tempo. */
const trajetoria = defineCollection({
  loader: glob({ base: './src/content/trajetoria', pattern: '**/*.md' }),
  schema: z.object({
    empresa: z.string(),
    /** Cargo de entrada, só quando houve promoção: é ela que faz a linha subir. */
    entrada: z.string().optional(),
    /** Cargo atual ou o último nesta empresa. */
    cargo: z.string(),
    inicio: ano,
    /** Deixe sem `fim` para a etapa atual. */
    fim: ano.optional(),
    /** Ano da promoção, se souber: aparece junto dela na linha. */
    promocao: ano.optional(),
    /** Duas ou três frases. */
    resumo: z.string(),
    tecnologias: z.array(z.string()).default([]),
    /** Nomes dos arquivos (sem .md) dos projetos ligados a esta etapa. */
    projetos: z.array(z.string()).default([]),
    confidencial,
  }),
});

/** Um projeto em que atuei: o que era e qual foi a minha atuação. */
const projetos = defineCollection({
  loader: glob({ base: './src/content/projetos', pattern: '**/*.md' }),
  schema: z.object({
    titulo: z.string(),
    /** Uma frase sobre o que é o projeto, para o card da lista. */
    resumo: z.string(),
    /** Empresa pela qual atuei: vira "Atuei enquanto colaborador da empresa X". */
    empresa: z.string(),
    /** Cliente atendido, se puder ser citado. */
    cliente: z.string().optional(),
    /** Meu papel no projeto (ex.: Tech lead, Desenvolvedor sênior). */
    papel: z.string(),
    inicio: mes,
    fim: mes.optional(),
    tecnologias: z.array(z.string()).default([]),
    /** Que dor ou necessidade o projeto resolvia. Opcional. */
    desafio: z.string().optional(),
    /** Ordem na lista (menor aparece primeiro). */
    ordem: z.number().int().default(100),
    confidencial,
  }),
});

/** Textos corridos de uma seção só: "sobre" e "lideranca". */
const secoes = defineCollection({
  loader: glob({ base: './src/content/secoes', pattern: '**/*.md' }),
  schema: z.object({
    titulo: z.string(),
    confidencial,
  }),
});

/** Stack e competências, agrupadas por categoria. Um arquivo por idioma. */
const competencias = defineCollection({
  loader: glob({ base: './src/content/competencias', pattern: '*.json' }),
  schema: z.object({
    frase: z.string(),
    /** Abre a seção em destaque. Cada item de "itens", aqui e nas áreas, precisa de um logo em src/lib/logos.ts. */
    ia: z.object({ nome: z.string(), texto: z.string(), itens: z.array(z.string()) }),
    areas: z.array(z.object({ nome: z.string(), itens: z.array(z.string()) })),
    praticas: z.object({ nome: z.string(), texto: z.string() }),
    soft: z.array(z.object({ nome: z.string(), texto: z.string() })),
    formacao: z.object({
      titulo: z.string(),
      cursos: z.array(z.object({ nome: z.string(), texto: z.string() })),
    }),
  }),
});

export const collections = { trajetoria, projetos, secoes, competencias };
