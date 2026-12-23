/**
 * "Recompilar": o nome se desfaz nas próprias letras e elas montam o texto do Sobre.
 *
 * Cada letra do Sobre sai de um ponto do nome e viaja trocando entre as letras do nome (L, e, o, n,
 * a…); perto do fim, ela trava na letra certa e esfria do verde para o branco. O resto do nome, em
 * letras miúdas, escorre para dentro delas. O caminho é calculado só a partir da rolagem, então rolar
 * para cima desfaz tudo.
 */
import { desenharTexto, faixaDoTexto, medir } from './pedra';

const TEXTO = '#e8e9eb';
const VERDE = '#5eead4';
const suave = (x: number) => x * x * (3 - 2 * x);
const limita = (x: number) => Math.min(1, Math.max(0, x));
/** De verde-água (t = 0) para a cor do texto (t = 1). */
const misturaCor = (t: number) => {
  const c = (a: number, b: number) => Math.round(a + (b - a) * t);
  return `rgb(${c(94, 232)},${c(234, 233)},${c(212, 235)})`;
};

/** Um grão do nome que escorre até uma letra do Sobre. */
interface Grao {
  sx: number;
  sy: number;
  letra: number;
  atraso: number;
  fase: number;
  glifo: number;
  verde: boolean;
}

/** Uma letra do Sobre: de onde sai (no nome) e onde é desenhada no fim. */
interface Letra {
  ch: string;
  fonte: string;
  tamanho: number;
  /** Ponto de saída, no nome. */
  sx: number;
  sy: number;
  /** x à esquerda e y na linha de base, sem a subida do Sobre. */
  x: number;
  base: number;
  /** Centro da letra. */
  cx: number;
  cy: number;
  atraso: number;
  glifo: number;
  fase: number;
}

/** Pontos onde há texto numa faixa do canvas, de `passo` em `passo` pixels, da esquerda para a direita. */
function pontos(c: HTMLCanvasElement, passo: number, faixa: { y: number; h: number }) {
  const W = c.width;
  const dados = c.getContext('2d')!.getImageData(0, faixa.y, W, faixa.h).data;
  const lista: [number, number][] = [];
  for (let y = 0; y < faixa.h; y += passo)
    for (let x = 0; x < W; x += passo) if (dados[(y * W + x) * 4 + 3] > 110) lista.push([x, faixa.y + y]);
  return lista.sort((a, b) => a[0] - b[0]);
}

/** Cada letra (sem espaços) dos elementos, com a posição na tela em pixels do canvas. */
function letras(alvos: HTMLElement[], origem: DOMRect, dpr: number, dy: number) {
  const lista: Pick<Letra, 'ch' | 'fonte' | 'tamanho' | 'x' | 'base' | 'cx' | 'cy'>[] = [];
  const faixa = document.createRange();
  const ctx = document.createElement('canvas').getContext('2d')!;
  for (const el of alvos) {
    const andar = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    while (andar.nextNode()) {
      const no = andar.currentNode as Text;
      const cs = getComputedStyle(no.parentElement!);
      const tamanho = parseFloat(cs.fontSize);
      ctx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
      const m = ctx.measureText('Hg');
      const fonte = `${cs.fontWeight} ${tamanho * dpr}px ${cs.fontFamily}`;
      const texto = no.textContent ?? '';
      for (let i = 0; i < texto.length; i++) {
        if (/\s/.test(texto[i])) continue;
        faixa.setStart(no, i);
        faixa.setEnd(no, i + 1);
        const r = faixa.getBoundingClientRect();
        if (!r.width) continue;
        const base = r.top + (r.height - (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent)) / 2 + m.fontBoundingBoxAscent;
        lista.push({
          ch: texto[i],
          fonte,
          tamanho: tamanho * dpr,
          x: (r.left - origem.left) * dpr,
          base: (base - origem.top + dy) * dpr,
          cx: (r.left + r.width / 2 - origem.left) * dpr,
          cy: (r.top + r.height / 2 - origem.top + dy) * dpr,
        });
      }
    }
  }
  return lista;
}

export function criarRecompilar(palco: HTMLElement, nome: HTMLElement, alvos: HTMLElement[]) {
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:10';
  palco.append(canvas);
  const ctx = canvas.getContext('2d')!;
  // As letras em trânsito são só as do próprio nome, sem repetir, na fonte do texto.
  const simbolos = [...new Set((nome.textContent ?? '').replace(/\s/g, ''))];
  const serif = alvos.length ? getComputedStyle(alvos[0]).fontFamily : 'serif';
  let gs: Grao[] = [];
  let ls: Letra[] = [];
  let atlas: HTMLCanvasElement;
  let lado = 0;
  let dpr = 1;

  /** Folha com cada letra do nome em branco (em cima) e em verde (embaixo), para os grãos. */
  const criarAtlas = (l: number) => {
    lado = l;
    atlas = document.createElement('canvas');
    atlas.width = lado * simbolos.length;
    atlas.height = lado * 2;
    const a = atlas.getContext('2d')!;
    a.font = `${Math.round(lado * 1.1)}px ${serif}`;
    a.textAlign = 'center';
    a.textBaseline = 'middle';
    simbolos.forEach((g, i) => {
      a.fillStyle = TEXTO;
      a.fillText(g, i * lado + lado / 2, lado / 2);
      a.fillStyle = VERDE;
      a.fillText(g, i * lado + lado / 2, lado * 1.5);
    });
  };

  return {
    /** Mede de onde cada letra sai (o nome) e onde ela chega (o Sobre, na posição final). */
    montar(percurso: number, rolado: number) {
      dpr = Math.min(devicePixelRatio || 1, 1.5);
      const { width, height } = palco.getBoundingClientRect();
      const W = (canvas.width = Math.round(width * dpr));
      canvas.height = Math.round(height * dpr);
      const origem = canvas.getBoundingClientRect();
      gs = [];
      ls = [];

      const molde = document.createElement('canvas');
      molde.width = canvas.width;
      molde.height = canvas.height;
      desenharTexto(molde.getContext('2d', { willReadFrequently: true })!, nome, origem, dpr);
      const passo = Math.max(3, Math.round((medir(nome).tamanho / 40) * dpr));
      const de = pontos(molde, passo, faixaDoTexto(nome, origem, dpr, passo, molde.height));
      const tamanho = alvos.length ? parseFloat(getComputedStyle(alvos[0]).fontSize) : 40;
      criarAtlas(Math.round(Math.max(2, Math.round((tamanho / 15) * dpr)) * 1.35));
      // O Sobre ainda está subindo: mede onde ele vai estar quando a rolagem terminar.
      const lista = letras(alvos, origem, dpr, -(percurso - rolado));
      if (!de.length || !lista.length) return;

      // Cada letra sai do ponto do nome na mesma proporção horizontal; as primeiras da frase saem antes.
      const porX = [...lista.keys()].sort((a, b) => lista[a].cx - lista[b].cx);
      const posX = new Array<number>(lista.length);
      porX.forEach((i, k) => (posX[i] = k));
      ls = lista.map((l, i) => {
        const [sx, sy] = de[Math.floor((posX[i] * de.length) / lista.length)];
        return {
          ...l,
          sx,
          sy,
          atraso: (i / lista.length) * 0.2 + Math.random() * 0.04,
          glifo: (Math.random() * simbolos.length) | 0,
          fase: Math.random() * Math.PI * 2,
        };
      });
      // O resto do nome escorre para dentro das letras, na mesma proporção horizontal.
      gs = de.map(([sx, sy], k) => ({
        sx,
        sy,
        letra: porX[Math.floor((k * porX.length) / de.length)],
        // Os da esquerda saem primeiro; um pouco de acaso para não parecer uma onda perfeita.
        atraso: (sx / W) * 0.2 + Math.random() * 0.1,
        fase: Math.random() * Math.PI * 2,
        glifo: (Math.random() * simbolos.length) | 0,
        verde: Math.random() < 0.08,
      }));
    },

    /** Desenha as letras para o progresso `p` (0 a 1) da rolagem. */
    quadro(p: number, rolado: number, percurso: number) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const alfa = limita(p / 0.08) * (1 - limita((p - 0.94) / 0.06));
      if (alfa <= 0) return;
      // O texto do Sobre sobe junto com a página até a rolagem terminar.
      const dy = (percurso - rolado) * dpr;
      const curva = 60 * dpr;

      for (const g of gs) {
        const alvo = ls[g.letra];
        const t = suave(limita((p - 0.06 - g.atraso) / 0.5));
        if (t >= 1) continue;
        const arco = Math.sin(Math.PI * t);
        const x = g.sx + (alvo.cx - g.sx) * t + Math.sin(g.fase + t * 5) * curva * arco;
        const y = g.sy + (alvo.cy + dy - g.sy) * t + Math.cos(g.fase * 1.7 + t * 4) * curva * 0.5 * arco;
        const lt = lado * (1 - 0.5 * t);
        ctx.globalAlpha = alfa * (1 - t) * (t > 0 ? 0.7 : 0.9);
        ctx.drawImage(atlas, g.glifo * lado, t > 0 || g.verde ? lado : 0, lado, lado, x - lt / 2, y - lt / 2, lt, lt);
      }

      ctx.textBaseline = 'alphabetic';
      for (const l of ls) {
        const t = suave(limita((p - 0.12 - l.atraso) / 0.55));
        if (t <= 0) continue;
        const arco = Math.sin(Math.PI * t);
        const x = l.sx + (l.x - l.sx) * t + Math.sin(l.fase + t * 4) * curva * arco;
        const y = l.sy + (l.base + dy - l.sy) * t + Math.cos(l.fase * 1.3 + t * 3) * curva * 0.6 * arco;
        // Até 80% do caminho é uma letra do nome trocando; depois trava na letra certa e esfria para o branco.
        const trava = limita((t - 0.8) / 0.2);
        ctx.globalAlpha = alfa;
        if (trava <= 0) {
          ctx.font = `${l.tamanho * (0.45 + 0.35 * t)}px ${serif}`;
          ctx.fillStyle = VERDE;
          ctx.fillText(simbolos[(l.glifo + Math.floor(t * 16)) % simbolos.length], x, y);
        } else {
          ctx.font = l.fonte;
          ctx.fillStyle = misturaCor(trava);
          ctx.fillText(l.ch, x, y);
        }
      }
      ctx.globalAlpha = 1;
    },
  };
}
