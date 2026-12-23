/**
 * Parallax da passagem do hero para a segunda dobra (Sobre): "Recompilar".
 *
 * O hero fica preso logo abaixo do menu por uma tela e meia de rolagem. Nesse percurso a pedra se
 * apaga, o nome se desfaz nas próprias letras e elas viajam até o texto do Sobre, que sobe por cima
 * do palco; cada letra é decodificada na letra certa da frase (src/lib/recompilar.ts).
 *
 * O CSS está no Hero.astro (`data-dobra`). Este módulo mede a rolagem, desenha as letras e devolve à
 * pedra o quanto ela deve se apagar.
 */
import { ENTRADA, SEM_ROLAGEM, type Rolagem } from './pedra';
import { criarRecompilar } from './recompilar';

const suave = (x: number) => x * x * (3 - 2 * x);
const limita = (x: number) => Math.min(1, Math.max(0, x));

/** Liga o parallax no hero e devolve o que a pedra lê a cada quadro. */
export function iniciarDobra(secao: HTMLElement) {
  const palco = secao.querySelector<HTMLElement>('[data-hero-palco]')!;
  const nome = secao.querySelector<HTMLElement>('[data-hero-nome]')!;
  const papel = secao.querySelector<HTMLElement>('[data-hero-papel]')!;
  const frase = secao.querySelector<HTMLElement>('[data-hero-frase]')!;
  const header = document.querySelector('header');
  secao.dataset.dobra = '';

  // A seção seguinte ao hero (o Sobre) e o texto dela.
  let seguinte = secao.nextElementSibling;
  while (seguinte && seguinte.tagName !== 'SECTION') seguinte = seguinte.nextElementSibling;
  const alvos = seguinte ? [...seguinte.querySelectorAll<HTMLElement>('[data-leitura]')] : [];

  // O hero fica preso logo abaixo do menu, que também é fixo no topo.
  let topo = 0;
  const medirTopo = () => {
    topo = header?.offsetHeight ?? 0;
    secao.style.setProperty('--topo', `${topo}px`);
  };
  medirTopo();
  if (header) new ResizeObserver(medirTopo).observe(header);

  const percurso = () => secao.offsetHeight - palco.offsetHeight;
  const rolado = () => Math.min(Math.max(0, topo - secao.getBoundingClientRect().top), percurso());

  const recompilar = criarRecompilar(palco, nome, alvos);
  let montado = false;
  addEventListener('resize', () => (montado = false));
  // Preparar as letras pesa no celular: fica para depois da entrada do hero ou para a primeira rolagem.
  let adiantar = false;
  setTimeout(() => (adiantar = true), ENTRADA.formar + ENTRADA.varrer + 1000);

  let ultimo = { s: -1, P: -1, rolagem: SEM_ROLAGEM };
  const ler = (): Rolagem => {
    const s = rolado();
    const P = percurso();
    // Com a página parada, o que está desenhado continua valendo.
    if (montado && s === ultimo.s && P === ultimo.P) return ultimo.rolagem;
    if (!montado) {
      if (s === 0 && !adiantar) return SEM_ROLAGEM;
      recompilar.montar(P, s);
      montado = true;
    }
    const p = limita(s / P);
    papel.style.opacity = frase.style.opacity = String(1 - limita(p * 6));
    recompilar.quadro(p, s, P);
    // O texto de verdade aparece quando as letras terminam de montá-lo.
    secao.toggleAttribute('data-recompilado', p > 0.95);
    ultimo = { s, P, rolagem: { apaga: suave(limita(p / 0.14)) } };
    return ultimo.rolagem;
  };

  return { ler };
}
