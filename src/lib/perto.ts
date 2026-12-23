/**
 * Chama `fazer` uma única vez, quando o elemento está a uma tela de aparecer.
 * Os efeitos da página se preparam assim, para não pesarem todos juntos na abertura.
 */
export function aoChegarPerto(el: Element, fazer: () => void) {
  new IntersectionObserver(
    (entradas, observador) => {
      if (!entradas.some((e) => e.isIntersecting)) return;
      observador.disconnect();
      fazer();
    },
    { rootMargin: '100% 0px' },
  ).observe(el);
}
