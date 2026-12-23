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
    /**
     * Chave do Web3Forms (https://web3forms.com), que recebe o formulário e repassa para o meu e-mail.
     * É pública por natureza: só serve para enviar mensagens para mim, não para ler nada.
     * Vazia = o formulário de e-mail não aparece no site publicado, só no `npm run dev`.
     */
    formulario: '95cd1b2c-b2a3-42e0-bd1e-dd4226ab24f3',
    /** URL completa do perfil no LinkedIn. Vazio = o link não aparece. */
    linkedin: 'https://www.linkedin.com/in/leonardo-tostes-5773b345/',
    /**
     * Número do WhatsApp só com dígitos, com DDI e DDD (ex.: 5511999999999).
     * O número nunca aparece escrito na página, só no endereço que o botão abre.
     * Vazio = a opção não aparece.
     */
    whatsapp: '5521981712186',
  },
} as const;
