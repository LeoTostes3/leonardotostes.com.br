/**
 * Motor da esteira de projetos: um valor `x` que anda sozinho, que a pessoa pode arrastar, que acelera
 * um pouco com a rolagem da página e que para com o mouse em cima. Só trabalha quando está na tela.
 * Com movimento reduzido, nada anda sozinho, mas dá para arrastar.
 */
type Quadro = (x: number, v: number, dt: number) => void;

interface Opcoes {
  /** Pixels por segundo. */
  velocidade: number;
  /** Multiplica a velocidade conforme a posição, para demorar mais onde há o que ler. */
  ritmo?: (x: number) => number;
  quadro: Quadro;
}

const calmo = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

function iniciarMotor(janela: HTMLElement, { velocidade, ritmo = () => 1, quadro }: Opcoes) {
  let x = 0;
  let v = 0;
  let empurrao = 0;
  let mouse = false;
  let arrasto: { px: number; quando: number } | null = null;
  let visivel = false;
  let pedido = 0;
  let antes = 0;

  const passo = (agora: number) => {
    pedido = 0;
    if (!visivel) return;
    const dt = Math.min(0.05, Math.max(0, (agora - antes) / 1000));
    antes = agora;
    if (!arrasto) {
      const parada = mouse || calmo() || janela.closest('[data-pausada]');
      const alvo = parada ? 0 : velocidade * ritmo(x) + empurrao;
      // Freia mais rápido do que acelera, para não passar do ponto ao chegar em cada empresa.
      const resposta = !parada && Math.abs(alvo) < Math.abs(v) ? 9 : 3.2;
      v += (alvo - v) * (1 - Math.exp(-dt * resposta));
      x += v * dt;
    }
    empurrao *= Math.exp(-dt * 3);
    quadro(x, v, dt);
    pedido = requestAnimationFrame(passo);
  };

  new IntersectionObserver(([e]) => {
    visivel = e.isIntersecting;
    antes = performance.now();
    if (visivel && !pedido) pedido = requestAnimationFrame(passo);
  }).observe(janela);

  janela.addEventListener('pointerenter', (e) => (mouse = e.pointerType === 'mouse'));
  janela.addEventListener('pointerleave', () => (mouse = false));
  janela.addEventListener('pointerdown', (e) => {
    arrasto = { px: e.clientX, quando: e.timeStamp };
    v = 0;
    janela.setPointerCapture(e.pointerId);
  });
  janela.addEventListener('pointermove', (e) => {
    if (!arrasto) return;
    const dx = arrasto.px - e.clientX;
    const dt = Math.max(1, e.timeStamp - arrasto.quando) / 1000;
    x += dx;
    v = v * 0.6 + Math.max(-2600, Math.min(2600, dx / dt)) * 0.4;
    arrasto = { px: e.clientX, quando: e.timeStamp };
  });
  const soltar = () => (arrasto = null);
  janela.addEventListener('pointerup', soltar);
  janela.addEventListener('pointercancel', soltar);

  let rolagem = scrollY;
  addEventListener(
    'scroll',
    () => {
      const d = scrollY - rolagem;
      rolagem = scrollY;
      if (visivel && !calmo()) empurrao = Math.max(-700, Math.min(700, empurrao + d * 1.6));
    },
    { passive: true },
  );
}

export interface Item {
  el: HTMLElement;
  /** Centro do item, contado do começo da faixa. */
  centro: number;
}

/** Chama `medir` quando a largura muda, e nunca com a esteira escondida (largura zero). */
function aoMudarLargura(janela: HTMLElement, medir: () => void) {
  let largura = janela.clientWidth;
  new ResizeObserver(() => {
    if (!janela.clientWidth || janela.clientWidth === largura) return;
    largura = janela.clientWidth;
    medir();
  }).observe(janela);
}

/** Faixa sem fim: repete o conteúdo e devolve, a cada quadro, os itens e o deslocamento atual. */
export function iniciarFaixa(
  janela: HTMLElement,
  opcoes: {
    velocidade: number;
    ritmo?: (itens: Item[], desloca: number) => number;
    quadro?: (itens: Item[], desloca: number, v: number, dt: number) => void;
  },
) {
  const faixa = janela.querySelector<HTMLElement>('[data-faixa]')!;
  const originais = [...faixa.children] as HTMLElement[];
  let volta = 1;
  let itens: Item[] = [];
  /** Deslocamento que deixa a primeira empresa no meio da tela. */
  let inicio = 0;

  /** As cópias que fecham a volta não existem para leitores de tela nem para o teclado. */
  const montar = () => {
    if (!janela.clientWidth) return;
    [...faixa.children].slice(originais.length).forEach((c) => c.remove());
    const vao = parseFloat(getComputedStyle(faixa).columnGap) || 0;
    const fim = originais[originais.length - 1];
    volta = fim.offsetLeft + fim.offsetWidth - originais[0].offsetLeft + vao;
    const vezes = Math.ceil((janela.offsetWidth * 1.2) / volta);
    for (let i = 0; i < vezes; i++)
      for (const item of originais) {
        const copia = item.cloneNode(true) as HTMLElement;
        copia.setAttribute('aria-hidden', 'true');
        copia.inert = true;
        faixa.append(copia);
      }
    itens = ([...faixa.children] as HTMLElement[]).map((el) => ({ el, centro: el.offsetLeft + el.offsetWidth / 2 }));
    inicio = itens[0].centro - janela.clientWidth / 2;
  };
  montar();
  if (document.fonts.status !== 'loaded') document.fonts.ready.then(montar);
  aoMudarLargura(janela, montar);

  const dentro = (x: number) => (((x + inicio) % volta) + volta) % volta;
  iniciarMotor(janela, {
    velocidade: opcoes.velocidade,
    ritmo: (x) => opcoes.ritmo?.(itens, dentro(x)) ?? 1,
    quadro: (x, v, dt) => {
      const d = dentro(x);
      faixa.style.transform = `translate3d(${-d}px, 0, 0)`;
      opcoes.quadro?.(itens, d, v, dt);
    },
  });
}
