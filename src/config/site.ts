/**
 * Configurações gerais do site.
 * Dados de contato ficam aqui, e não nos componentes, para serem trocados num lugar só.
 */
export const site = {
  nome: 'Leonardo Tostes',

  /**
   * Enquanto for `false`, todas as páginas saem com `noindex`,
   * para o esqueleto e os dados de exemplo não aparecerem no Google.
   * Mude para `true` no lançamento, junto com o domínio próprio.
   */
  lancado: false,

  contato: {
    /** E-mail pessoal. Vazio = o botão não aparece. */
    email: '',
    /** URL completa do perfil no LinkedIn. Vazio = o botão não aparece. */
    linkedin: '',
    /**
     * Número do WhatsApp só com dígitos, com DDI e DDD (ex.: 5511999999999).
     * O número nunca aparece escrito na página, só no link do botão.
     * Vazio = o botão não aparece.
     */
    whatsapp: '',
  },
} as const;
