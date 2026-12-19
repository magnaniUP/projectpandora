import { makeHelpArticle } from "./catalog-helper";
import { HelpArticleItem } from "./types";

export const CATALOG_PART_3A: HelpArticleItem[] = [
  // =========================================================================
  // 5.13 CATÁLOGO DE SERVIÇOS — IT SERVICE CATALOG (16 artigos)
  // =========================================================================
  makeHelpArticle({
    slug: "o-que-e-o-catalogo-de-servicos",
    categorySlug: "catalogo-servicos",
    title: "O que é o Catálogo de Serviços?",
    quickAnswer:
      "É a vitrine organizada dos serviços de TI que a sua organização oferece (como suporte de e-mail, acesso à rede, sistemas corporativos), com descrições, responsáveis, prazos de SLA e ofertas.",
    purpose: "Deixar claro para todos quais serviços existem, quem cuida de cada um e quais são as condições de atendimento.",
    whenToUse: "Para consultar ou organizar os serviços disponibilizados pela área de tecnologia.",
    prerequisites: "Permissão `services:read`.",
    steps: [
      "No menu lateral esquerdo, clique em 'Serviços'.",
      "Explore as abas disponíveis: Catálogo (visão de consulta), Administração e Categorias.",
    ],
    howToVerify: "A tela 'Catálogo de Serviços de TI' exibirá os serviços cadastrados na organização.",
    commonIssues: [
      {
        problem: "Posso fazer pedidos em um carrinho de compras por aqui?",
        solution:
          "Não. Na versão atual, o Catálogo de Serviços serve para consultar, organizar e documentar serviços e ofertas; não há carrinho de solicitações, aprovação de pedidos ou provisionamento automático.",
      },
    ],
    importantTip: "Mantenha o catálogo em linguagem simples para que qualquer funcionário entenda o que cada serviço entrega.",
    keywords: ["catalogo de servicos", "servicos ti", "o que e catalogo"],
    relatedSlugs: ["para-que-serve-o-catalogo-de-servicos", "diferenca-entre-catalogo-de-servicos-e-abertura-de-solicitacoes"],
    sortOrder: 1,
  }),
  makeHelpArticle({
    slug: "para-que-serve-o-catalogo-de-servicos",
    categorySlug: "catalogo-servicos",
    title: "Para que serve?",
    quickAnswer:
      "Serve para padronizar o portfólio de serviços da empresa, mostrar quem é o responsável por cada serviço, indicar prazos de atendimento (SLA) e conectar os serviços aos equipamentos da CMDB e manuais da Base de Conhecimento.",
    purpose: "Evitar dúvidas sobre o que a equipe de TI atende e quem procurar para cada sistema.",
    whenToUse: "Para consultar condições de atendimento ou estruturar os serviços da organização.",
    prerequisites: "Acesso ao módulo 'Serviços'.",
    steps: [
      "Consulte os serviços publicados na aba Catálogo.",
      "Clique em um serviço para ver suas ofertas, responsável, SLA, itens da CMDB e artigos relacionados.",
    ],
    howToVerify: "Cada serviço exibe sua ficha completa de atendimento.",
    commonIssues: [
      {
        problem: "O catálogo está vazio.",
        solution: "Um Administrador, Gerente ou Técnico com permissão `services:write` precisa cadastrar e publicar os serviços.",
      },
    ],
    importantTip: "Conectar serviços ao SLA e à CMDB facilita muito a priorização de incidentes.",
    keywords: ["para que serve catalogo", "portifolio servicos"],
    relatedSlugs: ["o-que-e-o-catalogo-de-servicos", "como-consultar-os-servicos-disponiveis"],
    sortOrder: 2,
  }),
  makeHelpArticle({
    slug: "como-consultar-os-servicos-disponiveis",
    categorySlug: "catalogo-servicos",
    title: "Como consultar os serviços disponíveis?",
    quickAnswer:
      "Acesse 'Serviços' no menu lateral e navegue pela aba 'Catálogo', onde você pode alternar entre visualização em cartões ou tabela.",
    purpose: "Ver rapidamente todos os serviços publicados na sua organização.",
    whenToUse: "Sempre que quiser saber quais serviços de TI existem na empresa.",
    prerequisites: "Permissão `services:read`.",
    steps: [
      "Clique em 'Serviços' no menu lateral.",
      "Na aba 'Catálogo', percorra os cartões ou mude para a visualização em tabela.",
      "Clique em qualquer serviço para abrir os detalhes completos.",
    ],
    howToVerify: "Todos os serviços publicados da organização ativa serão exibidos.",
    commonIssues: [
      {
        problem: "Um serviço que criei não aparece para os Visualizadores.",
        solution: "Confira se o serviço já foi publicado; serviços em rascunho não ficam visíveis no catálogo público.",
      },
    ],
    importantTip: "Use o filtro de categorias para achar rapidamente serviços de Acesso, Rede, Sistemas ou Equipamentos.",
    keywords: ["consultar servicos", "servicos disponiveis", "ver catalogo"],
    relatedSlugs: ["como-pesquisar-um-servico", "o-que-significa-servico-publicado"],
    sortOrder: 3,
  }),
  makeHelpArticle({
    slug: "como-pesquisar-um-servico",
    categorySlug: "catalogo-servicos",
    title: "Como pesquisar um serviço?",
    quickAnswer:
      "Na tela 'Serviços', digite o nome ou palavra-chave na barra de pesquisa e use os filtros de categoria ou status.",
    purpose: "Localizar um serviço específico rapidamente.",
    whenToUse: "Quando houver muitos serviços cadastrados no catálogo.",
    prerequisites: "Permissão `services:read`.",
    steps: [
      "Acesse 'Serviços' no menu lateral.",
      "Digite o termo no campo de busca (ex: 'E-mail' ou 'VPN').",
      "Se precisar, filtre pela categoria.",
    ],
    howToVerify: "A lista será filtrada mostrando apenas os serviços correspondentes.",
    commonIssues: [
      {
        problem: "Não encontrei o serviço pelo apelido.",
        solution: "Tente buscar por uma palavra mais geral ou limpe os filtros de categoria.",
      },
    ],
    importantTip: "Ao cadastrar serviços, inclua palavras comuns na descrição para facilitar a busca.",
    keywords: ["pesquisar servico", "buscar servico", "filtrar catalogo"],
    relatedSlugs: ["como-consultar-os-servicos-disponiveis", "como-visualizar-a-descricao-de-um-servico"],
    sortOrder: 4,
  }),
  makeHelpArticle({
    slug: "como-visualizar-a-descricao-de-um-servico",
    categorySlug: "catalogo-servicos",
    title: "Como visualizar a descrição de um serviço?",
    quickAnswer:
      "Clique sobre o cartão ou linha do serviço na tela 'Serviços' para abrir sua página de detalhes com descrição completa, ofertas e vínculos.",
    purpose: "Ler o que está incluído no serviço e quem é responsável por ele.",
    whenToUse: "Para entender detalhes de um serviço antes de abrir um incidente ou dúvida.",
    prerequisites: "Permissão `services:read`.",
    steps: [
      "Acesse 'Serviços'.",
      "Clique no título do serviço desejado.",
      "Leia a descrição, ofertas disponíveis, equipe responsável e vínculos na página de detalhes.",
    ],
    howToVerify: "A página `/services/[id]` abre com todas as informações do serviço.",
    commonIssues: [
      {
        problem: "A descrição está muito curta.",
        solution: "Quem administra o catálogo pode editar o serviço para detalhar melhor o escopo.",
      },
    ],
    importantTip: "Confira também os artigos da Base de Conhecimento vinculados dentro da página do serviço.",
    keywords: ["descricao servico", "detalhes servico"],
    relatedSlugs: ["como-consultar-as-condicoes-de-atendimento", "como-pesquisar-um-servico"],
    sortOrder: 5,
  }),
  makeHelpArticle({
    slug: "como-consultar-as-condicoes-de-atendimento",
    categorySlug: "catalogo-servicos",
    title: "Como consultar as condições de atendimento?",
    quickAnswer:
      "Abra a página de detalhes do serviço em 'Serviços' para conferir a política de SLA vinculada, as ofertas de serviço e o responsável/equipe pelo atendimento.",
    purpose: "Saber quais prazos, horários e opções de oferta valem para aquele serviço.",
    whenToUse: "Antes de acionar o suporte ou alinhar expectativas com a equipe.",
    prerequisites: "Permissão `services:read`.",
    steps: [
      "Clique em 'Serviços' e abra o serviço desejado.",
      "Veja a seção de Ofertas do Serviço e a política de SLA associada.",
      "Confira também os dados do responsável e da equipe.",
    ],
    howToVerify: "As condições e prazos configurados aparecem na ficha do serviço.",
    commonIssues: [
      {
        problem: "Não há política de SLA exibida.",
        solution: "O administrador do serviço pode vincular uma política de SLA na edição do serviço.",
      },
    ],
    importantTip: "Na versão atual, o catálogo exibe as condições para consulta; para registrar uma falha em um serviço, use o módulo 'Incidentes'.",
    keywords: ["condicoes atendimento", "sla servico", "ofertas servico"],
    relatedSlugs: ["como-visualizar-a-descricao-de-um-servico", "diferenca-entre-catalogo-de-servicos-e-abertura-de-solicitacoes"],
    sortOrder: 6,
  }),
  makeHelpArticle({
    slug: "o-que-significa-servico-publicado",
    categorySlug: "catalogo-servicos",
    title: "O que significa serviço publicado?",
    quickAnswer:
      "Significa que o serviço já passou por revisão/aprovação e está oficialmente disponível na aba 'Catálogo' para todos os usuários da organização consultarem.",
    purpose: "Diferenciar serviços prontos de serviços que ainda estão sendo preparados.",
    whenToUse: "Ao verificar o status de um serviço.",
    prerequisites: "Nenhum.",
    steps: [
      "Serviços com status 'Publicado' aparecem na aba principal do Catálogo.",
      "Serviços suspensos ou descontinuados saem do catálogo ativo.",
    ],
    howToVerify: "O selo de status exibe 'Publicado'.",
    commonIssues: [
      {
        problem: "Um serviço publicado foi tirado do ar.",
        solution: "Ele pode ser alterado para 'Suspenso' ou 'Descontinuado' por quem administra o catálogo.",
      },
    ],
    importantTip: "Publique apenas serviços que já tenham responsável e descrição claros.",
    keywords: ["servico publicado", "status publicado", "catalogo ativo"],
    relatedSlugs: ["o-que-significa-servico-em-rascunho", "como-publicar-um-servico"],
    sortOrder: 7,
  }),
  makeHelpArticle({
    slug: "o-que-significa-servico-em-rascunho",
    categorySlug: "catalogo-servicos",
    title: "O que significa serviço em rascunho?",
    quickAnswer:
      "Significa que o serviço ainda está sendo preparado pela equipe na aba 'Administração' e ainda não aparece na vitrine pública do Catálogo.",
    purpose: "Permitir montar a descrição, ofertas e vínculos antes de liberar para todos.",
    whenToUse: "Enquanto estiver cadastrando um novo serviço.",
    prerequisites: "Nenhum.",
    steps: [
      "Ao cadastrar um novo serviço, ele começa em Rascunho.",
      "Ele fica visível na aba 'Administração' para quem tem permissão de gestão.",
      "Quando estiver completo, siga o fluxo até Publicado.",
    ],
    howToVerify: "O selo do serviço mostra 'Rascunho'.",
    commonIssues: [
      {
        problem: "Usuários comuns não veem o serviço.",
        solution: "Isso é normal enquanto estiver em Rascunho; é necessário aprovar e publicar primeiro.",
      },
    ],
    importantTip: "Revise os vínculos com CMDB e Base de Conhecimento ainda na fase de rascunho.",
    keywords: ["servico rascunho", "draft servico"],
    relatedSlugs: ["o-que-significa-servico-publicado", "como-publicar-um-servico"],
    sortOrder: 8,
  }),
  makeHelpArticle({
    slug: "como-cadastrar-uma-categoria-servico",
    categorySlug: "catalogo-servicos",
    title: "Como cadastrar uma categoria?",
    quickAnswer:
      "Acesse 'Serviços' -> aba 'Categorias', clique para adicionar uma nova categoria, informe nome e descrição e salve.",
    purpose: "Agrupar os serviços por tema para facilitar a consulta dos usuários.",
    whenToUse: "Ao organizar ou expandir o Catálogo de Serviços.",
    prerequisites: "Permissão `services:manage_categories`.",
    steps: [
      "Clique em 'Serviços' no menu lateral.",
      "Abra a aba 'Categorias'.",
      "Preencha o formulário de nova categoria (nome, descrição) e salve.",
    ],
    howToVerify: "A nova categoria aparecerá na lista e ficará disponível ao cadastrar serviços.",
    commonIssues: [
      {
        problem: "A aba 'Categorias' não permite criar.",
        solution: "A gestão de categorias exige permissão `services:manage_categories` (Gerente, Administrador ou Proprietário).",
      },
    ],
    importantTip: "Use nomes de categorias fáceis de entender, como 'Acessos e Senhas', 'Sistemas' e 'Equipamentos'.",
    keywords: ["cadastrar categoria servico", "aba categorias"],
    relatedSlugs: ["como-cadastrar-um-servico", "o-que-e-o-catalogo-de-servicos"],
    sortOrder: 9,
  }),
  makeHelpArticle({
    slug: "como-cadastrar-um-servico",
    categorySlug: "catalogo-servicos",
    title: "Como cadastrar um serviço?",
    quickAnswer:
      "Em 'Serviços', clique para criar novo serviço, informe nome, categoria, descrição, responsável, política de SLA (se houver) e salve.",
    purpose: "Incluir um novo serviço de TI no portfólio da organização.",
    whenToUse: "Sempre que a empresa passar a oferecer ou documentar um novo serviço.",
    prerequisites: "Permissão `services:write`.",
    steps: [
      "Acesse 'Serviços' no menu lateral.",
      "Clique no botão de novo serviço.",
      "Preencha nome, categoria, resumo/descrição, responsável e equipe.",
      "Salve o registro (e adicione ofertas ou vínculos nos detalhes do serviço).",
    ],
    howToVerify: "O serviço aparecerá na aba 'Administração' pronto para revisão e publicação.",
    commonIssues: [
      {
        problem: "Não consigo criar o serviço.",
        solution: "Confira se seu perfil possui permissão `services:write`.",
      },
    ],
    importantTip: "Depois de criar o serviço, você pode adicionar Ofertas específicas dentro da página de detalhes dele.",
    keywords: ["cadastrar servico", "novo servico", "criar servico"],
    relatedSlugs: ["como-editar-a-descricao-de-um-servico", "como-publicar-um-servico"],
    sortOrder: 10,
  }),
  makeHelpArticle({
    slug: "como-editar-a-descricao-de-um-servico",
    categorySlug: "catalogo-servicos",
    title: "Como editar a descrição de um serviço?",
    quickAnswer:
      "Abra o serviço na tela 'Serviços', acesse a opção de edição, atualize o texto da descrição ou demais dados e salve.",
    purpose: "Manter as informações do serviço claras e atualizadas.",
    whenToUse: "Quando o escopo de um serviço mudar ou precisar de explicação melhor.",
    prerequisites: "Permissão `services:write`.",
    steps: [
      "Acesse 'Serviços' e abra o serviço desejado.",
      "Clique para editar os dados do serviço.",
      "Atualize a descrição e salve.",
    ],
    howToVerify: "O novo texto passa a aparecer imediatamente na ficha do serviço.",
    commonIssues: [
      {
        problem: "Editei, mas o botão de salvar não funcionou.",
        solution: "Verifique se os campos obrigatórios (como nome e categoria) estão preenchidos.",
      },
    ],
    importantTip: "Explique claramente o que o serviço faz e o que não faz.",
    keywords: ["editar servico", "alterar descricao servico"],
    relatedSlugs: ["como-cadastrar-um-servico", "como-associar-um-servico-a-um-responsavel"],
    sortOrder: 11,
  }),
  makeHelpArticle({
    slug: "como-associar-um-servico-a-um-responsavel",
    categorySlug: "catalogo-servicos",
    title: "Como associar um serviço a um responsável?",
    quickAnswer:
      "Ao cadastrar ou editar o serviço em 'Serviços', selecione o usuário responsável (owner) e/ou a equipe responsável e salve.",
    purpose: "Deixar claro quem responde pela qualidade e atendimento daquele serviço.",
    whenToUse: "No cadastro inicial ou quando mudar o responsável por um sistema.",
    prerequisites: "Permissão `services:write`.",
    steps: [
      "Abra o formulário de criação ou edição do serviço.",
      "Selecione o responsável no campo indicado e informe a equipe de suporte.",
      "Salve as alterações.",
    ],
    howToVerify: "O nome do responsável aparecerá na página de detalhes do serviço.",
    commonIssues: [
      {
        problem: "A pessoa saiu da empresa.",
        solution: "Edite o serviço imediatamente para transferir a responsabilidade para outro membro ativo.",
      },
    ],
    importantTip: "Todo serviço publicado deve ter um responsável definido.",
    keywords: ["responsavel servico", "dono servico"],
    relatedSlugs: ["como-cadastrar-um-servico", "como-relacionar-um-servico-a-itens-da-cmdb"],
    sortOrder: 12,
  }),
  makeHelpArticle({
    slug: "como-relacionar-um-servico-a-itens-da-cmdb",
    categorySlug: "catalogo-servicos",
    title: "Como relacionar um serviço a itens da CMDB?",
    quickAnswer:
      "Abra a página de detalhes do serviço em 'Serviços' e utilize a seção de vínculos para associar os itens da CMDB (servidores, aplicativos, bancos de dados) que sustentam esse serviço.",
    purpose: "Conectar o serviço visível aos usuários com a infraestrutura técnica por trás dele.",
    whenToUse: "Para saber quais equipamentos precisam funcionar para aquele serviço ficar no ar.",
    prerequisites: "Itens já cadastrados na CMDB e permissão `services:write`.",
    steps: [
      "Acesse 'Serviços' e clique no serviço desejado.",
      "Localize a seção de vínculo com a CMDB.",
      "Selecione os CIs relacionados e confirme.",
    ],
    howToVerify: "Os itens da CMDB ligados aparecerão na ficha do serviço.",
    commonIssues: [
      {
        problem: "Não encontro o servidor na lista.",
        solution: "Confirme se o servidor já está cadastrado na CMDB desta mesma organização.",
      },
    ],
    importantTip: "Esse vínculo ajuda a identificar rapidamente qual serviço cai se um servidor precisar de manutenção.",
    keywords: ["relacionar servico cmdb", "vincular ci servico"],
    relatedSlugs: ["como-relacionar-artigos-da-base-de-conhecimento-servico", "como-cadastrar-um-servico-de-ti-cmdb"],
    sortOrder: 13,
  }),
  makeHelpArticle({
    slug: "como-relacionar-artigos-da-base-de-conhecimento-servico",
    categorySlug: "catalogo-servicos",
    title: "Como relacionar artigos da Base de Conhecimento?",
    quickAnswer:
      "Nos detalhes do serviço em 'Serviços', utilize a área de vínculo com a Base de Conhecimento para associar manuais ou guias úteis referentes àquele serviço.",
    purpose: "Facilitar que quem consulta um serviço já encontre os manuais relacionados na mesma tela.",
    whenToUse: "Quando existir um artigo na Base de Conhecimento explicando dúvidas daquele serviço.",
    prerequisites: "Artigo existente na Base de Conhecimento e permissão `services:write`.",
    steps: [
      "Abra o serviço em 'Serviços'.",
      "Na seção de Base de Conhecimento relacionada, selecione o artigo desejado.",
      "Confirme o vínculo.",
    ],
    howToVerify: "O artigo aparecerá listado com link direto dentro da página do serviço.",
    commonIssues: [
      {
        problem: "O artigo não aparece para todos.",
        solution: "Verifique na Base de Conhecimento se o artigo está Publicado e com nível de acesso público na organização.",
      },
    ],
    importantTip: "Relacionar manuais aos serviços reduz a abertura de chamados com dúvidas simples.",
    keywords: ["relacionar artigos servico", "kb servico"],
    relatedSlugs: ["como-relacionar-um-servico-a-itens-da-cmdb", "como-visualizar-a-descricao-de-um-servico"],
    sortOrder: 14,
  }),
  makeHelpArticle({
    slug: "como-publicar-um-servico",
    categorySlug: "catalogo-servicos",
    title: "Como publicar um serviço?",
    quickAnswer:
      "Abra o serviço na aba 'Administração' (ou nos detalhes) em 'Serviços', avance pelas etapas de revisão/aprovação e clique para publicar quando estiver pronto.",
    purpose: "Disponibilizar o serviço na aba 'Catálogo' para toda a organização.",
    whenToUse: "Quando descrição, responsável e ofertas já estiverem revisados.",
    prerequisites: "Permissão `services:publish`.",
    steps: [
      "Acesse 'Serviços' e abra o serviço em rascunho/revisão.",
      "Use os controles de transição de status até chegar em 'Publicado'.",
    ],
    howToVerify: "O serviço passa a aparecer na aba principal 'Catálogo'.",
    commonIssues: [
      {
        problem: "Não tenho botão para publicar.",
        solution: "Publicação de serviços exige permissão `services:publish` (Gerente, Administrador ou Proprietário).",
      },
    ],
    importantTip: "Antes de publicar, confira se o texto está claro para qualquer pessoa da empresa.",
    keywords: ["publicar servico", "liberar catalogo"],
    relatedSlugs: ["o-que-significa-servico-publicado", "o-que-significa-servico-em-rascunho"],
    sortOrder: 15,
  }),
  makeHelpArticle({
    slug: "diferenca-entre-catalogo-de-servicos-e-abertura-de-solicitacoes",
    categorySlug: "catalogo-servicos",
    title: "Qual a diferença entre catálogo de serviços e abertura de solicitações?",
    quickAnswer:
      "O Catálogo de Serviços mostra quais serviços existem e suas condições (somente consulta e gestão do portfólio). Na versão atual do Pandora Enterprise, não existe carrinho de solicitações, aprovação de pedidos ou provisionamento automático pelo catálogo; para registrar uma falha ou necessidade, utilize o módulo 'Incidentes'.",
    purpose:
      "Evitar confusão caso o usuário procure um botão de 'fazer pedido' ou 'carrinho' dentro do Catálogo de Serviços.",
    whenToUse: "Quando quiser entender o limite atual entre consultar um serviço e abrir um chamado.",
    prerequisites: "Nenhum.",
    steps: [
      "Use 'Serviços' para consultar o portfólio, ofertas, responsáveis, SLAs e artigos ligados.",
      "Quando precisar reportar uma queda ou problema em algum serviço, acesse 'Incidentes' no menu lateral e registre um chamado vinculando o serviço afetado.",
    ],
    howToVerify: "Na tela 'Serviços', você verá apenas ferramentas de consulta, administração e categorias.",
    commonIssues: [
      {
        problem: "Procurei um carrinho de compras para pedir um notebook novo.",
        solution:
          "Esse fluxo de carrinho/solicitação com aprovação e provisionamento automático não está implementado na versão atual.",
      },
    ],
    importantTip: "Sempre que houver dúvida se um recurso existe, consulte esta Central de Ajuda para confirmar o funcionamento real.",
    keywords: ["diferenca catalogo solicitacoes", "carrinho", "pedido servico", "provisionamento"],
    relatedSlugs: ["o-que-e-o-catalogo-de-servicos", "como-registrar-um-incidente"],
    sortOrder: 16,
  }),

  // =========================================================================
  // 5.14 REPORTS & ANALYTICS — RELATÓRIOS E ANÁLISES (20 artigos)
  // =========================================================================
  makeHelpArticle({
    slug: "para-que-servem-os-relatorios",
    categorySlug: "relatorios",
    title: "Para que servem os relatórios?",
    quickAnswer:
      "Os relatórios reúnem os números e listas dos módulos (Incidentes, Ativos, CMDB, Softwares, Discovery, Problemas, Mudanças e Base de Conhecimento) para facilitar análises, reuniões e exportação em CSV.",
    purpose: "Transformar registros do dia a dia em visão gerencial clara.",
    whenToUse: "Para acompanhar resultados semanais, mensais, auditorias ou prestar contas.",
    prerequisites: "Permissão `reports:read`.",
    steps: [
      "No menu lateral esquerdo, clique em 'Relatórios'.",
      "Navegue pelas 5 abas: Visão Executiva, Por Módulo, Construtor Personalizado, Agendamentos e Histórico.",
    ],
    howToVerify: "A tela 'Relatórios e Auditoria' abrirá com gráficos e tabelas da organização ativa.",
    commonIssues: [
      {
        problem: "Os números estão todos zerados.",
        solution: "Confira o filtro de período selecionado no topo e confirme se há registros cadastrados nos módulos.",
      },
    ],
    importantTip: "Você também pode pedir resumos e relatórios rápidos diretamente ao Assistente de IA.",
    keywords: ["para que servem relatorios", "relatorios", "analytics"],
    relatedSlugs: ["como-acessar-os-relatorios", "como-criar-um-relatorio-personalizado"],
    sortOrder: 1,
  }),
  makeHelpArticle({
    slug: "como-acessar-os-relatorios",
    categorySlug: "relatorios",
    title: "Como acessar os relatórios?",
    quickAnswer:
      "Clique em 'Relatórios' no menu lateral esquerdo. A tela abre diretamente na 'Visão Executiva' com acesso às demais abas.",
    purpose: "Entrar rapidamente na área de análises da organização.",
    whenToUse: "Sempre que precisar consultar indicadores ou exportar dados.",
    prerequisites: "Permissão `reports:read`.",
    steps: [
      "Confirme a organização ativa na barra superior.",
      "No menu lateral, clique em 'Relatórios'.",
      "Escolha a aba desejada conforme sua necessidade.",
    ],
    howToVerify: "Os painéis da Visão Executiva serão carregados na tela.",
    commonIssues: [
      {
        problem: "Não tenho acesso a Relatórios.",
        solution: "Solicite ao administrador a verificação do seu perfil na organização.",
      },
    ],
    importantTip: "A Visão Executiva é o melhor ponto de partida para ter uma foto geral de todos os módulos.",
    keywords: ["acessar relatorios", "abrir relatorios"],
    relatedSlugs: ["para-que-servem-os-relatorios", "como-consultar-um-relatorio"],
    sortOrder: 2,
  }),
  makeHelpArticle({
    slug: "como-consultar-um-relatorio",
    categorySlug: "relatorios",
    title: "Como consultar um relatório?",
    quickAnswer:
      "Em 'Relatórios', use a aba 'Visão Executiva' para o resumo geral ou a aba 'Por Módulo' para escolher exatamente qual área (CMDB, Ativos, SAM, Incidentes, etc.) deseja analisar.",
    purpose: "Visualizar dados consolidados de forma simples.",
    whenToUse: "Para conferir totais, gráficos ou listas filtradas.",
    prerequisites: "Permissão `reports:read`.",
    steps: [
      "Acesse 'Relatórios'.",
      "Clique na aba 'Por Módulo' (ou 'Visão Executiva').",
      "Escolha o módulo desejado e ajuste o período.",
    ],
    howToVerify: "Os gráficos e tabelas do módulo selecionado aparecem na tela.",
    commonIssues: [
      {
        problem: "Quero ver um relatório salvo anteriormente.",
        solution: "Acesse a aba 'Construtor Personalizado' para carregar relatórios salvos ou a aba 'Histórico'.",
      },
    ],
    importantTip: "Sempre confira o período selecionado antes de ler os números.",
    keywords: ["consultar relatorio", "por modulo", "visao executiva"],
    relatedSlugs: ["como-filtrar-informacoes-relatorios", "como-selecionar-um-periodo"],
    sortOrder: 3,
  }),
  makeHelpArticle({
    slug: "como-filtrar-informacoes-relatorios",
    categorySlug: "relatorios",
    title: "Como filtrar informações?",
    quickAnswer:
      "Use os controles de filtro de período e módulo no topo da tela de 'Relatórios', ou defina filtros específicos de campos dentro do 'Construtor Personalizado'.",
    purpose: "Focar apenas nos dados que interessam para a sua análise.",
    whenToUse: "Quando houver muitos registros e você quiser recortar por data, status ou categoria.",
    prerequisites: "Permissão `reports:read`.",
    steps: [
      "Na tela 'Relatórios', selecione o período desejado (Hoje, 7 dias, 30 dias, Este mês, etc.).",
      "Na aba 'Por Módulo', escolha o módulo específico.",
      "No 'Construtor Personalizado', adicione filtros e agrupamentos por campo.",
    ],
    howToVerify: "Os gráficos e linhas da tabela mudam imediatamente conforme o filtro.",
    commonIssues: [
      {
        problem: "Não apareceu nenhum dado após filtrar.",
        solution: "Tente ampliar o período (por exemplo, para 'Todo o período') para confirmar se existem registros naquele intervalo.",
      },
    ],
    importantTip: "Anote quais filtros usou sempre que for apresentar um número em reunião.",
    keywords: ["filtrar relatorios", "filtros"],
    relatedSlugs: ["como-selecionar-um-periodo", "como-criar-um-relatorio-personalizado"],
    sortOrder: 4,
  }),
  makeHelpArticle({
    slug: "como-selecionar-um-periodo",
    categorySlug: "relatorios",
    title: "Como selecionar um período?",
    quickAnswer:
      "Use o seletor de período na tela 'Relatórios' para escolher entre Todo o período, Hoje, 7 dias, 30 dias, 90 dias, Este mês, Mês passado, Este ano ou Personalizado (com data inicial e final).",
    purpose: "Comparar resultados de semanas, meses ou intervalos específicos.",
    whenToUse: "Ao fechar relatórios mensais ou analisar picos em datas específicas.",
    prerequisites: "Acesso à tela 'Relatórios'.",
    steps: [
      "Acesse 'Relatórios'.",
      "Clique no seletor de período.",
      "Escolha uma opção pronta (ex: 'Últimos 30 dias' ou 'Mês passado') ou escolha 'Personalizado' e informe a data inicial e a data final.",
    ],
    howToVerify: "Os indicadores e tabelas recalculam automaticamente para o intervalo escolhido.",
    commonIssues: [
      {
        problem: "Escolhi 'Hoje' e ficou tudo zerado.",
        solution: "Isso é normal se nenhum registro foi criado ou atualizado na data de hoje; mude para '30 dias' ou 'Todo o período'.",
      },
    ],
    importantTip: "Para comparar dois meses, exporte o CSV de cada mês usando o período Personalizado.",
    keywords: ["selecionar periodo", "data inicial", "data final", "30 dias"],
    relatedSlugs: ["como-filtrar-informacoes-relatorios", "como-interpretar-tendencias"],
    sortOrder: 5,
  }),
  makeHelpArticle({
    slug: "como-interpretar-graficos-relatorios",
    categorySlug: "relatorios",
    title: "Como interpretar gráficos?",
    quickAnswer:
      "Nos relatórios, gráficos de barras comparam quantidades entre categorias, gráficos de linha mostram a evolução ao longo do tempo e gráficos de pizza mostram a proporção de cada parte no total.",
    purpose: "Ajudar qualquer pessoa a entender os gráficos gerados no módulo de Relatórios.",
    whenToUse: "Ao visualizar a Visão Executiva, Por Módulo ou o Construtor Personalizado.",
    prerequisites: "Nenhum.",
    steps: [
      "Leia o título e a legenda do gráfico.",
      "No gráfico de barras ou pizza, identifique qual fatia ou barra é maior (onde está o maior volume).",
      "No gráfico de linha, observe se a linha sobe ou desce ao longo das datas.",
    ],
    howToVerify: "Você pode alternar a visualização no Construtor Personalizado entre Tabela, KPI, Barra, Linha ou Pizza.",
    commonIssues: [
      {
        problem: "O gráfico ficou muito cheio de categorias.",
        solution: "Ajuste o campo de agrupamento (groupBy) para um critério com menos variações, como Status ou Prioridade.",
      },
    ],
    importantTip: "Sempre olhe a tabela de números junto com o gráfico para confirmar os valores exatos.",
    keywords: ["interpretar graficos relatorios", "barra", "linha", "pizza"],
    relatedSlugs: ["como-interpretar-graficos", "como-interpretar-tendencias"],
    sortOrder: 6,
  }),
  makeHelpArticle({
    slug: "como-consultar-dados-de-incidentes-relatorios",
    categorySlug: "relatorios",
    title: "Como consultar dados de incidentes?",
    quickAnswer:
      "Acesse 'Relatórios' -> aba 'Por Módulo' e selecione 'Incidentes' (ou use o Construtor Personalizado escolhendo a fonte Incidentes) para ver volumes, prioridades, status e SLA.",
    purpose: "Analisar o volume de chamados e o cumprimento de prazos da equipe.",
    whenToUse: "Para balanços semanais ou mensais do suporte.",
    prerequisites: "Permissão `reports:read`.",
    steps: [
      "Clique em 'Relatórios' no menu lateral.",
      "Vá à aba 'Por Módulo' e selecione 'Incidentes'.",
      "Escolha o período desejado e visualize ou exporte em CSV.",
    ],
    howToVerify: "Os dados exibidos refletem os incidentes da organização ativa no período.",
    commonIssues: [
      {
        problem: "Preciso listar campos específicos de cada chamado.",
        solution: "Use a aba 'Construtor Personalizado' selecionando Incidentes e marcando os campos desejados.",
      },
    ],
    importantTip: "Compare a quantidade de incidentes abertos com a de resolvidos no período para medir se a fila está crescendo ou diminuindo.",
    keywords: ["dados incidentes relatorio", "relatorio chamados"],
    relatedSlugs: ["como-consultar-indicadores-de-atendimento", "como-consultar-dados-de-ativos"],
    sortOrder: 7,
  }),
  makeHelpArticle({
    slug: "como-consultar-dados-de-ativos",
    categorySlug: "relatorios",
    title: "Como consultar dados de ativos?",
    quickAnswer:
      "Em 'Relatórios' -> aba 'Por Módulo', selecione 'Ativos' (ou use o Construtor Personalizado) para visualizar quantidades por situação, valores e garantias, podendo exportar em CSV.",
    purpose: "Acompanhar o patrimônio de equipamentos em visão consolidada.",
    whenToUse: "Em inventários patrimoniais, conferências financeiras ou renovação de garantias.",
    prerequisites: "Permissão `reports:read`.",
    steps: [
      "Acesse 'Relatórios' no menu lateral.",
      "Abra a aba 'Por Módulo' e escolha 'Ativos'.",
      "Ajuste os filtros e consulte os resultados.",
    ],
    howToVerify: "O relatório mostra o resumo e os detalhes dos ativos da organização.",
    commonIssues: [
      {
        problem: "Alguns ativos aparecem sem valor.",
        solution: "Isso ocorre quando o valor de aquisição não foi preenchido na aba '2. Aquisição' do ativo.",
      },
    ],
    importantTip: "Você também pode exportar diretamente da tela 'Ativos' pelo botão 'Exportar CSV'.",
    keywords: ["dados ativos relatorio", "relatorio patrimonio"],
    relatedSlugs: ["como-exportar-informacoes-ativos", "como-acompanhar-a-situacao-dos-ativos"],
    sortOrder: 8,
  }),
  makeHelpArticle({
    slug: "como-consultar-dados-de-software-relatorios",
    categorySlug: "relatorios",
    title: "Como consultar dados de software?",
    quickAnswer:
      "Acesse 'Relatórios' -> aba 'Por Módulo' e selecione 'Softwares (SAM)' para ver o resumo de produtos, licenças e instalações, ou use a exportação CSV dentro do módulo 'Softwares (SAM)'.",
    purpose: "Acompanhar licenciamento e programas instalados de forma consolidada.",
    whenToUse: "Antes de auditorias de software ou compras de licenças.",
    prerequisites: "Permissão `reports:read`.",
    steps: [
      "Clique em 'Relatórios' no menu lateral.",
      "Selecione a aba 'Por Módulo' e escolha 'Softwares (SAM)'.",
      "Analise os números ou exporte em CSV.",
    ],
    howToVerify: "Os gráficos e totais de software da organização serão exibidos.",
    commonIssues: [
      {
        problem: "Preciso do detalhamento de conformidade linha a linha.",
        solution: "Use a aba 'Reconciliação' e o botão de exportação CSV dentro de 'Softwares (SAM)'.",
      },
    ],
    importantTip: "Cruzar os relatórios de software com os de ativos ajuda a planejar o orçamento anual de TI.",
    keywords: ["dados software relatorio", "relatorio sam", "licencas"],
    relatedSlugs: ["o-que-significa-conformidade-de-licenciamento", "como-exportar-informacoes-relatorios"],
    sortOrder: 9,
  }),
  makeHelpArticle({
    slug: "como-acompanhar-indicadores-de-mudancas-relatorios",
    categorySlug: "relatorios",
    title: "Como acompanhar indicadores de mudanças?",
    quickAnswer:
      "Em 'Relatórios' -> aba 'Por Módulo', selecione 'Mudanças' para acompanhar quantas mudanças foram realizadas, seus tipos (Padrão, Normal, Emergencial) e taxas de sucesso.",
    purpose: "Avaliar a estabilidade das alterações feitas na empresa.",
    whenToUse: "Em revisões mensais de governança e gestão de mudanças.",
    prerequisites: "Permissão `reports:read`.",
    steps: [
      "Acesse 'Relatórios' -> aba 'Por Módulo'.",
      "Escolha o módulo 'Mudanças'.",
      "Selecione o período e analise os indicadores.",
    ],
    howToVerify: "Os totais por tipo e status de mudança aparecerão na tela.",
    commonIssues: [
      {
        problem: "Muitas mudanças emergenciais aparecem no relatório.",
        solution: "Isso é um sinal de alerta para melhorar o planejamento antecipado das atualizações.",
      },
    ],
    importantTip: "Acompanhar o número de reversões (rollbacks) mostra se os testes antes da mudança estão sendo eficazes.",
    keywords: ["indicadores mudancas", "relatorio mudancas"],
    relatedSlugs: ["como-consultar-o-historico-de-mudancas", "o-que-e-revisao-pos-implementacao"],
    sortOrder: 10,
  }),
  makeHelpArticle({
    slug: "como-criar-um-relatorio-personalizado",
    categorySlug: "relatorios",
    title: "Como criar um relatório personalizado?",
    quickAnswer:
      "Acesse 'Relatórios', clique na aba 'Construtor Personalizado', escolha o módulo de origem, marque os campos que deseja ver, defina o agrupamento e o tipo de visualização (Tabela, KPI, Barra, Linha ou Pizza) e execute.",
    purpose: "Montar relatórios sob medida com exatamente as colunas que você precisa.",
    whenToUse: "Quando os relatórios prontos não tiverem o recorte exato que você procura.",
    prerequisites: "Permissão `reports:build`.",
    steps: [
      "Clique em 'Relatórios' no menu lateral.",
      "Abra a aba 'Construtor Personalizado'.",
      "Dê um nome ao relatório e escolha o módulo de origem (ex: Incidentes, Ativos, CMDB).",
      "Selecione os campos desejados, escolha como agrupar (se quiser) e o formato visual.",
      "Clique para gerar a visualização.",
    ],
    howToVerify: "O relatório personalizado será renderizado na tela imediatamente.",
    commonIssues: [
      {
        problem: "Não consigo acessar o Construtor Personalizado.",
        solution: "A criação de relatórios personalizados exige a permissão `reports:build`.",
      },
    ],
    importantTip: "Escolha apenas os campos essenciais para o relatório ficar limpo e fácil de ler.",
    keywords: ["relatorio personalizado", "construtor personalizado", "builder"],
    relatedSlugs: ["como-salvar-um-relatorio", "como-exportar-informacoes-relatorios"],
    sortOrder: 11,
  }),
  makeHelpArticle({
    slug: "como-salvar-um-relatorio",
    categorySlug: "relatorios",
    title: "Como salvar um relatório?",
    quickAnswer:
      "No 'Construtor Personalizado' da tela 'Relatórios', dê um nome e descrição ao seu relatório e clique no botão de salvar configuração para reutilizá-lo sempre que precisar.",
    purpose: "Evitar montar os mesmos campos e filtros toda semana.",
    whenToUse: "Depois de montar um relatório personalizado que você vai consultar com frequência.",
    prerequisites: "Permissão `reports:build`.",
    steps: [
      "Configure seu relatório na aba 'Construtor Personalizado'.",
      "Preencha o nome do relatório.",
      "Clique para salvar a configuração.",
    ],
    howToVerify: "O relatório salvo aparecerá na lista de relatórios salvos dentro da organização.",
    commonIssues: [
      {
        problem: "Outro colega da mesma organização pode usar o relatório salvo?",
        solution: "Sim, relatórios salvos ficam disponíveis na organização respeitando as permissões de leitura.",
      },
    ],
    importantTip: "Use nomes descritivos como 'Incidentes P1 e P2 do Mês' para achar rápido depois.",
    keywords: ["salvar relatorio", "configuracao salva"],
    relatedSlugs: ["como-criar-um-relatorio-personalizado", "como-exportar-informacoes-relatorios"],
    sortOrder: 12,
  }),
  makeHelpArticle({
    slug: "como-exportar-informacoes-relatorios",
    categorySlug: "relatorios",
    title: "Como exportar informações?",
    quickAnswer:
      "Na tela 'Relatórios', clique no botão de exportação CSV para baixar os dados em formato de planilha (.csv).",
    purpose: "Levar os dados para Excel, Google Planilhas ou apresentações.",
    whenToUse: "Sempre que precisar enviar dados por e-mail ou fazer contas adicionais fora da plataforma.",
    prerequisites: "Permissão `reports:export`.",
    steps: [
      "Acesse 'Relatórios' e gere ou abra o relatório desejado.",
      "Clique no botão de exportar em CSV.",
      "Salve o arquivo no seu computador.",
    ],
    howToVerify: "O arquivo `.csv` será baixado pelo navegador e ficará registrado na aba 'Histórico'.",
    commonIssues: [
      {
        problem: "O botão de exportar não aparece.",
        solution: "Verifique se o seu papel possui a permissão `reports:export`.",
      },
    ],
    importantTip: "Confira o período aplicado antes de exportar para garantir que baixou o intervalo certo.",
    keywords: ["exportar relatorio", "baixar csv", "exportacao"],
    relatedSlugs: ["quais-formatos-de-exportacao-estao-disponiveis", "como-criar-um-relatorio-personalizado"],
    sortOrder: 13,
  }),
  makeHelpArticle({
    slug: "quais-formatos-de-exportacao-estao-disponiveis",
    categorySlug: "relatorios",
    title: "Quais formatos de exportação estão disponíveis?",
    quickAnswer:
      "Na versão atual do Pandora Enterprise, a exportação de relatórios está disponível no formato CSV (planilha compatível com Excel e Google Planilhas). Exportação direta para PDF ou JSON não está disponível nesta versão.",
    purpose: "Informar com transparência os formatos realmente suportados hoje.",
    whenToUse: "Quando precisar escolher em qual formato baixar um relatório.",
    prerequisites: "Nenhum.",
    steps: [
      "Utilize a exportação em CSV disponível em 'Relatórios' e nos módulos Ativos, SAM e Base de Conhecimento.",
      "Se precisar de um PDF para impressão, você pode abrir o CSV no Excel/Planilhas ou usar a função de impressão do navegador no Assistente de IA.",
    ],
    howToVerify: "Ao exportar em 'Relatórios', o sistema gera um arquivo `.csv`.",
    commonIssues: [
      {
        problem: "Procurei botão de exportar PDF ou JSON.",
        solution: "Esses formatos não estão implementados na versão atual do módulo de Relatórios.",
      },
    ],
    importantTip: "Arquivos CSV abrem em praticamente qualquer programa de planilhas gratuitamente.",
    keywords: ["formatos exportacao", "csv", "pdf", "json"],
    relatedSlugs: ["como-exportar-informacoes-relatorios", "como-exportar-informacoes-ativos"],
    sortOrder: 14,
  }),
  makeHelpArticle({
    slug: "como-consultar-relatorios-de-uma-organizacao",
    categorySlug: "relatorios",
    title: "Como consultar relatórios de uma organização?",
    quickAnswer:
      "Selecione a organização desejada no seletor da barra superior e abra 'Relatórios'. Todos os gráficos e exportações mostrarão exclusivamente os dados dessa organização.",
    purpose: "Garantir que análises de empresas diferentes nunca se misturem.",
    whenToUse: "Quando você atende mais de uma organização na plataforma.",
    prerequisites: "Acesso à organização desejada e permissão `reports:read`.",
    steps: [
      "Clique no seletor de organização na barra superior e escolha a empresa.",
      "Acesse 'Relatórios' no menu lateral.",
      "Consulte as abas ou exporte o CSV dessa organização.",
    ],
    howToVerify: "O nome da organização ativa permanece visível no topo durante toda a consulta.",
    commonIssues: [
      {
        problem: "Quero um relatório somando duas empresas diferentes juntas.",
        solution: "Por isolamento Multi-Tenant, os relatórios operacionais são gerados separadamente por organização.",
      },
    ],
    importantTip: "Sempre confira a organização no topo antes de enviar um relatório exportado para alguém.",
    keywords: ["relatorios de uma organizacao", "multi-tenant relatorios"],
    relatedSlugs: ["como-saber-qual-organizacao-estou-acessando", "como-funciona-a-separacao-de-dados-entre-organizacoes"],
    sortOrder: 15,
  }),
  makeHelpArticle({
    slug: "como-interpretar-tendencias",
    categorySlug: "relatorios",
    title: "Como interpretar tendências?",
    quickAnswer:
      "Tendência mostra se um indicador está subindo, caindo ou estável ao longo do tempo — por exemplo, se o número de incidentes abertos está aumentando semana após semana.",
    purpose: "Ajudar a agir antes que um problema cresça demais.",
    whenToUse: "Ao olhar gráficos de linha ou comparar períodos diferentes.",
    prerequisites: "Dados registrados ao longo de várias semanas ou meses.",
    steps: [
      "Selecione um período maior (como '90 dias' ou 'Este ano') em 'Relatórios'.",
      "Observe se a linha ou os totais mensais estão subindo ou descendo.",
      "Se os incidentes estão subindo sempre, investigue a causa em 'Problemas'.",
    ],
    howToVerify: "Você conseguirá identificar períodos de pico e de estabilidade.",
    commonIssues: [
      {
        problem: "Os números subiram só porque começamos a usar o sistema este mês.",
        solution: "No primeiro mês de uso é normal o volume subir conforme a equipe passa a registrar tudo no sistema.",
      },
    ],
    importantTip: "Compare períodos equivalentes (ex: este mês contra o mês passado) para conclusões justas.",
    keywords: ["tendencias", "evolucao", "comparacao periodos"],
    relatedSlugs: ["como-interpretar-graficos-relatorios", "como-selecionar-um-periodo"],
    sortOrder: 16,
  }),
  makeHelpArticle({
    slug: "o-que-e-um-indicador",
    categorySlug: "relatorios",
    title: "O que é um indicador?",
    quickAnswer:
      "Um indicador é um número resumido que ajuda a medir como algo está indo — por exemplo: total de incidentes abertos, percentual de ativos em uso ou taxa de SLA cumprido.",
    purpose: "Explicar o termo de forma simples para quem não trabalha com estatística.",
    whenToUse: "Ao ler os cartões do Dashboard, dos módulos ou de Relatórios.",
    prerequisites: "Nenhum.",
    steps: [
      "Todo indicador mede algo concreto (quantidade ou percentual).",
      "Ele serve como sinalizador para saber onde melhorar ou o que está funcionando bem.",
    ],
    howToVerify: "Os indicadores aparecem sempre nos cartões do topo de cada tela.",
    commonIssues: [
      {
        problem: "Fico na dúvida do que um indicador inclui.",
        solution: "Leia a legenda logo abaixo do número ou confira na lista do módulo correspondente.",
      },
    ],
    importantTip: "Um indicador sozinho conta apenas uma parte da história; sempre olhe o contexto.",
    keywords: ["o que e indicador", "kpi", "metrica"],
    relatedSlugs: ["para-que-servem-os-indicadores", "por-que-os-numeros-podem-mudar-entre-relatorios"],
    sortOrder: 17,
  }),
  makeHelpArticle({
    slug: "por-que-os-numeros-podem-mudar-entre-relatorios",
    categorySlug: "relatorios",
    title: "Por que os números podem ser diferentes entre relatórios?",
    quickAnswer:
      "Normalmente acontece porque um relatório está filtrando um período diferente (ex: últimos 30 dias vs todo o período), conta apenas itens ativos/publicados ou foi gerado em horários diferentes.",
    purpose: "Evitar desconfiança quando dois números parecerem diferentes à primeira vista.",
    whenToUse: "Quando comparar a Visão Executiva com uma exportação ou outro módulo.",
    prerequisites: "Nenhum.",
    steps: [
      "Confira se o período selecionado é exatamente o mesmo nos dois lugares.",
      "Verifique se há filtros de status (ex: ativos vs arquivados/fechados).",
      "Confirme se você está na mesma organização.",
    ],
    howToVerify: "Aplicando exatamente os mesmos filtros e período, os totais coincidem.",
    commonIssues: [
      {
        problem: "O Dashboard mostra usuários e Relatórios mostra incidentes.",
        solution: "Cada tela mede um objeto diferente; compare sempre relatórios do mesmo módulo.",
      },
    ],
    importantTip: "Padronize o mesmo período (ex: 'Este mês') ao montar apresentações recorrentes.",
    keywords: ["numeros diferentes", "divergencia relatorios", "comparar"],
    relatedSlugs: ["como-evitar-interpretar-dados-incorretamente", "como-selecionar-um-periodo"],
    sortOrder: 18,
  }),
  makeHelpArticle({
    slug: "como-evitar-interpretar-dados-incorretamente",
    categorySlug: "relatorios",
    title: "Como evitar interpretar dados incorretamente?",
    quickAnswer:
      "Confira sempre o período do filtro, leia o título do gráfico, verifique se há itens com cadastro incompleto e olhe a lista detalhada antes de tirar conclusões.",
    purpose: "Garantir decisões baseadas em fatos reais.",
    whenToUse: "Antes de apresentar números para a diretoria ou tomar decisões importantes.",
    prerequisites: "Nenhum.",
    steps: [
      "Cheque o filtro de datas e a organização selecionada.",
      "Verifique se não há muitos cadastros sem categoria ou sem responsável distorcendo o gráfico.",
      "Quando um número parecer muito alto ou muito baixo, abra o módulo de origem para conferir os registros.",
    ],
    howToVerify: "Os registros detalhados confirmam o resumo do gráfico.",
    commonIssues: [
      {
        problem: "Apareceu um pico enorme de ativos cadastrados em um único dia.",
        solution: "Provavelmente foi o dia em que fizeram uma importação via CSV do patrimônio antigo, não uma compra nova.",
      },
    ],
    importantTip: "Números sempre precisam de contexto operacional para fazer sentido.",
    keywords: ["interpretar dados", "erros analise", "boas praticas relatorios"],
    relatedSlugs: ["como-identificar-informacoes-incompletas-relatorios", "por-que-os-numeros-podem-mudar-entre-relatorios"],
    sortOrder: 19,
  }),
  makeHelpArticle({
    slug: "como-identificar-informacoes-incompletas-relatorios",
    categorySlug: "relatorios",
    title: "Como identificar informações incompletas?",
    quickAnswer:
      "Use o 'Construtor Personalizado' em 'Relatórios' ou exporte o CSV do módulo desejado e ordene as colunas na planilha para encontrar células vazias (como falta de responsável, categoria ou garantia).",
    purpose: "Descobrir falhas de preenchimento nos cadastros da empresa.",
    whenToUse: "Em mutirões de limpeza e melhoria de dados.",
    prerequisites: "Permissão `reports:read` ou `reports:export`.",
    steps: [
      "Acesse 'Relatórios' -> 'Construtor Personalizado' (ou 'Por Módulo').",
      "Exporte os dados em CSV.",
      "Abra a planilha e filtre pelas colunas em branco para saber quais itens precisam de atualização.",
    ],
    howToVerify: "Você terá a lista exata de registros que precisam ser completados.",
    commonIssues: [
      {
        problem: "Muitos incidentes estão sem categoria.",
        solution: "Combine com a equipe de atendimento para revisar os campos obrigatórios ao classificar chamados.",
      },
    ],
    importantTip: "Dados completos deixam tanto os relatórios quanto o Assistente de IA muito mais precisos.",
    keywords: ["informacoes incompletas", "dados vazios", "qualidade dados"],
    relatedSlugs: ["como-identificar-equipamento-sem-informacoes-completas", "como-exportar-informacoes-relatorios"],
    sortOrder: 20,
  }),
];
