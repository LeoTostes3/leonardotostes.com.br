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

/**
 * Trava de confidencialidade. É obrigatória para forçar a decisão em cada arquivo:
 * `confidencial: true` faz o item ser ignorado no build e nunca ir para o site.
 */
const confidencial = z.boolean();

/** Uma etapa da trajetória (linha do tempo de 2009 até hoje). */
const trajetoria = defineCollection({
  loader: glob({ base: './src/content/trajetoria', pattern: '**/*.md' }),
  schema: z.object({
    cargo: z.string(),
    empresa: z.string(),
    inicio: mes,
    /** Deixe sem `fim` para a etapa atual. */
    fim: mes.optional(),
    /** Uma ou duas frases para a linha do tempo. O texto longo vai no corpo do arquivo. */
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
    titulo: z.string(),
    categorias: z.array(
      z.object({
        nome: z.string(),
        itens: z.array(z.string()),
      }),
    ),
  }),
});

export const collections = { trajetoria, projetos, secoes, competencias };
