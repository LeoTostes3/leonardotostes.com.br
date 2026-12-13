/**
 * Movimento de "gota" do design system.
 *
 * Um indicador (a pílula do seletor de idioma, a linha do menu) desliza de uma posição para outra.
 * A borda da frente sai antes e a de trás chega depois, então no meio do caminho ele se estica,
 * como uma gota. Usar sempre esta função mantém todos os indicadores do site com o mesmo movimento.
 */

/** Duração e curva padrão dos indicadores do site. */
export const GOTA = { duracao: 480, curva: 'cubic-bezier(.65,0,.25,1)' } as const;

/** Posição horizontal de um indicador, em pixels, relativa ao elemento posicionado que o contém. */
export interface Faixa {
  x: number;
  largura: number;
}

/** Quem pediu menos movimento no sistema não vê a animação (decisão 5 da ata). */
export function reduzirMovimento(): boolean {
  return matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Onde o indicador está agora, mesmo no meio de uma animação. */
export function faixaDe(el: HTMLElement): Faixa {
  return { x: el.offsetLeft, largura: el.offsetWidth };
}

/**
 * Anima o indicador `el` de `de` até `para`. Cancela qualquer animação anterior dele.
 * Com `fill: 'forwards'` o indicador fica parado no destino depois de terminar.
 */
export function deslizarGota(
  el: HTMLElement,
  de: Faixa,
  para: Faixa,
  opcoes: { duracao?: number; fill?: FillMode } = {},
): Animation {
  el.getAnimations().forEach((animacao) => animacao.cancel());

  const paraDireita = para.x > de.x;
  const meio = (a: number, b: number, k: number) => a + (b - a) * k;
  const esquerda = meio(de.x, para.x, paraDireita ? 0.22 : 0.78);
  const direita = meio(de.x + de.largura, para.x + para.largura, paraDireita ? 0.78 : 0.22);

  return el.animate(
    [
      { left: `${de.x}px`, width: `${de.largura}px` },
      { left: `${esquerda}px`, width: `${direita - esquerda}px`, offset: 0.45 },
      { left: `${para.x}px`, width: `${para.largura}px` },
    ],
    { duration: opcoes.duracao ?? GOTA.duracao, easing: GOTA.curva, fill: opcoes.fill ?? 'none' },
  );
}
