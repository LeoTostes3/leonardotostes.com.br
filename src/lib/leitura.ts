/**
 * Texto que "acende" palavra por palavra conforme passa pela linha de leitura da tela,
 * como se a luz do hero descesse junto com a rolagem. Com movimento reduzido, nada muda.
 */
export function iniciarLeitura(el: HTMLElement) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  // Embrulha cada palavra num <span>, sem mexer em links ou ênfases que estejam no texto.
  const textos: Text[] = [];
  const andar = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  while (andar.nextNode()) textos.push(andar.currentNode as Text);
  const palavras: HTMLElement[] = [];
  for (const t of textos) {
    const frag = document.createDocumentFragment();
    for (const pedaco of (t.textContent ?? '').split(/(\s+)/)) {
      if (!pedaco) continue;
      if (/^\s+$/.test(pedaco)) {
        frag.append(pedaco);
        continue;
      }
      const s = document.createElement('span');
      s.className = 'palavra';
      s.textContent = pedaco;
      palavras.push(s);
      frag.append(s);
    }
    t.replaceWith(frag);
  }
  el.dataset.leituraPronta = '';

  let pedido = 0;
  const atualizar = () => {
    pedido = 0;
    const linha = innerHeight * 0.78;
    const faixa = innerHeight * 0.32;
    for (const p of palavras) {
      const r = p.getBoundingClientRect();
      const luz = Math.min(1, Math.max(0, (linha - (r.top + r.height / 2)) / faixa));
      p.style.setProperty('--luz', luz.toFixed(3));
      // A palavra que está acendendo agora ganha um brilho verde, que some quando ela termina.
      p.style.setProperty('--brilho', (Math.sin(luz * Math.PI) * 0.7).toFixed(3));
    }
  };
  const pedir = () => {
    if (!pedido) pedido = requestAnimationFrame(atualizar);
  };
  addEventListener('scroll', pedir, { passive: true });
  addEventListener('resize', pedir);
  atualizar();
}
