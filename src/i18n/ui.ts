/**
 * Textos fixos da interface (menu, botões, rótulos) nos três idiomas.
 * O conteúdo de carreira e projetos NÃO fica aqui: fica em src/content.
 */
export const languages = {
  pt: { nome: 'Português', curto: 'PT', htmlLang: 'pt-BR', intl: 'pt-BR' },
  en: { nome: 'English', curto: 'EN', htmlLang: 'en', intl: 'en-US' },
  es: { nome: 'Español', curto: 'ES', htmlLang: 'es', intl: 'es-ES' },
} as const;

export type Lang = keyof typeof languages;
export const langs = Object.keys(languages) as Lang[];
export const defaultLang: Lang = 'pt';

/** Segmentos de URL traduzidos (ex.: /projetos, /en/projects, /es/proyectos). */
export const routes = {
  projetos: { pt: 'projetos', en: 'projects', es: 'proyectos' },
} as const satisfies Record<string, Record<Lang, string>>;

export const ui = {
  pt: {
    'meta.descricao': 'Portfólio profissional de Leonardo Tostes: trajetória, projetos e liderança em tecnologia.',
    'nav.sobre': 'Sobre',
    'nav.trajetoria': 'Trajetória',
    'nav.projetos': 'Projetos',
    'nav.competencias': 'Competências',
    'nav.lideranca': 'Liderança',
    'nav.contato': 'Contato',
    'idioma.rotulo': 'Idioma',
    'idioma.sugestao': 'Este site também está disponível em português.',
    'idioma.ver': 'Ver em português',
    'idioma.fechar': 'Fechar',
    'hero.subtitulo': 'Tech lead · Engenharia de software',
    'trajetoria.atual': 'atual',
    'projetos.verMais': 'Ver projeto',
    'projetos.voltar': 'Voltar para projetos',
    'projetos.empresa': 'Atuei enquanto colaborador da empresa',
    'projetos.cliente': 'Cliente',
    'projetos.papel': 'Meu papel',
    'projetos.periodo': 'Período',
    'projetos.tecnologias': 'Tecnologias',
    'projetos.desafio': 'O desafio',
    'projetos.atuacao': 'Minha atuação',
    'contato.titulo': 'Vamos conversar',
    'contato.email': 'E-mail',
    'contato.linkedin': 'LinkedIn',
    'contato.whatsapp': 'WhatsApp',
    'rodape.direitos': 'Todos os direitos reservados.',
    'pular': 'Pular para o conteúdo',
  },
  en: {
    'meta.descricao': 'Professional portfolio of Leonardo Tostes: career, projects and technology leadership.',
    'nav.sobre': 'About',
    'nav.trajetoria': 'Career',
    'nav.projetos': 'Projects',
    'nav.competencias': 'Skills',
    'nav.lideranca': 'Leadership',
    'nav.contato': 'Contact',
    'idioma.rotulo': 'Language',
    'idioma.sugestao': 'This site is also available in English.',
    'idioma.ver': 'View in English',
    'idioma.fechar': 'Close',
    'hero.subtitulo': 'Tech lead · Software engineering',
    'trajetoria.atual': 'present',
    'projetos.verMais': 'View project',
    'projetos.voltar': 'Back to projects',
    'projetos.empresa': 'Worked on it as an employee of',
    'projetos.cliente': 'Client',
    'projetos.papel': 'My role',
    'projetos.periodo': 'Period',
    'projetos.tecnologias': 'Technologies',
    'projetos.desafio': 'The challenge',
    'projetos.atuacao': 'What I did',
    'contato.titulo': "Let's talk",
    'contato.email': 'Email',
    'contato.linkedin': 'LinkedIn',
    'contato.whatsapp': 'WhatsApp',
    'rodape.direitos': 'All rights reserved.',
    'pular': 'Skip to content',
  },
  es: {
    'meta.descricao': 'Portafolio profesional de Leonardo Tostes: trayectoria, proyectos y liderazgo en tecnología.',
    'nav.sobre': 'Sobre mí',
    'nav.trajetoria': 'Trayectoria',
    'nav.projetos': 'Proyectos',
    'nav.competencias': 'Competencias',
    'nav.lideranca': 'Liderazgo',
    'nav.contato': 'Contacto',
    'idioma.rotulo': 'Idioma',
    'idioma.sugestao': 'Este sitio también está disponible en español.',
    'idioma.ver': 'Ver en español',
    'idioma.fechar': 'Cerrar',
    'hero.subtitulo': 'Tech lead · Ingeniería de software',
    'trajetoria.atual': 'actual',
    'projetos.verMais': 'Ver proyecto',
    'projetos.voltar': 'Volver a proyectos',
    'projetos.empresa': 'Participé como colaborador de la empresa',
    'projetos.cliente': 'Cliente',
    'projetos.papel': 'Mi rol',
    'projetos.periodo': 'Período',
    'projetos.tecnologias': 'Tecnologías',
    'projetos.desafio': 'El desafío',
    'projetos.atuacao': 'Mi actuación',
    'contato.titulo': 'Conversemos',
    'contato.email': 'Correo',
    'contato.linkedin': 'LinkedIn',
    'contato.whatsapp': 'WhatsApp',
    'rodape.direitos': 'Todos los derechos reservados.',
    'pular': 'Saltar al contenido',
  },
} as const satisfies Record<Lang, Record<string, string>>;

export type UiKey = keyof (typeof ui)['pt'];
