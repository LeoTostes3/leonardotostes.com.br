/**
 * "Retrato em código": a foto do Sobre redesenhada com as letras do próprio texto do Sobre.
 *
 * Cada célula da grade recebe uma letra, na ordem de leitura, com brilho igual ao da foto naquele
 * ponto. Ao entrar na tela, as células trocam entre as letras do nome até travar na letra certa (como
 * no "Recompilar"). Continuando a rolar, uma luz passa da janela para o outro lado e o código vira foto
 * até a metade do rosto: metade pessoa, metade código. O mouse funciona como uma lente: mostra o que está por baixo.
 *
 * O <img> continua na página: é ele que aparece sem JavaScript ou com movimento reduzido.
 */
const VERDE = '#5eead4';
const CLARO = '#d9fbf4';
const suave = (x: number) => x * x * (3 - 2 * x);
const limita = (x: number) => Math.min(1, Math.max(0, x));

interface Celula {
  col: number;
  lin: number;
  /** Letra do texto do Sobre (índice na folha de letras). */
  letra: number;
  /** Letra em exibição, que pode estar trocando. */
  atual: number;
  /** Brilho da foto neste ponto, já com contraste, de 0 a 1. */
  luz: number;
  forca: number;
  claro: boolean;
  /** Ordem de chegada e de virada para foto, de 0 a 1. */
  chega: number;
  vira: number;
  /** Quanto de foto a célula tem no fim, de 0 a 1. */
  fim: number;
}

export function iniciarRetrato(el: HTMLElement, texto: string, nome: string) {
  const img = el.querySelector('img')!;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (!img.complete || !img.naturalWidth) {
    img.addEventListener('load', () => iniciarRetrato(el, texto, nome), { once: true });
    return;
  }

  const novo = (w = 1, h = 1) => Object.assign(document.createElement('canvas'), { width: w, height: h });
  const canvas = novo();
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%';
  el.append(canvas);
  el.dataset.ativo = '';
  const ctx = canvas.getContext('2d')!;
  const foto = novo();
  const fctx = foto.getContext('2d')!;
  const mascara = novo();
  const mctx = mascara.getContext('2d')!;
  const brilhoC = novo();
  const bctx = brilhoC.getContext('2d')!;

  const letrasNome = [...new Set(nome.replace(/\s/g, ''))];
  const letrasTexto = [...texto.replace(/\s/g, '')];
  const folha = [...new Set([...letrasNome, ...letrasTexto])];
  let celulas: Celula[] = [];
  let pontosMascara: ImageData;
  let pontosBrilho: ImageData;
  let atlas: HTMLCanvasElement;
  let larg = 0;
  let alt = 0;
  let lado = 0;

  const montar = () => {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const { width, height } = el.getBoundingClientRect();
    canvas.width = foto.width = Math.round(width * dpr);
    canvas.height = foto.height = Math.round(height * dpr);
    const cols = Math.round(Math.min(80, width / 4.6));
    larg = canvas.width / cols;
    const lins = Math.round(canvas.height / (larg * 1.4));
    alt = canvas.height / lins;
    mascara.width = brilhoC.width = cols;
    mascara.height = brilhoC.height = lins;
    pontosMascara = mctx.createImageData(cols, lins);
    pontosBrilho = bctx.createImageData(cols, lins);

    // Folha com todas as letras em verde (em cima) e em claro (embaixo).
    lado = Math.ceil(alt * 1.25);
    atlas = novo(lado * folha.length, lado * 2);
    const a = atlas.getContext('2d')!;
    a.font = `700 ${alt * 1.12}px ui-monospace, "Cascadia Code", Menlo, Consolas, monospace`;
    a.textAlign = 'center';
    a.textBaseline = 'middle';
    [VERDE, CLARO].forEach((cor, l) => {
      a.fillStyle = cor;
      folha.forEach((ch, i) => a.fillText(ch, (i + 0.5) * lado, (l + 0.5) * lado));
    });

    // A foto reduzida a um ponto por célula dá o brilho de cada letra.
    const mini = novo(cols, lins).getContext('2d', { willReadFrequently: true })!;
    mini.imageSmoothingQuality = 'high';
    mini.drawImage(img, 0, 0, cols, lins);
    const px = mini.getImageData(0, 0, cols, lins).data;
    celulas = [];
    let k = 0;
    for (let lin = 0; lin < lins; lin++) {
      for (let col = 0; col < cols; col++) {
        const i = (lin * cols + col) * 4;
        const alfa = px[i + 3] / 255;
        if (alfa < 0.06) continue;
        // Realça o detalhe (olhos, nariz, boca) contra a média em volta, senão ele se perde nas letras.
        let soma = 0;
        let n = 0;
        for (let dl = -4; dl <= 4; dl += 2)
          for (let dc = -6; dc <= 6; dc += 2) {
            const j = ((lin + dl) * cols + col + dc) * 4;
            if (col + dc < 0 || col + dc >= cols || !(px[j + 3] > 200)) continue;
            soma += px[j + 1];
            n++;
          }
        const bruto = px[i + 1] / 255;
        const luz = limita((bruto + (n ? bruto - soma / n / 255 : 0) * 0.9 - 0.08) / 0.66);
        const x = col / cols;
        const y = lin / lins;
        const acaso = Math.random();
        const letra = folha.indexOf(letrasTexto[k++ % letrasTexto.length]);
        celulas.push({
          col,
          lin,
          letra,
          atual: letra,
          luz: luz * alfa,
          forca: alfa * (0.16 + 0.84 * luz),
          claro: luz > 0.8,
          chega: y * 0.55 + acaso * 0.45,
          vira: limita(x * 0.74 + y * 0.2 + acaso * 0.06),
          // Foto do lado da janela, código do outro, com a divisa um pouco inclinada no meio do rosto.
          fim: 1 - suave(limita((x + y * 0.12 - 0.44 + (acaso - 0.5) * 0.06) / 0.2)),
        });
      }
    }
  };

  // Onde a rolagem está: `chegada` monta o código, `virada` troca o código pela foto.
  let chegada = 0;
  let virada = 0;
  let alvoChegada = 0;
  let alvoVirada = 0;
  const medir = () => {
    const vh = innerHeight;
    const r = el.getBoundingClientRect();
    alvoChegada = limita((vh * 0.98 - r.top) / (vh * 0.62));
    const preso = getComputedStyle(el).position === 'sticky';
    if (preso) {
      // Ao lado do texto: vira foto enquanto o texto passa, e termina junto com ele.
      const c = el.parentElement!.getBoundingClientRect();
      const inicio = vh * 0.2;
      const fim = Math.min(inicio - vh * 0.3, vh * 0.92 - c.height);
      alvoVirada = limita((inicio - c.top) / (inicio - fim));
    } else {
      const meio = r.top + r.height / 2;
      alvoVirada = limita((vh * 0.66 - meio) / (vh * 0.26));
    }
  };

  // Lente do mouse, em células.
  const lente = { x: 0, y: 0, forca: 0, alvo: 0 };
  el.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    const r = el.getBoundingClientRect();
    lente.x = ((e.clientX - r.left) / r.width) * canvas.width;
    lente.y = ((e.clientY - r.top) / r.height) * canvas.height;
    lente.alvo = 1;
    pedir();
  });
  el.addEventListener('pointerleave', () => {
    lente.alvo = 0;
    pedir();
  });

  const sorteia = () => (Math.random() * letrasNome.length) | 0;

  const desenhar = (troca: boolean) => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const m = pontosMascara.data;
    m.fill(0);
    const b = pontosBrilho.data;
    b.fill(0);
    const raio = canvas.width * 0.27;
    const cols = mascara.width;
    let temCodigo = false;
    let temFoto = false;

    for (const c of celulas) {
      const t = limita((chegada * 1.3 - c.chega) / 0.3);
      if (t <= 0) continue;
      const x = (c.col + 0.5) * larg;
      const y = (c.lin + 0.5) * alt;
      const v = suave(limita((virada * 1.16 - c.vira) / 0.16));
      let f = v * c.fim;
      if (lente.forca > 0.01) {
        const d = Math.hypot(x - lente.x, y - lente.y) / raio;
        if (d < 1) f += suave(limita((1 - d) / 0.5)) * lente.forca * (1 - 2 * f);
      }
      if (f > 0.004) {
        m[(c.lin * cols + c.col) * 4 + 3] = f * 255;
        temFoto = true;
      }
      if (f > 0.99) continue;
      temCodigo = true;

      // Trocando: ainda chegando, ou na borda da luz que está passando agora.
      const passando = v > 0.02 && v < 0.98;
      if (troca) {
        if (t < 1 || passando) c.atual = Math.random() < 0.5 ? sorteia() : c.atual;
        else if (c.atual !== c.letra) c.atual = c.letra;
        else if (Math.random() < 0.004) c.atual = sorteia();
      }
      // Um véu verde bem fraco por trás das letras dá volume ao rosto.
      const j = (c.lin * cols + c.col) * 4;
      b[j] = 46;
      b[j + 1] = 150;
      b[j + 2] = 134;
      b[j + 3] = 255 * c.luz ** 1.3 * 0.42 * t * (1 - f);
      const brilho = passando ? 0.45 * Math.sin(v * Math.PI) : 0;
      ctx.globalAlpha = Math.min(1, (c.forca + brilho * c.forca) * t) * (1 - f);
      ctx.drawImage(atlas, c.atual * lado, c.claro || passando ? lado : 0, lado, lado, x - lado / 2, y - lado / 2, lado, lado);
    }
    ctx.globalAlpha = 1;
    if (temCodigo) {
      bctx.putImageData(pontosBrilho, 0, 0);
      ctx.globalCompositeOperation = 'destination-over';
      ctx.drawImage(brilhoC, 0, 0, canvas.width, canvas.height);
      ctx.globalCompositeOperation = 'source-over';
    }

    if (temFoto) {
      mctx.putImageData(pontosMascara, 0, 0);
      fctx.globalCompositeOperation = 'copy';
      fctx.imageSmoothingEnabled = true;
      fctx.drawImage(mascara, 0, 0, foto.width, foto.height);
      fctx.globalCompositeOperation = 'source-in';
      fctx.drawImage(img, 0, 0, foto.width, foto.height);
      ctx.drawImage(foto, 0, 0);
    }
  };

  let visivel = false;
  let pedido = 0;
  let ultimaTroca = 0;
  let sujo = true;
  const quadro = (agora: number) => {
    pedido = 0;
    if (!visivel) return;
    const passo = (de: number, para: number, k: number) => (Math.abs(para - de) < 0.002 ? para : de + (para - de) * k);
    const antes = chegada + virada * 2 + lente.forca * 4;
    chegada = passo(chegada, alvoChegada, 0.14);
    virada = passo(virada, alvoVirada, 0.1);
    lente.forca = passo(lente.forca, lente.alvo, 0.12);
    const mudou = antes !== chegada + virada * 2 + lente.forca * 4 || lente.alvo > 0;
    const troca = agora - ultimaTroca > 70;
    if (troca) ultimaTroca = agora;
    if (mudou || troca || sujo) {
      desenhar(troca);
      sujo = false;
    }
    // O código segue cintilando enquanto o retrato está na tela; fora dela, o laço para.
    pedir();
  };
  function pedir() {
    if (!pedido && visivel) pedido = requestAnimationFrame(quadro);
  }

  montar();
  medir();
  new IntersectionObserver(([e]) => {
    visivel = e.isIntersecting;
    medir();
    pedir();
  }).observe(el);
  addEventListener(
    'scroll',
    () => {
      medir();
      pedir();
    },
    { passive: true },
  );
  let largura = el.clientWidth;
  new ResizeObserver(() => {
    if (el.clientWidth === largura) return;
    largura = el.clientWidth;
    montar();
    medir();
    sujo = true;
    pedir();
  }).observe(el);
}
