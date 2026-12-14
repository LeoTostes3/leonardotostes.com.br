/**
 * Só para desenvolvimento: lê rascunhos de texto que ficam FORA do repositório público
 * (C:\Projetos\SITE\conteudo-rascunho), para comparar opções na tela antes de escolher.
 * No build de produção nada disso é lido, e sem o arquivo a lista volta vazia.
 */
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

export interface OpcaoTexto {
  titulo: string;
  pilares: string;
  paragrafos: string[];
}

/** Opções do Sobre: cada uma começa com "## N · nome"; a linha "pilares:" é só anotação. */
export function lerOpcoesSobre(): OpcaoTexto[] {
  const arquivo = resolve(process.cwd(), '..', 'conteudo-rascunho', 'sobre-opcoes.md');
  if (!existsSync(arquivo)) return [];
  const blocos = readFileSync(arquivo, 'utf-8').replace(/\r\n/g, '\n').split(/^## /m).slice(1);
  return blocos.map((bloco) => {
    const [cabeca, ...resto] = bloco.split('\n');
    const corpo = resto.join('\n');
    const pilares = /^pilares:\s*(.*)$/m.exec(corpo)?.[1] ?? '';
    const paragrafos = corpo
      .replace(/^pilares:.*$/m, '')
      .split(/\n\s*\n/)
      .map((p) => p.replace(/\s+/g, ' ').trim())
      .filter(Boolean);
    return { titulo: cabeca.trim(), pilares, paragrafos };
  });
}
