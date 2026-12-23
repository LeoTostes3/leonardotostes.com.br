/**
 * "A linha que sobe": a Trajetória como uma linha só, escrita da esquerda para a direita.
 *
 * O cursor anda com a rolagem. À frente dele há letras soltas; ao chegar perto, elas se alinham e viram
 * a linha. Cada empresa é um trecho, mais longo quanto mais anos, e a linha sobe um nível quando houve
 * promoção. Depois de "hoje" as letras continuam soltas: o que vem ainda não foi escrito.
 */
import { aoChegarPerto } from './perto';

const VERDE = '#5eead4';
const suave = (x: number) => x * x * (3 - 2 * x);
const limita = (x: number) => Math.min(1, Math.max(0, x));
/** Parte do trecho em que a linha sobe. */
const SOBE = [0.62, 0.95];

export function iniciarLinha(secao: HTMLElement) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const palco = secao.querySelector<HTMLElement>('[data-palco]')!;
  const titulo = secao.querySelector<HTMLElement>('.topo')!;
  const canvas = secao.querySelector('canvas')!;
  const ctx = canvas.getContext('2d')!;
  const header = document.querySelector('header');
  const trechos = [...secao.querySelectorAll<HTMLElement>('[data-etapa]')].map((li) => ({
    li,
    texto: li.querySelector<HTMLElement>('.texto')!,
    promo: li.querySelector<HTMLElement>('.promocao'),
    ano: Number(li.dataset.inicio),
    anos: Number(li.dataset.anos),
    /** Anos de casa até a promoção; 0 quando não houve ou não se sabe. */
    antes: li.dataset.promocao ? Number(li.dataset.promocao) - Number(li.dataset.inicio) : 0,
    de: Number(li.dataset.de),
    ate: Number(li.dataset.ate),
    x: 0,
    w: 0,
    promoL: 0,
    alturaTexto: 0,
    larg: 0,
  }));
  if (!trechos.length) return;

  const serifa = getComputedStyle(trechos[0].li.querySelector('h3')!).fontFamily;
  const mono = getComputedStyle(trechos[0].li.querySelector('.periodo')!).fontFamily;
  const letras = [...('{}()=>;[]<>/*+&|!?:.01'.repeat(4) + trechos.map((t) => t.li.textContent).join('').replace(/\s/g, ''))];

  let W = 0;
  let H = 0;
  let topo = 0;
  let dpr = 1;
  let total = 0;
  let degrau = 0;
  let base = 0;
  /** Quanto a câmera acompanha a subida: com 1, o cursor fica sempre na mesma altura da tela. */
  let acompanha = 1;
  let margem = 0;
  let corpoAno = 0;
  let soltas: { s: number; r: number; dx: number; ch: string; fase: number; tam: number }[] = [];

  /** Em que parte da tela o cursor fica depois dos primeiros passos. */
  const avanco = () => (W < 768 ? 0.8 : 0.66);

  const nivel = (x: number) => {
    const t = trechos.find((q) => x < q.x + q.w) ?? trechos[trechos.length - 1];
    return t.de + (t.ate - t.de) * suave(limita(((x - t.x) / t.w - SOBE[0]) / (SOBE[1] - SOBE[0])));
  };
  /** Onde o cursor começa: já dentro da primeira empresa, para a tela não abrir vazia. */
  const partida = () => Math.min(230, trechos[0].w * 0.45);

  /** A altura da seção é definida já na abertura, para as âncoras da página caírem no lugar certo. */
  const reservar = () => {
    topo = header?.offsetHeight ?? 0;
    secao.style.setProperty('--topo', `${topo}px`);
    secao.style.setProperty('--percurso', `${innerHeight * 1.9}px`);
  };

  /** Mínimo de altura entre o título e a linha, onde ficam o ano e a promoção. */
  const VAO = 56;
  /** Mínimo de altura entre a linha e o texto. */
  const ABAIXO = 30;

  /**
   * Liga o efeito e mede os textos com ele ligado. Se a tela for baixa demais para o maior deles (celular
   * deitado, por exemplo), desliga: a seção vira a fita que rola para o lado, onde se lê tudo.
   */
  let cabe = true;
  const ligar = () => {
    secao.dataset.ativa = '';
    reservar();
    W = palco.clientWidth;
    H = palco.clientHeight;
    const escala = Math.min(1.3, Math.max(0.8, W / 1440));
    const [minimo, porAno] = W < 768 ? [270, 34] : [330 * escala, 78 * escala];
    for (const t of trechos) {
      t.w = minimo + porAno * t.anos;
      // Em telas largas, o texto não passa do trecho da empresa, para não invadir o da próxima.
      t.larg = W < 768 ? W - 48 : Math.min(t.w - 40, 460);
      t.li.style.setProperty('--larg', `${t.larg}px`);
    }
    for (const t of trechos) t.alturaTexto = t.texto.offsetHeight;
    const maior = Math.max(...trechos.map((t) => t.alturaTexto));
    cabe = titulo.offsetHeight + 24 + VAO + ABAIXO + maior <= H;
    if (!cabe) delete secao.dataset.ativa;
  };

  const montar = () => {
    dpr = Math.min(devicePixelRatio, 2);
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    margem = Math.max(24, (W - 1104) / 2);
    let x = 0;
    for (const t of trechos) {
      t.x = x;
      x += t.w;
      t.promoL = t.promo?.offsetWidth ?? 0;
    }
    // No fim, a última empresa ainda está inteira na tela.
    const ultimo = trechos[trechos.length - 1];
    ultimo.w = Math.min(ultimo.w, W * avanco() - margem);
    total = ultimo.x + ultimo.w;
    // A linha fica na altura em que todos os textos cabem embaixo dela e o ano cabe entre ela e o título.
    const teto = titulo.offsetHeight + 24;
    const maior = Math.max(...trechos.map((t) => t.alturaTexto));
    // Em telas baixas o degrau encolhe, para o texto não sair por baixo.
    degrau = Math.min(H * 0.19, Math.max(36, (H - 46 - (teto + VAO) - maior) / 0.9));
    // Enquanto a linha sobe, o texto desce junto com a câmera: essa folga também conta.
    const ocupa = trechos.map((t) => t.alturaTexto + (t.ate - t.de) * degrau * 0.9);
    base = Math.max(teto + VAO, Math.min(H * 0.6, H - 46 - Math.max(...ocupa)));
    corpoAno = Math.min(H * 0.27, (trechos[0].w * SOBE[0]) / 1.8, (base - teto) / 0.72);
    const folga = Math.max(0, base - teto - corpoAno * 0.72);
    acompanha = 1 - Math.min(0.28, folga / (ultimo.ate * degrau || 1));
    soltas = [];
    for (let s = 0; s < total + W; s += 3.6) {
      const r = Math.random() * 2 - 1;
      soltas.push({
        s,
        r: Math.sign(r) * Math.abs(r) ** 0.8,
        dx: Math.random() * 2 - 1,
        ch: letras[Math.floor(Math.random() * letras.length)],
        fase: Math.random() * 7,
        tam: Math.random() < 0.15 ? 19 : 12,
      });
    }
  };

  let alvo = 0;
  let cursor = 0;
  let mexeu = 0;
  const medir = () => {
    const p = limita((topo - secao.getBoundingClientRect().top) / (innerHeight * 1.82));
    alvo = partida() + (total - partida()) * p;
  };

  const desenhar = (agora: number) => {
    // O cursor começa perto da margem e se afasta dela nos primeiros passos.
    const estreita = W < 768;
    const de0 = margem + partida();
    const tela = de0 + (W * avanco() - de0) * suave(limita((cursor - partida()) / (W * 0.8)));
    const cx = cursor - tela;
    const nc = nivel(cursor);
    const ty = (n: number) => base - n * degrau + nc * degrau * acompanha;
    const ly = (x: number) => ty(nivel(x));
    const yc = ly(cursor);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    // Os anos, de pé em cima da linha, e o texto de cada empresa embaixo.
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    for (const t of trechos) {
      const x = t.x - cx;
      const y = ty(t.de);
      // No celular só cabe um texto por vez: ele fica parado e dá lugar ao próximo. Em telas largas ele anda
      // com a linha, mas segura na margem enquanto a empresa durar.
      const fim = t === trechos[trechos.length - 1] ? Infinity : t.x + t.w;
      const chegou = suave(limita(estreita && t.x > 0 ? (cursor - t.x - 50) / 90 : (cursor - t.x) / 150));
      const passou = suave(limita(estreita ? (cursor - fim + 60) / 80 : (cursor - fim - 160) / 420));
      const luz = chegou * (1 - passou * (estreita ? 1 : 0.65));
      const tx = estreita ? margem : Math.max(x, Math.min(margem, x + t.w - t.larg - 40));
      t.texto.style.transform = `translate(${tx.toFixed(1)}px, ${(y + ABAIXO + (1 - chegou) * 18).toFixed(1)}px)`;
      t.texto.style.opacity = luz.toFixed(3);
      if (t.promo) {
        const pronto = suave(limita((cursor - t.x - t.w * 0.84) / (t.w * 0.12)));
        const some = suave(limita((cursor - fim - 160) / 420)) * 0.65;
        t.promo.style.transform = `translate(${(x + t.w - 20 - t.promoL).toFixed(1)}px, ${(ty(t.ate) - 74 + (1 - pronto) * 12).toFixed(1)}px)`;
        t.promo.style.opacity = (pronto * (1 - some)).toFixed(3);
      }
      if (x > W || x + t.w < -40) continue;
      const brilho = suave(limita((cursor - t.x) / 150)) * (1 - suave(limita((cursor - fim - 160) / 420)) * 0.65);
      ctx.font = `${corpoAno}px ${serifa}`;
      const g = ctx.createLinearGradient(0, y - corpoAno * 0.7, 0, y);
      g.addColorStop(0, `rgba(232,233,235,${0.05 + brilho * 0.85})`);
      g.addColorStop(1, `rgba(120,150,150,${0.04 + brilho * 0.32})`);
      ctx.fillStyle = g;
      ctx.fillText(String(t.ano), x - corpoAno * 0.03, y - 12);
      // Um risco por ano. O da promoção fica onde a linha começa a subir, e os outros se dividem em volta.
      for (let k = 1; k < t.anos; k++) {
        const f = !t.antes
          ? k / t.anos
          : k <= t.antes
            ? (k / t.antes) * SOBE[0]
            : SOBE[0] + ((k - t.antes) / (t.anos - t.antes)) * (1 - SOBE[0]);
        const mx = t.x + t.w * f;
        const aceso = limita((cursor - mx) / 60);
        if (aceso <= 0) continue;
        ctx.fillStyle = `rgba(94,234,212,${aceso * 0.7})`;
        ctx.fillRect(mx - cx, ly(mx) - 6, 1, 12);
      }
    }

    // A linha já escrita: forte perto do cursor, mais apagada no passado.
    ctx.lineJoin = ctx.lineCap = 'round';
    const cor = ctx.createLinearGradient(tela - W * 0.6, 0, tela, 0);
    cor.addColorStop(0, 'rgba(94,234,212,.32)');
    cor.addColorStop(0.75, 'rgba(94,234,212,.85)');
    cor.addColorStop(1, '#d9fbf4');
    ctx.strokeStyle = cor;
    ctx.beginPath();
    for (let x = Math.max(0, cx - 20); x < cursor; x += 6) ctx.lineTo(x - cx, ly(x));
    ctx.lineTo(tela, yc);
    for (const [larg, alfa] of [[16, 0.05], [7, 0.12], [2.2, 1]]) {
      ctx.lineWidth = larg;
      ctx.globalAlpha = alfa;
      ctx.stroke();
    }

    // No celular, o texto novo entra onde ainda passa a linha da empresa anterior: ela se apaga ali.
    if (estreita) {
      ctx.globalCompositeOperation = 'destination-out';
      for (const t of trechos) {
        const a = t.x > 0 ? Math.min(1, Number(t.texto.style.opacity) * 3) : 0;
        if (a <= 0) continue;
        const y = ty(t.de);
        const apaga = ctx.createLinearGradient(0, y + 6, 0, y + 28);
        apaga.addColorStop(0, 'rgba(0,0,0,0)');
        apaga.addColorStop(1, `rgba(0,0,0,${a})`);
        ctx.fillStyle = apaga;
        ctx.globalAlpha = 1;
        ctx.fillRect(0, y + 6, Math.min(W, Math.max(0, cursor - cx - 20)), H);
      }
    }

    // O brilho em volta do cursor, por trás de tudo.
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'destination-over';
    const halo = ctx.createRadialGradient(tela, yc, 0, tela, yc, Math.max(320, W * 0.34));
    halo.addColorStop(0, 'rgba(94,234,212,.13)');
    halo.addColorStop(0.4, 'rgba(94,234,212,.04)');
    halo.addColorStop(1, 'rgba(94,234,212,0)');
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'source-over';

    // As letras soltas, que se alinham ao chegar no cursor.
    const alcance = Math.max(260, W * 0.36);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const l of soltas) {
      const d = l.s - cursor;
      if (d < 0) continue;
      if (d > W) break;
      const solto = suave(limita(d / alcance));
      const x = l.s - cx + l.dx * solto * 60 + Math.sin(agora * 0.0004 + l.fase * 3) * solto * 10;
      const y = ly(l.s) + l.r * solto * H * 0.36 + Math.cos(agora * 0.0005 + l.fase) * solto * 12;
      if (x > W + 10) continue;
      ctx.globalAlpha = (0.95 - solto * 0.6) * (1 - 0.5 * Math.abs(l.r) * solto);
      ctx.fillStyle = solto < 0.35 ? VERDE : l.tam > 12 ? '#7fa9a3' : '#79808c';
      ctx.font = `${Math.round(l.tam * (0.55 + 0.45 * limita(solto * 3)))}px ${mono}`;
      ctx.fillText(l.ch, x, y);
    }

    // O cursor, o mesmo do nome no alto da página: pisca quando a linha para.
    if (agora - mexeu < 500 || agora % 1100 < 620) {
      ctx.fillStyle = VERDE;
      for (const [w, h, a] of [[22, 60, 0.06], [10, 46, 0.14], [3, 36, 1]]) {
        ctx.globalAlpha = a;
        ctx.beginPath();
        ctx.roundRect(tela - w / 2 + 2, yc - h / 2, w, h, w / 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  };

  let visivel = false;
  let pedido = 0;
  let antes = 0;
  const quadro = (agora: number) => {
    pedido = 0;
    if (!visivel || !cabe) return;
    const dt = Math.min(100, agora - antes);
    antes = agora;
    const d = alvo - cursor;
    if (Math.abs(d) > 0.5) mexeu = agora;
    cursor = Math.abs(d) < 0.1 ? alvo : cursor + d * (1 - Math.exp(-dt / 110));
    desenhar(agora);
    pedido = requestAnimationFrame(quadro);
  };

  const iniciar = () => {
    ligar();
    if (!cabe) return;
    montar();
    medir();
    cursor = alvo;
    desenhar(performance.now());
    if (visivel && !pedido) pedido = requestAnimationFrame(quadro);
  };
  // Em telas baixas, mede já na abertura se cabe, para a altura da página não mudar durante a leitura.
  if (innerHeight < 620) ligar();
  else {
    secao.dataset.ativa = '';
    reservar();
  }
  aoChegarPerto(secao, () => {
    iniciar();
    if (document.fonts.status !== 'loaded') document.fonts.ready.then(iniciar);
    new IntersectionObserver(([e]) => {
      visivel = e.isIntersecting;
      medir();
      if (visivel && !pedido) pedido = requestAnimationFrame(quadro);
    }).observe(secao);
  });
  addEventListener('scroll', () => visivel && medir(), { passive: true });
  // No celular, a barra do navegador muda só a altura: não precisa refazer tudo.
  let largura = innerWidth;
  let altura = innerHeight;
  addEventListener('resize', () => {
    if (innerWidth === largura && Math.abs(innerHeight - altura) < 130) return;
    largura = innerWidth;
    altura = innerHeight;
    iniciar();
  });
}
