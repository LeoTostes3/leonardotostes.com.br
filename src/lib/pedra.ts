/**
 * Hero "Código → Pedra".
 *
 * Caracteres de código caem e formam o nome; quando ele fica pronto, uma luz varre as letras e o
 * código se solidifica em pedra entalhada. Depois disso, a luz segue o mouse (ou passeia sozinha,
 * quando o mouse está parado ou não existe, como no celular).
 *
 * O texto continua no HTML (para leitores de tela e para o Google); o canvas só o desenha por cima,
 * medindo onde cada elemento está na página. Sem WebGL 2, o hero mostra o texto normal.
 */

/** Linha do tempo da entrada, em milissegundos. Para deixar mais lenta ou mais rápida, mude aqui. */
export const ENTRADA = {
  /** Até o nome estar todo formado pelos caracteres. */
  formar: 3000,
  /** Quanto tempo o código leva para virar pedra. */
  assentar: 1300,
  /** A varredura de luz sobre o nome, que começa junto com o "assentar". */
  varrer: 1800,
} as const;

const GLIFOS = '{}[]<>/;=+*01#&()$:'.split('');
const CHAVE_ENTRADA = 'hero-entrada-vista';

const FRAG = `#version 300 es
precision highp float;
uniform vec2 uRes, uLuz;
uniform float uRevela, uBrilho;
uniform sampler2D uTex;
out vec4 o;
const vec3 VERDE = vec3(.37, .92, .83);
float asp;
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y); }
float fbm(vec2 p){ float v = 0., a = .5; for (int i = 0; i < 5; i++) { v += a * noise(p); p = p * 2.03 + 7.1; a *= .5; } return v; }
// Coordenadas da pedra: x de 0 a 1, y de cima para baixo.
vec3 nomeEm(vec2 s){ return texture(uTex, vec2(s.x, 1. - s.y)).rgb; }
// Relevo: o nome é um sulco (dois desfoques somados) numa pedra com leve ondulação.
float altura(vec2 s){ vec3 a = nomeEm(s); return -(a.r * .5 + a.g * .5) + fbm(vec2(s.x * asp, s.y) * 5.) * .05; }
void main(){
  vec2 tela = gl_FragCoord.xy / uRes; asp = uRes.x / uRes.y;
  vec2 s = vec2(tela.x, 1. - tela.y);
  vec2 e = 1.5 / uRes; vec2 ex = vec2(e.x, 0.), ey = vec2(0., e.y);
  float hx = altura(s + ex) - altura(s - ex), hy = altura(s + ey) - altura(s - ey);
  vec3 n = normalize(vec3(-hx * 2.4, hy * 2.4, 1.));
  vec3 a = nomeEm(s);
  vec2 q = vec2(s.x * asp, s.y);
  float alb = .10 + fbm(q * 3.) * .07 + (noise(q * 520.) - .5) * .035 + (noise(q * vec2(2., 40.)) - .5) * .02;
  // Luz pontual rasante, em coordenadas da tela.
  vec3 L = vec3(uLuz.x * asp, uLuz.y, .24) - vec3(tela.x * asp, tela.y, 0.); float d = length(L); L /= d;
  float dif = max(dot(n, L), 0.), att = 1. / (1. + d * d * 8.);
  float spec = pow(max(dot(reflect(-L, n), vec3(0, 0, 1)), 0.), 36.) * (.06 + smoothstep(.998, .9, n.z) * .9);
  vec3 col = vec3(alb) * (.16 + dif * att * 2.6) + spec * att;
  col *= 1. - a.r * .35;
  // O verde-água acende no fundo dos sulcos, perto da luz; longe dela sobra só o brilho mínimo.
  col += VERDE * a.b * (uBrilho + .9 * att * att * att);
  col *= 1. - .45 * length((tela - .5) * vec2(1., .8));
  // Apagada, a pedra fica da cor do fundo do site (#0a0b0d), sem emenda com a seção seguinte.
  o = vec4(mix(vec3(10., 11., 13.) / 255., col, uRevela), 1.);
}`;

/**
 * Brilho mínimo do nome, longe da luz. No celular ele é maior: as letras são pequenas, não há mouse para
 * iluminar, e sem isso o nome quase some quando a luz se afasta.
 */
const brilhoMinimo = (largura: number) => (largura < 768 ? 0.22 : 0.012);

const suave = (x: number) => x * x * (3 - 2 * x);
const limita = (x: number) => Math.min(1, Math.max(0, x));

export interface Ponto {
  x: number;
  y: number;
}

/** O que o parallax (src/lib/dobra.ts) pede à pedra a cada quadro. */
export interface Rolagem {
  /** Escurece a pedra, de 0 a 1. */
  apaga: number;
}

export const SEM_ROLAGEM: Rolagem = { apaga: 0 };

/** Onde o texto de um elemento está desenhado: retângulo, fonte e linha de base. */
export function medir(el: HTMLElement) {
  const r = el.getBoundingClientRect();
  const cs = getComputedStyle(el);
  const fonte = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
  const ctx = document.createElement('canvas').getContext('2d')!;
  ctx.font = fonte;
  const m = ctx.measureText('Hg');
  const altura = parseFloat(cs.lineHeight) || r.height;
  const base = r.top + (altura - (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent)) / 2 + m.fontBoundingBoxAscent;
  return { r, fonte, espaco: cs.letterSpacing === 'normal' ? '0px' : cs.letterSpacing, base, tamanho: parseFloat(cs.fontSize) };
}

/** Desenha o texto do elemento num canvas, no mesmo lugar em que ele está, relativo a `origem`. */
export function desenharTexto(
  ctx: CanvasRenderingContext2D,
  el: HTMLElement,
  origem: DOMRect,
  dpr: number,
  { blur = 0, cor = '#fff', contorno = false }: { blur?: number; cor?: string; contorno?: boolean } = {},
) {
  const { r, fonte, espaco, base } = medir(el);
  ctx.save();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.font = fonte;
  ctx.letterSpacing = espaco;
  ctx.filter = blur ? `blur(${blur * dpr}px)` : 'none';
  ctx.textBaseline = 'alphabetic';
  if (contorno) {
    ctx.strokeStyle = cor;
    ctx.lineWidth = 1;
    ctx.strokeText(el.innerText, r.left - origem.left, base - origem.top);
  } else {
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = cor;
    ctx.fillText(el.innerText, r.left - origem.left, base - origem.top);
  }
  ctx.restore();
}

/**
 * Desenha, palavra por palavra, um texto que quebra em várias linhas (o navegador decide onde cada
 * palavra cai; aqui só copiamos as posições). `dy` soma ao y de cada palavra.
 */
export function desenharParagrafo(ctx: CanvasRenderingContext2D, el: HTMLElement, origem: DOMRect, escala: number, dy = 0) {
  ctx.save();
  ctx.setTransform(escala, 0, 0, escala, 0, 0);
  ctx.fillStyle = '#fff';
  ctx.textBaseline = 'alphabetic';
  const andar = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  const faixa = document.createRange();
  while (andar.nextNode()) {
    const no = andar.currentNode as Text;
    const cs = getComputedStyle(no.parentElement!);
    ctx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    const m = ctx.measureText('Hg');
    for (const p of (no.textContent ?? '').matchAll(/\S+/g)) {
      faixa.setStart(no, p.index);
      faixa.setEnd(no, p.index + p[0].length);
      const r = faixa.getBoundingClientRect();
      const base = r.top + (r.height - (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent)) / 2 + m.fontBoundingBoxAscent;
      ctx.fillText(p[0], r.left - origem.left, base - origem.top + dy);
    }
  }
  ctx.restore();
}

/** Linhas do canvas onde o texto está, com folga e em múltiplos de `passo`: ler só elas é bem mais rápido. */
export function faixaDoTexto(el: HTMLElement, origem: DOMRect, dpr: number, passo: number, altura: number) {
  const { r, tamanho } = medir(el);
  const de = Math.floor(((r.top - origem.top - tamanho * 0.3) * dpr) / passo) * passo;
  const ate = Math.ceil((r.bottom - origem.top + tamanho * 0.3) * dpr);
  const y = Math.min(altura - 1, Math.max(0, de));
  return { y, h: Math.max(1, Math.min(altura, ate) - y) };
}

/** Com a entrada rodando, a pedra só aparece no fim dela: é preparada depois que a página abriu, em ms. */
const PREPARAR_PEDRA = 1200;

/** Cria a textura do relevo do nome. */
function novaTextura(gl: WebGL2RenderingContext) {
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  for (const [k, v] of [
    [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
    [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
    [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
    [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
  ])
    gl.texParameteri(gl.TEXTURE_2D, k, v);
  return tex;
}

/**
 * A pedra: um shader de tela cheia que ilumina o relevo do nome.
 * O shader é compilado em segundo plano. Qualquer pergunta à placa de vídeo nessa hora espera a
 * compilação e trava a página, o que no celular custa caro: com `semPressa`, só pergunta depois de um
 * tempo e de vez em quando. `aoFalhar` é chamada se a placa recusar o shader.
 */
function criarPedra(canvas: HTMLCanvasElement, semPressa: boolean, aoFalhar: () => void) {
  const gl = canvas.getContext('webgl2', { antialias: false, premultipliedAlpha: false });
  if (!gl) return null;
  const compilar = (tipo: number, fonte: string) => {
    const s = gl.createShader(tipo)!;
    gl.shaderSource(s, fonte);
    gl.compileShader(s);
    return s;
  };
  const prog = gl.createProgram()!;
  gl.attachShader(prog, compilar(gl.VERTEX_SHADER, '#version 300 es\nin vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }'));
  gl.attachShader(prog, compilar(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(prog);
  gl.flush();
  const paralelo = gl.getExtension('KHR_parallel_shader_compile');
  let perguntarEm = semPressa ? performance.now() + 500 : 0;
  let u: Record<'uRes' | 'uLuz' | 'uRevela' | 'uBrilho', WebGLUniformLocation | null> | null = null;
  let falhou = false;
  /** Montagem pedida antes de o shader ficar pronto. */
  let pendente: (() => void) | null = null;
  let ultimoRevela = -1;

  /** Termina a preparação quando o shader fica pronto. Devolve se a pedra já pode ser desenhada. */
  const pronta = () => {
    if (u) return true;
    if (falhou || performance.now() < perguntarEm || gl.isContextLost()) return false;
    if (paralelo && !gl.getProgramParameter(prog, paralelo.COMPLETION_STATUS_KHR)) {
      if (semPressa) perguntarEm = performance.now() + 120;
      return false;
    }
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      falhou = true;
      aoFalhar();
      return false;
    }
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'p');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const U = (nome: string) => gl.getUniformLocation(prog, nome);
    novaTextura(gl);
    gl.uniform1i(U('uTex'), 0);
    u = { uRes: U('uRes'), uLuz: U('uLuz'), uRevela: U('uRevela'), uBrilho: U('uBrilho') };
    pendente?.();
    pendente = null;
    return true;
  };

  return {
    /** Recria o relevo do nome (ao iniciar e quando o tamanho da tela muda). */
    montar(nome: HTMLElement, largura: number, altura: number) {
      if (!u) {
        pendente = () => this.montar(nome, largura, altura);
        return;
      }
      ultimoRevela = -1;
      const dpr = Math.min(devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(largura * dpr);
      canvas.height = Math.round(altura * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(u.uRes, canvas.width, canvas.height);
      gl.uniform1f(u.uBrilho, brilhoMinimo(largura));
      const origem = canvas.getBoundingClientRect();
      const relevo = document.createElement('canvas');
      relevo.width = canvas.width;
      relevo.height = canvas.height;
      const ctx = relevo.getContext('2d')!;
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, relevo.width, relevo.height);
      const s = medir(nome).tamanho;
      desenharTexto(ctx, nome, origem, dpr, { blur: s * 0.045, cor: '#f00' });
      desenharTexto(ctx, nome, origem, dpr, { blur: s * 0.012, cor: '#0f0' });
      desenharTexto(ctx, nome, origem, dpr, { cor: '#00f' });
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, relevo);
    },
    /**
     * Desenha um quadro com a luz em `luz` (0 a 1, a partir do canto de cima à esquerda).
     * Devolve `false` enquanto a pedra ainda está sendo preparada.
     */
    quadro(luz: Ponto, revela: number, r: Rolagem = SEM_ROLAGEM) {
      if (!pronta() || !u) return false;
      const valor = revela * (1 - r.apaga);
      // Apagada, a pedra é só a cor do fundo: basta desenhar uma vez.
      if (valor === 0 && ultimoRevela === 0) return true;
      ultimoRevela = valor;
      gl.uniform2f(u.uLuz, luz.x, 1 - luz.y);
      gl.uniform1f(u.uRevela, valor);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      return true;
    },
  };
}

interface Particula {
  x: number;
  y: number;
  tx: number;
  ty: number;
  vx: number;
  vy: number;
  glifo: number;
  verde: boolean;
  atraso: number;
  queda: number;
}

/** A entrada: milhares de caracteres de código que caem e se organizam no formato do nome. */
function criarParticulas(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d')!;
  let ps: Particula[] = [];
  let atlas: HTMLCanvasElement;
  let lado = 0;
  let dpr = 1;
  return {
    montar(nome: HTMLElement, largura: number, altura: number) {
      dpr = Math.min(devicePixelRatio || 1, 2);
      const W = (canvas.width = Math.round(largura * dpr));
      const H = (canvas.height = Math.round(altura * dpr));
      const molde = document.createElement('canvas');
      molde.width = W;
      molde.height = H;
      const m = molde.getContext('2d', { willReadFrequently: true })!;
      const origem = canvas.getBoundingClientRect();
      desenharTexto(m, nome, origem, dpr);
      // Passo inteiro em pixels do canvas: com zoom de tela fracionário, um passo quebrado lê pixels errados.
      const passo = Math.max(3, Math.round(Math.max(3, Math.round(medir(nome).tamanho / 36)) * dpr));
      const faixa = faixaDoTexto(nome, origem, dpr, passo, H);
      const dados = m.getImageData(0, faixa.y, W, faixa.h).data;
      lado = Math.round(passo * 1.3);
      atlas = document.createElement('canvas');
      atlas.width = lado * GLIFOS.length;
      atlas.height = lado * 2;
      const a = atlas.getContext('2d')!;
      a.font = `${Math.round(lado * 0.92)}px ${getComputedStyle(document.documentElement).getPropertyValue('--font-mono') || 'monospace'}`;
      a.textAlign = 'center';
      a.textBaseline = 'middle';
      GLIFOS.forEach((g, i) => {
        a.fillStyle = '#e8e9eb';
        a.fillText(g, i * lado + lado / 2, lado / 2);
        a.fillStyle = '#5eead4';
        a.fillText(g, i * lado + lado / 2, lado * 1.5);
      });
      ps = [];
      for (let y = 0; y < faixa.h; y += passo)
        for (let x = 0; x < W; x += passo)
          if (dados[(y * W + x) * 4 + 3] > 110)
            ps.push({
              tx: x,
              ty: faixa.y + y,
              x: Math.random() * W,
              y: -Math.random() * H * 0.5,
              vx: 0,
              vy: 0,
              glifo: (Math.random() * GLIFOS.length) | 0,
              verde: Math.random() < 0.07,
              // Da esquerda para a direita, com um pouco de acaso.
              atraso: Math.random() * 600 + (x / W) * (ENTRADA.formar - 1300),
              queda: 1.6 + Math.random() * 3.2,
            });
    },
    quadro(agora: number, alfa: number, mouse: Ponto | null) {
      const W = canvas.width;
      const H = canvas.height;
      ctx.clearRect(0, 0, W, H);
      if (alfa <= 0) return;
      const raio = (innerWidth < 760 ? 70 : 120) * dpr;
      for (const p of ps) {
        if (agora < p.atraso) {
          p.y += p.queda * dpr;
          ctx.globalAlpha = 0.2 * alfa;
          ctx.drawImage(atlas, p.glifo * lado, 0, lado, lado, p.x - lado / 2, p.y - lado / 2, lado, lado);
          continue;
        }
        let ax = (p.tx - p.x) * 0.055;
        let ay = (p.ty - p.y) * 0.055;
        if (mouse) {
          const dx = p.x - mouse.x * W;
          const dy = p.y - mouse.y * H;
          const d2 = dx * dx + dy * dy;
          if (d2 < raio * raio) {
            const d = Math.sqrt(d2) || 1;
            const f = (1 - d / raio) * 7 * dpr;
            ax += (dx / d) * f;
            ay += (dy / d) * f;
          }
        }
        p.vx = (p.vx + ax) * 0.8;
        p.vy = (p.vy + ay) * 0.8;
        p.x += p.vx;
        p.y += p.vy;
        if (Math.random() < 0.004) p.glifo = (Math.random() * GLIFOS.length) | 0;
        const longe = Math.min(1, Math.hypot(p.tx - p.x, p.ty - p.y) / (60 * dpr));
        ctx.globalAlpha = (p.verde ? 1 : 0.92 - longe * 0.4) * alfa;
        ctx.drawImage(atlas, p.glifo * lado, p.verde || longe > 0.5 ? lado : 0, lado, lado, p.x - lado / 2, p.y - lado / 2, lado, lado);
      }
      ctx.globalAlpha = 1;
    },
  };
}

/**
 * Liga o hero. `secao` precisa conter `[data-hero-pedra]` (canvas da pedra), `[data-hero-codigo]`
 * (canvas da entrada) e `[data-hero-nome]` (o nome, no HTML). `parallax`, se vier, liga a pedra à
 * rolagem: `ler` é chamada a cada quadro.
 */
export function iniciarHeroPedra(secao: HTMLElement, parallax?: { ler: () => Rolagem }) {
  const telaPedra = secao.querySelector<HTMLCanvasElement>('[data-hero-pedra]');
  const telaCodigo = secao.querySelector<HTMLCanvasElement>('[data-hero-codigo]');
  const nome = secao.querySelector<HTMLElement>('[data-hero-nome]');
  if (!telaPedra || !telaCodigo || !nome) return;

  let desligado = false;
  /** Sem WebGL 2: o nome aparece como texto normal e não há parallax. */
  const desligar = () => {
    desligado = true;
    delete secao.dataset.pedra;
    delete secao.dataset.dobra;
    secao.dataset.entrada = 'pronta';
    telaCodigo.remove();
  };
  const parado = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // A entrada roda uma vez por visita (sessão do navegador) e nunca com movimento reduzido.
  const comEntrada = !parado && sessionStorage.getItem(CHAVE_ENTRADA) !== '1';
  if (comEntrada) sessionStorage.setItem(CHAVE_ENTRADA, '1');
  const particulas = comEntrada ? criarParticulas(telaCodigo) : null;
  /** A entrada enquanto ela roda; depois vira `null` e o canvas dela sai da página. */
  let entrada = particulas;
  if (!particulas) telaCodigo.remove();
  secao.dataset.entrada = comEntrada ? 'rodando' : 'pronta';

  let pedra: ReturnType<typeof criarPedra> = null;
  const prepararPedra = () => {
    pedra = criarPedra(telaPedra, comEntrada, desligar);
    if (!pedra) desligar();
  };
  if (!comEntrada) {
    prepararPedra();
    if (desligado) return;
  }

  // Mouse em coordenadas da seção (0 a 1). Sem mouse recente, a luz passeia sozinha.
  const alvo: Ponto = { x: 0.62, y: 0.45 };
  const luz: Ponto = { x: 0.62, y: 0.45 };
  let ultimoMouse = -Infinity;
  secao.addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType !== 'mouse') return;
      const r = telaPedra.getBoundingClientRect();
      alvo.x = (e.clientX - r.left) / r.width;
      alvo.y = (e.clientY - r.top) / r.height;
      ultimoMouse = performance.now();
    },
    { passive: true },
  );

  const montar = () => {
    const { width, height } = telaPedra.getBoundingClientRect();
    pedra?.montar(nome, width, height);
    entrada?.montar(nome, width, height);
  };

  /** Com movimento reduzido: um único quadro, com a luz parada sobre o nome. */
  const desenharParado = () => {
    if (desligado || !pedra) return;
    const r = telaPedra.getBoundingClientRect();
    const n = nome.getBoundingClientRect();
    const pronta = pedra.quadro({ x: (n.left + n.width * 0.3 - r.left) / r.width, y: (n.top - r.top) / r.height }, 1);
    if (!pronta) requestAnimationFrame(desenharParado);
  };

  let inicio = 0;
  let quadroId = 0;
  let visivel = true;
  /** Quando a pedra ficou pronta. Se atrasar, ela aparece aos poucos em vez de surgir de uma vez. */
  let prontaEm = comEntrada ? Infinity : -Infinity;

  const quadro = (t: number) => {
    quadroId = 0;
    if (desligado) return;
    if (!inicio) inicio = t;
    const agora = t - inicio;
    if (!pedra && agora > PREPARAR_PEDRA) {
      prepararPedra();
      if (desligado) return;
      const { width, height } = telaPedra.getBoundingClientRect();
      pedra!.montar(nome, width, height);
    }
    const usandoMouse = t - ultimoMouse < 2600;
    if (!usandoMouse) {
      alvo.x = 0.45 + 0.3 * Math.sin(t * 0.00029);
      alvo.y = 0.55 + 0.16 * Math.sin(t * 0.00043 + 1.3);
    }
    let destino = alvo;
    let revela = 1;
    let alfa = 0;
    let k = usandoMouse ? 0.11 : 0.03;

    if (entrada) {
      revela = suave(limita((agora - ENTRADA.formar) / ENTRADA.assentar));
      alfa = 1 - suave(limita((agora - ENTRADA.formar - 200) / (ENTRADA.assentar - 200)));
      const v = limita((agora - ENTRADA.formar) / ENTRADA.varrer);
      if (v < 1) {
        // A luz varre o nome da esquerda para a direita enquanto o código vira pedra.
        const r = telaPedra.getBoundingClientRect();
        const n = nome.getBoundingClientRect();
        destino = { x: (n.left - 60 + (n.width + 120) * suave(v) - r.left) / r.width, y: (n.top + n.height / 2 - r.top) / r.height };
        if (v === 0) Object.assign(luz, destino);
        k = 0.25;
      }
      if (agora > ENTRADA.formar + 600) secao.dataset.entrada = 'pronta';
      entrada.quadro(agora, alfa, usandoMouse ? alvo : null);
      if (agora > ENTRADA.formar + ENTRADA.assentar + 100) {
        telaCodigo.remove();
        entrada = null;
      }
    }
    const r = parallax ? parallax.ler() : SEM_ROLAGEM;
    luz.x += (destino.x - luz.x) * k;
    luz.y += (destino.y - luz.y) * k;
    if (pedra?.quadro(luz, revela * suave(limita((t - prontaEm) / 400)), r) && prontaEm === Infinity) prontaEm = t;
    if (visivel && !document.hidden) quadroId = requestAnimationFrame(quadro);
  };
  const tocar = () => {
    if (!quadroId && visivel && !document.hidden) quadroId = requestAnimationFrame(quadro);
  };

  const iniciar = () => {
    montar();
    if (parado) {
      desenharParado();
      return;
    }
    // Só anima enquanto o hero está na tela e a aba está aberta.
    new IntersectionObserver(([e]) => {
      visivel = e.isIntersecting;
      tocar();
    }).observe(secao);
    document.addEventListener('visibilitychange', tocar);
    tocar();
  };

  let espera = 0;
  addEventListener('resize', () => {
    clearTimeout(espera);
    espera = window.setTimeout(() => {
      montar();
      if (parado) desenharParado();
    }, 150);
  });

  // O relevo depende da fonte do nome: espera ela carregar antes de medir.
  document.fonts.ready.then(iniciar);
}
