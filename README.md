# leonardotostes.com.br

Portfólio profissional de Leonardo Tostes: trajetória de 2009 até hoje, projetos e competências em engenharia de software.
O site é publicado em português, inglês e espanhol.

**Stack:** [Astro](https://astro.build) · TypeScript · Tailwind CSS · GSAP/ScrollTrigger · Three.js (só no hero) · Vercel

## Rodar localmente

Requer Node.js 22 ou mais recente.

```bash
npm install
npm run dev      # servidor local em http://localhost:4321
npm run check    # checagem de tipos
npm run build    # gera o site estático em dist/
```

## Idiomas

| Idioma    | URL                         |
| --------- | --------------------------- |
| Português | `/`, `/projetos/<projeto>`  |
| English   | `/en`, `/en/projects/<projeto>` |
| Español   | `/es`, `/es/proyectos/<projeto>` |

O site sugere o idioma do navegador, mas nunca redireciona sozinho. O seletor de idioma fica sempre visível.
Os textos fixos da interface ficam em [`src/i18n/ui.ts`](src/i18n/ui.ts).

## Conteúdo

O conteúdo é atualizado só por arquivos de dados em [`src/content`](src/content), sem mexer nos componentes.
Cada coleção tem uma pasta por idioma, com arquivos de mesmo nome:

```text
src/content/
├── trajetoria/{pt,en,es}/*.md    etapas da linha do tempo
├── projetos/{pt,en,es}/*.md      projetos: o que eram e qual foi a minha atuação
├── secoes/{pt,en,es}/*.md        texto do "Sobre"
└── competencias/{pt,en,es}.json  stack e competências
```

Os campos de cada tipo estão documentados em [`src/content.config.ts`](src/content.config.ts).
Se faltar um campo obrigatório, o build falha e mostra o arquivo com problema.

Todo arquivo tem o campo obrigatório `confidencial`. Com `confidencial: true`, o item é ignorado no build e nunca vai para o site.

Os dados de contato ficam em [`src/config/site.ts`](src/config/site.ts).
O formulário de e-mail é entregue pelo [Web3Forms](https://web3forms.com): sem a chave nesse arquivo, ele só aparece no `npm run dev`.

## Licença

- **Código:** [MIT](LICENSE).
- **Conteúdo:** textos, fotos, descrições de projetos e demais conteúdos sobre a carreira de Leonardo Tostes
  (incluindo tudo em `src/content` e as imagens do site) **não** estão cobertos pela licença MIT.
  Todos os direitos reservados.
