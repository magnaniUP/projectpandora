import { makeHelpArticle } from "./catalog-helper";
import { HelpArticleItem } from "./types";

export const CATALOG_PART_3B: HelpArticleItem[] = [
  // =========================================================================
  // 5.15 ENTERPRISE AI — ASSISTENTE DE INTELIGÊNCIA ARTIFICIAL (27 artigos)
  // =========================================================================
  makeHelpArticle({
    slug: "o-que-e-o-assistente-de-ia",
    categorySlug: "assistente-ia",
    title: "O que é o Assistente de IA?",
    quickAnswer:
      "O Assistente de IA permite fazer perguntas em linguagem natural e consultar informações do Pandora Enterprise sem precisar navegar manualmente por vários menus.",
    purpose: "Facilitar consultas, análises e tarefas do dia a dia como se você estivesse conversando com um colega que conhece o sistema.",
    whenToUse: "Sempre que quiser achar informações rápido, resumir dados ou preparar registros com ajuda da IA.",
    prerequisites: "Ter autorização de acesso à IA (`ai:use` e habilitação na organização).",
    steps: [
      "Clique em 'Assistente de IA' no menu lateral ou no botão 'Assistente de IA' na barra superior.",
      "Digite sua pergunta na caixa de mensagem e envie.",
    ],
    howToVerify: "A tela do chat abrirá exibindo o histórico de conversas à esquerda e a área de mensagens no centro.",
    commonIssues: [
      {
        problem: "Não vejo o botão 'Assistente de IA'.",
        solution:
          "O acesso ao Assistente de IA precisa estar habilitado para a sua organização e autorizado para o seu usuário pelo administrador.",
      },
    ],
    importantTip: "A IA respeita exatamente as mesmas permissões que você tem na organização ativa.",
    keywords: ["assistente de ia", "o que e ia", "inteligencia artificial", "chat ia", "como usar ia", "como usar a inteligencia artificial"],
    relatedSlugs: ["para-que-serve-assistente-ia", "como-iniciar-uma-conversa-ia"],
    sortOrder: 1,
  }),
  makeHelpArticle({
    slug: "para-que-serve-assistente-ia",
    categorySlug: "assistente-ia",
    title: "Para que serve?",
    quickAnswer:
      "Serve para consultar dados da CMDB, Ativos, Softwares, Discovery, Incidentes, Problemas, Mudanças, Base de Conhecimento e Serviços, gerar relatórios e até preparar cadastros mediante sua confirmação.",
    purpose: "Economizar tempo e tornar a plataforma acessível mesmo para quem não lembra onde fica cada tela.",
    whenToUse: "Para perguntas rápidas, análises cruzadas ou criação assistida de registros.",
    prerequisites: "Acesso autorizado ao Assistente de IA.",
    steps: [
      "Faça perguntas em português comum sobre qualquer módulo da sua organização.",
      "Se pedir para criar ou atualizar algo, revise o cartão de confirmação antes de aprovar.",
    ],
    howToVerify: "A IA responde usando os dados reais da sua organização ativa.",
    commonIssues: [
      {
        problem: "A IA pode apagar registros ou mudar permissões?",
        solution: "Não. Operações críticas como exclusões, alterações de papéis/permissões, chaves de API e aprovações de CAB são bloqueadas.",
      },
    ],
    importantTip: "Você pode avaliar as respostas da IA com positivo ou negativo para ajudar a melhorar o atendimento.",
    keywords: ["para que serve ia", "recursos ia"],
    relatedSlugs: ["o-que-e-o-assistente-de-ia", "a-ia-pode-executar-acoes-sem-autorizacao"],
    sortOrder: 2,
  }),
  makeHelpArticle({
    slug: "como-iniciar-uma-conversa-ia",
    categorySlug: "assistente-ia",
    title: "Como iniciar uma conversa?",
    quickAnswer:
      "Abra 'Assistente de IA', digite sua pergunta no campo de texto na parte inferior da tela e pressione Enter ou clique no botão de enviar.",
    purpose: "Começar um novo atendimento com o Assistente de IA.",
    whenToUse: "Sempre que quiser tirar uma dúvida ou pedir uma consulta.",
    prerequisites: "Acesso autorizado ao módulo 'Assistente de IA'.",
    steps: [
      "Clique em 'Assistente de IA' na barra superior ou no menu lateral.",
      "Digite sua pergunta de forma clara na caixa de mensagem.",
      "Envie e aguarde a resposta.",
    ],
    howToVerify: "A conversa aparecerá listada no painel lateral esquerdo do chat.",
    commonIssues: [
      {
        problem: "Apareceu aviso de provedor de IA não configurado.",
        solution: "Um Administrador ou Platform Owner precisa configurar e habilitar o provedor de IA em 'Configurações' -> 'Enterprise AI'.",
      },
    ],
    importantTip: "Dê contexto claro na pergunta, dizendo por exemplo se quer dados de incidentes, ativos ou softwares.",
    keywords: ["iniciar conversa", "comecar chat ia"],
    relatedSlugs: ["como-fazer-uma-pergunta-ia", "como-iniciar-uma-nova-conversa-ia"],
    sortOrder: 3,
  }),
  makeHelpArticle({
    slug: "como-fazer-uma-pergunta-ia",
    categorySlug: "assistente-ia",
    title: "Como fazer uma pergunta?",
    quickAnswer:
      "Escreva como se estivesse perguntando a uma pessoa: 'Quantos incidentes estão abertos hoje?' ou 'Quais notebooks estão com garantia vencida?'.",
    purpose: "Obter respostas melhores fazendo perguntas claras.",
    whenToUse: "Ao digitar no chat do Assistente de IA.",
    prerequisites: "Conversa aberta no Assistente de IA.",
    steps: [
      "Diga o que você procura (ex: 'Liste os servidores cadastrados na CMDB').",
      "Se quiser filtrar, inclua o detalhe na frase (ex: 'apenas os que estão em manutenção').",
      "Envie e leia a resposta.",
    ],
    howToVerify: "A IA consulta automaticamente o módulo correspondente e mostra a resposta.",
    commonIssues: [
      {
        problem: "A pergunta ficou muito vaga.",
        solution: "Se a resposta for ampla demais, faça uma segunda pergunta na mesma conversa pedindo para filtrar.",
      },
    ],
    importantTip: "Você não precisa saber códigos nem comandos técnicos para perguntar.",
    keywords: ["fazer pergunta ia", "prompt", "como perguntar"],
    relatedSlugs: ["como-consultar-informacoes-da-cmdb-ia", "como-consultar-incidentes-ia"],
    sortOrder: 4,
  }),
  makeHelpArticle({
    slug: "como-consultar-informacoes-da-cmdb-ia",
    categorySlug: "assistente-ia",
    title: "Como consultar informações da CMDB?",
    quickAnswer:
      "Pergunte ao Assistente de IA coisas como 'Quais servidores estão na CMDB?' ou 'O que depende do servidor SRV-01?'.",
    purpose: "Consultar equipamentos e dependências da CMDB sem navegar por várias telas.",
    whenToUse: "Quando quiser achar rápido um CI ou suas relações.",
    prerequisites: "Permissão `cmdb:read` e acesso à IA.",
    steps: [
      "No chat da IA, pergunte pelo nome, código, tipo ou situação do item na CMDB.",
      "Leia os resultados trazidos pela IA.",
    ],
    howToVerify: "A IA retornará apenas itens da CMDB da sua organização ativa.",
    commonIssues: [
      {
        problem: "A IA informou que não encontrou o item.",
        solution: "Confira se você está na organização correta e se o item já foi cadastrado na CMDB.",
      },
    ],
    importantTip: "Quanto mais completo o nome ou código na pergunta, mais exata é a busca.",
    keywords: ["consultar cmdb ia", "perguntar cmdb"],
    relatedSlugs: ["o-que-e-a-cmdb", "como-consultar-ativos-ia"],
    sortOrder: 5,
  }),
  makeHelpArticle({
    slug: "como-consultar-ativos-ia",
    categorySlug: "assistente-ia",
    title: "Como consultar ativos?",
    quickAnswer:
      "Peça ao Assistente de IA, por exemplo: 'Quais ativos estão em manutenção?' ou 'Mostre os notebooks em estoque'.",
    purpose: "Verificar rapidamente situação, responsáveis e garantias dos ativos pelo chat.",
    whenToUse: "Quando precisar de uma resposta rápida sobre equipamentos patrimoniais.",
    prerequisites: "Permissão `assets:read` e acesso à IA.",
    steps: [
      "Digite sua pergunta citando 'ativos', 'equipamentos', 'garantia' ou 'responsável'.",
      "Envie e confira a lista retornada.",
    ],
    howToVerify: "A IA consulta o módulo Ativos da sua organização.",
    commonIssues: [
      {
        problem: "Não consigo consultar ativos pela IA.",
        solution: "Verifique se o seu papel tem permissão de leitura em Ativos.",
      },
    ],
    importantTip: "Você pode pedir resumos por departamento ou centro de custo.",
    keywords: ["consultar ativos ia", "perguntar ativos"],
    relatedSlugs: ["o-que-e-gestao-de-ativos", "como-consultar-softwares-ia"],
    sortOrder: 6,
  }),
  makeHelpArticle({
    slug: "como-consultar-softwares-ia",
    categorySlug: "assistente-ia",
    title: "Como consultar softwares?",
    quickAnswer:
      "Pergunte ao Assistente de IA sobre programas instalados, licenças ou assinaturas SaaS, como 'Quais softwares têm mais instalações que licenças?'.",
    purpose: "Consultar dados do SAM em segundos por conversa.",
    whenToUse: "Para checar licenças, instalações ou conformidade rapidamente.",
    prerequisites: "Permissão `sam:read` e acesso à IA.",
    steps: [
      "No Assistente de IA, pergunte pelo nome do software ou peça um resumo de licenças.",
      "Analise a resposta exibida.",
    ],
    howToVerify: "A IA consulta diretamente o módulo Softwares (SAM).",
    commonIssues: [
      {
        problem: "O software não apareceu.",
        solution: "Confirme se ele foi cadastrado no SAM ou coletado pelo Agente de Inventário.",
      },
    ],
    importantTip: "Peça para a IA listar licenças próximas do vencimento para se antecipar às renovações.",
    keywords: ["consultar softwares ia", "perguntar sam"],
    relatedSlugs: ["o-que-e-sam", "como-verificar-mais-instalacoes-que-licencas"],
    sortOrder: 7,
  }),
  makeHelpArticle({
    slug: "como-consultar-incidentes-ia",
    categorySlug: "assistente-ia",
    title: "Como consultar incidentes?",
    quickAnswer:
      "Pergunte ao Assistente de IA, por exemplo: 'Quais incidentes P1 estão abertos?' ou 'Mostre os chamados em risco de SLA'.",
    purpose: "Acompanhar chamados urgentes ou filtrados sem montar filtros manuais.",
    whenToUse: "Para revisar rapidamente a fila de incidentes.",
    prerequisites: "Permissão `incidents:read` e acesso à IA.",
    steps: [
      "Digite sua dúvida sobre incidentes no chat da IA.",
      "Confira os códigos, títulos e status retornados.",
    ],
    howToVerify: "A IA busca os dados reais em 'Incidentes'.",
    commonIssues: [
      {
        problem: "A IA não mostra notas internas para mim.",
        solution: "Notas internas respeitam suas permissões e não são exibidas para perfis sem acesso.",
      },
    ],
    importantTip: "Você também pode pedir à IA para registrar um novo incidente — ela sempre pedirá sua confirmação antes de criar.",
    keywords: ["consultar incidentes ia", "perguntar chamados"],
    relatedSlugs: ["como-consultar-incidentes-em-aberto", "por-que-a-ia-pede-confirmacao"],
    sortOrder: 8,
  }),
  makeHelpArticle({
    slug: "como-consultar-problemas-ia",
    categorySlug: "assistente-ia",
    title: "Como consultar problemas?",
    quickAnswer:
      "Pergunte ao Assistente de IA sobre investigações abertas ou erros conhecidos, como 'Quais problemas estão em investigação?' ou 'Existe algum erro conhecido sobre VPN?'.",
    purpose: "Localizar causas investigadas e soluções alternativas rapidamente.",
    whenToUse: "Ao investigar incidentes recorrentes.",
    prerequisites: "Permissão `problems:read` e acesso à IA.",
    steps: [
      "No chat da IA, pergunte pelos problemas abertos ou busque na KEDB por assunto.",
      "Leia o resumo apresentado pela IA.",
    ],
    howToVerify: "Os registros retornados pertencem ao módulo 'Problemas' da sua organização.",
    commonIssues: [
      {
        problem: "Não encontrou nenhum erro conhecido.",
        solution: "Pode ainda não haver um registro publicado na KEDB para aquele tema.",
      },
    ],
    importantTip: "Consultar erros conhecidos pela IA antes de abrir um chamado pode economizar tempo.",
    keywords: ["consultar problemas ia", "perguntar kedb"],
    relatedSlugs: ["o-que-e-um-erro-conhecido", "como-consultar-incidentes-ia"],
    sortOrder: 9,
  }),
  makeHelpArticle({
    slug: "como-consultar-mudancas-ia",
    categorySlug: "assistente-ia",
    title: "Como consultar mudanças?",
    quickAnswer:
      "Pergunte ao Assistente de IA, por exemplo: 'Quais mudanças estão agendadas para esta semana?' ou 'Há mudanças pendentes de aprovação?'.",
    purpose: "Ver rapidamente alterações planejadas e conflitos.",
    whenToUse: "Antes de programar manutenções ou acompanhar a agenda da semana.",
    prerequisites: "Permissão `changes:read` e acesso à IA.",
    steps: [
      "Escreva sua pergunta sobre mudanças no chat do Assistente de IA.",
      "Confira as datas, tipos e status retornados.",
    ],
    howToVerify: "A IA consulta os dados reais do módulo 'Mudanças'.",
    commonIssues: [
      {
        problem: "Posso pedir para a IA aprovar uma mudança?",
        solution: "Não. Aprovações formais de mudanças (e do CAB) são bloqueadas na IA e devem ser feitas diretamente por pessoas autorizadas no módulo Mudanças.",
      },
    ],
    importantTip: "A IA ajuda a consultar e preparar rascunhos de mudanças, mas a decisão de aprovar é sempre humana.",
    keywords: ["consultar mudancas ia", "agenda mudancas ia"],
    relatedSlugs: ["como-consultar-mudancas-pendentes", "o-que-e-o-cab"],
    sortOrder: 10,
  }),
  makeHelpArticle({
    slug: "como-pesquisar-artigos-base-conhecimento-ia",
    categorySlug: "assistente-ia",
    title: "Como pesquisar artigos da Base de Conhecimento?",
    quickAnswer:
      "Peça ao Assistente de IA: 'Pesquise na Base de Conhecimento como configurar a VPN' ou 'Quais artigos existem sobre impressoras?'.",
    purpose: "Encontrar procedimentos da sua empresa conversando com a IA.",
    whenToUse: "Quando quiser achar rápido uma solução já documentada pela equipe.",
    prerequisites: "Permissão `knowledge:read` e acesso à IA.",
    steps: [
      "No chat da IA, pergunte pelo assunto que você procura na Base de Conhecimento.",
      "Leia o resumo e os artigos encontrados pela IA.",
    ],
    howToVerify: "A IA cita os artigos encontrados na Base de Conhecimento da sua organização.",
    commonIssues: [
      {
        problem: "A IA não encontrou o artigo.",
        solution: "Verifique se o artigo já foi publicado e se você tem permissão para lê-lo.",
      },
    ],
    importantTip: "Você também pode pedir à IA para ajudar a redigir um novo artigo (mediante sua confirmação antes de salvar).",
    keywords: ["pesquisar base de conhecimento ia", "artigos kb ia"],
    relatedSlugs: ["como-pesquisar-um-artigo-kb", "como-pedir-um-relatorio-ia"],
    sortOrder: 11,
  }),
  makeHelpArticle({
    slug: "como-pedir-um-relatorio-ia",
    categorySlug: "assistente-ia",
    title: "Como pedir um relatório?",
    quickAnswer:
      "Peça ao Assistente de IA para gerar um relatório ou resumo dos dados, como 'Gere um relatório de incidentes abertos por prioridade' — e você ainda poderá exportar em CSV ou imprimir direto do chat.",
    purpose: "Obter relatórios sob medida sem precisar montar colunas manualmente.",
    whenToUse: "Quando precisar de um levantamento rápido para reunião ou acompanhamento.",
    prerequisites: "Permissão `reports:read` e acesso à IA.",
    steps: [
      "Escreva no chat qual relatório deseja (informando módulo e período, se quiser).",
      "Aguarde a IA montar a tabela/resumo.",
      "Use as opções exibidas no resultado para exportar CSV ou imprimir.",
    ],
    howToVerify: "A IA exibe os dados organizados na resposta e oferece exportação quando aplicável.",
    commonIssues: [
      {
        problem: "O relatório veio com muitos ou poucos dados.",
        solution: "Peça na mensagem seguinte para filtrar por data, status ou categoria.",
      },
    ],
    importantTip: "Para relatórios salvos e agendados recorrentes, utilize também a tela 'Relatórios' no menu lateral.",
    keywords: ["pedir relatorio ia", "gerar relatorio ia"],
    relatedSlugs: ["como-solicitar-uma-analise-ia", "como-exportar-informacoes-relatorios"],
    sortOrder: 12,
  }),
  makeHelpArticle({
    slug: "como-solicitar-uma-analise-ia",
    categorySlug: "assistente-ia",
    title: "Como solicitar uma análise?",
    quickAnswer:
      "Peça à IA para cruzar informações ou identificar padrões, como 'Analise quais equipamentos tiveram mais incidentes este mês' ou 'Compare resultados do Discovery com Ativos'.",
    purpose: "Descobrir tendências, gargalos e inconsistências sem fazer contas manuais.",
    whenToUse: "Para investigações gerenciais ou revisões de inventário.",
    prerequisites: "Acesso à IA e permissão de leitura nos módulos envolvidos.",
    steps: [
      "Descreva o que deseja analisar e quais módulos comparar.",
      "Leia a análise gerada e confira os dados de origem citados.",
    ],
    howToVerify: "A IA explica os achados com base nos registros da sua organização.",
    commonIssues: [
      {
        problem: "A análise ficou incompleta porque faltam dados cadastrados.",
        solution: "Complete os cadastros nos módulos e peça a análise novamente.",
      },
    ],
    importantTip: "Use a análise da IA como apoio à decisão — sempre valide informações críticas nos módulos de origem.",
    keywords: ["solicitar analise ia", "cruzamento ia", "analise inteligente"],
    relatedSlugs: ["como-pedir-um-relatorio-ia", "como-consultar-as-fontes-de-uma-resposta-ia"],
    sortOrder: 13,
  }),
  makeHelpArticle({
    slug: "como-pesquisar-informacoes-externas-ia",
    categorySlug: "assistente-ia",
    title: "Como pesquisar informações externas?",
    quickAnswer:
      "Quando precisar de documentação pública de um fabricante ou pesquisa técnica geral fora dos dados da sua empresa, peça claramente ao Assistente de IA para pesquisar fontes externas.",
    purpose: "Obter orientações técnicas públicas sem sair da plataforma.",
    whenToUse: "Para dúvidas sobre modelos de equipamentos, boas práticas gerais ou códigos de erro de fabricantes.",
    prerequisites: "Acesso autorizado ao Assistente de IA.",
    steps: [
      "Faça a pergunta especificando que busca uma referência técnica externa ou de fabricante.",
      "Leia a resposta e confira as fontes exibidas.",
    ],
    howToVerify: "A IA indicará quando utilizou pesquisa externa e apresentará as referências.",
    commonIssues: [
      {
        problem: "Nunca envie senhas ou dados sigilosos da empresa ao pedir pesquisa externa.",
        solution: "Formule a pergunta apenas com o modelo do aparelho ou código de erro genérico.",
      },
    ],
    importantTip: "Não inclua dados confidenciais de clientes ou senhas em perguntas de pesquisa externa.",
    keywords: ["pesquisa externa ia", "fontes externas", "fabricante"],
    relatedSlugs: ["como-consultar-as-fontes-de-uma-resposta-ia", "como-proteger-informacoes-confidenciais-ia"],
    sortOrder: 14,
  }),
  makeHelpArticle({
    slug: "como-consultar-as-fontes-de-uma-resposta-ia",
    categorySlug: "assistente-ia",
    title: "Como consultar as fontes de uma resposta?",
    quickAnswer:
      "Logo abaixo ou junto da resposta do Assistente de IA, verifique os cartões/citações de ferramentas consultadas e fontes externas retornadas para conferir de onde veio cada dado.",
    purpose: "Garantir transparência e permitir que você confira os registros originais.",
    whenToUse: "Sempre que a IA apresentar números importantes ou links de pesquisa.",
    prerequisites: "Conversa ativa com resposta da IA.",
    steps: [
      "Leia a resposta da IA.",
      "Verifique os indicadores de módulos consultados ou links de fontes exibidos na mensagem.",
      "Se desejar, abra o módulo correspondente no menu lateral para ver o registro completo.",
    ],
    howToVerify: "Você verá quais módulos ou fontes fundamentaram a resposta.",
    commonIssues: [
      {
        problem: "A IA deu uma resposta geral sem citar registros.",
        solution: "Peça na mensagem seguinte: 'Liste os códigos exatos dos registros encontrados'.",
      },
    ],
    importantTip: "Conferir a fonte é a melhor prática antes de tomar decisões importantes.",
    keywords: ["fontes ia", "citacoes ia", "de onde veio"],
    relatedSlugs: ["o-que-fazer-quando-a-ia-apresenta-informacoes-incorretas", "como-solicitar-uma-analise-ia"],
    sortOrder: 15,
  }),
  makeHelpArticle({
    slug: "como-visualizar-conversas-anteriores-ia",
    categorySlug: "assistente-ia",
    title: "Como visualizar conversas anteriores?",
    quickAnswer:
      "No painel esquerdo da tela 'Assistente de IA', clique em qualquer conversa antiga listada para reabrir o histórico completo de perguntas e respostas.",
    purpose: "Retomar um assunto ou consultar uma resposta que você já pediu antes.",
    whenToUse: "Quando quiser rever uma análise ou continuar uma conversa anterior.",
    prerequisites: "Acesso ao Assistente de IA.",
    steps: [
      "Acesse 'Assistente de IA'.",
      "Olhe a lista de conversas na lateral esquerda do chat.",
      "Clique no título da conversa que deseja abrir.",
    ],
    howToVerify: "Todas as mensagens anteriores dessa conversa serão carregadas no centro da tela.",
    commonIssues: [
      {
        problem: "Não vejo conversas de outros colegas.",
        solution: "Por privacidade, cada usuário visualiza apenas as suas próprias conversas na organização ativa.",
      },
    ],
    importantTip: "Conversas antigas respeitam a política de retenção configurada pela organização.",
    keywords: ["conversas anteriores", "historico ia", "reabrir chat"],
    relatedSlugs: ["como-iniciar-uma-nova-conversa-ia", "como-iniciar-uma-conversa-ia"],
    sortOrder: 16,
  }),
  makeHelpArticle({
    slug: "como-iniciar-uma-nova-conversa-ia",
    categorySlug: "assistente-ia",
    title: "Como iniciar uma nova conversa?",
    quickAnswer:
      "Clique no botão 'Nova conversa' no topo da lista de conversas do Assistente de IA para abrir um chat limpo sobre um novo assunto.",
    purpose: "Evitar misturar assuntos diferentes na mesma conversa.",
    whenToUse: "Sempre que mudar de tema (por exemplo, sair de Incidentes e ir para Ativos).",
    prerequisites: "Estar na tela 'Assistente de IA'.",
    steps: [
      "Na tela 'Assistente de IA', clique em 'Nova conversa'.",
      "Digite sua nova pergunta e envie.",
    ],
    howToVerify: "Uma nova conversa em branco abrirá pronta para receber sua mensagem.",
    commonIssues: [
      {
        problem: "Misturar vários assuntos no mesmo chat deixou a resposta confusa.",
        solution: "Iniciar uma nova conversa resolve imediatamente e melhora a precisão da IA.",
      },
    ],
    importantTip: "Crie uma conversa separada para cada tarefa ou assunto importante.",
    keywords: ["nova conversa", "novo chat", "limpar chat"],
    relatedSlugs: ["como-visualizar-conversas-anteriores-ia", "como-iniciar-uma-conversa-ia"],
    sortOrder: 17,
  }),
  makeHelpArticle({
    slug: "a-ia-pode-criar-registros",
    categorySlug: "assistente-ia",
    title: "A IA pode criar registros?",
    quickAnswer:
      "Sim, para ações permitidas (como criar incidente, CI, ativo, software, problema, mudança, artigo ou serviço) dentro das suas permissões — mas a IA NUNCA cria nada sem você clicar em 'Confirmar' no cartão de revisão.",
    purpose: "Agilizar cadastros mantendo 100% de controle humano.",
    whenToUse: "Quando quiser pedir ao chat para preparar a criação de um registro.",
    prerequisites: "Permissão de escrita no módulo alvo e acesso à IA.",
    steps: [
      "Peça à IA para criar o registro (ex: 'Abra um incidente para impressora sem papel no 2º andar').",
      "A IA mostrará um cartão de operação pendente com todos os campos que serão salvos.",
      "Revise os dados e clique em 'Confirmar' (ou 'Cancelar' se não quiser).",
    ],
    howToVerify: "Somente após você clicar em 'Confirmar' o registro é gravado no sistema.",
    commonIssues: [
      {
        problem: "Pedi para criar, mas não apareceu no módulo.",
        solution: "Verifique se você clicou em 'Confirmar' no cartão pendente exibido no chat.",
      },
    ],
    importantTip: "Fazer uma pergunta ou consulta nunca autoriza a IA a criar nada automaticamente.",
    keywords: ["ia criar registros", "criar pela ia", "confirmacao ia"],
    relatedSlugs: ["a-ia-pode-alterar-informacoes", "por-que-a-ia-pede-confirmacao"],
    sortOrder: 18,
  }),
  makeHelpArticle({
    slug: "a-ia-pode-alterar-informacoes",
    categorySlug: "assistente-ia",
    title: "A IA pode alterar informações?",
    quickAnswer:
      "Sim, apenas em operações de atualização permitidas (como atualizar ativo, CI, software ou comentar/transicionar incidente), respeitando seu papel e sempre exigindo sua confirmação explícita no cartão antes de gravar.",
    purpose: "Permitir ajustes rápidos sem abrir risco de alterações acidentais.",
    whenToUse: "Quando pedir à IA para atualizar um registro ou adicionar comentário.",
    prerequisites: "Permissão de escrita no módulo correspondente.",
    steps: [
      "Solicite a alteração claramente no chat.",
      "Leia atentamente o cartão de operação pendente mostrado pela IA.",
      "Clique em 'Confirmar' apenas se tudo estiver exato.",
    ],
    howToVerify: "A IA confirma a execução após o clique em 'Confirmar'.",
    commonIssues: [
      {
        problem: "A IA recusou apagar um item ou mudar meu perfil de acesso.",
        solution: "Exclusões, mudanças de permissões/papéis, chaves de API e aprovações de CAB são bloqueadas por segurança.",
      },
    ],
    importantTip: "Nunca confirme uma operação se algum campo no cartão estiver errado — cancele e peça para corrigir.",
    keywords: ["ia alterar informacoes", "atualizar pela ia", "operacoes bloqueadas"],
    relatedSlugs: ["por-que-a-ia-pede-confirmacao", "como-revisar-uma-operacao-antes-de-confirmar"],
    sortOrder: 19,
  }),
  makeHelpArticle({
    slug: "por-que-a-ia-pede-confirmacao",
    categorySlug: "assistente-ia",
    title: "Por que a IA pede confirmação antes de executar uma ação?",
    quickAnswer:
      "Para proteger os dados da sua organização: nenhuma criação ou alteração pode acontecer por engano a partir de uma frase mal interpretada. Você sempre tem a palavra final.",
    purpose: "Garantir segurança operacional e responsabilidade humana sobre qualquer mudança no banco de dados.",
    whenToUse: "Sempre que aparecer um cartão de confirmação no chat da IA.",
    prerequisites: "Nenhum.",
    steps: [
      "Perguntas e consultas nunca alteram informações.",
      "Quando você pede uma criação ou atualização, a IA prepara um rascunho da operação.",
      "Nada muda no sistema até você revisar e clicar em 'Confirmar'.",
    ],
    howToVerify: "Se você clicar em 'Cancelar' ou não clicar em nada, nenhuma alteração é salva.",
    commonIssues: [
      {
        problem: "Eu só fiz uma pergunta e apareceu um cartão de confirmação.",
        solution: "Clique em 'Cancelar' e esclareça no chat que deseja apenas consultar.",
      },
    ],
    importantTip: "Trate o cartão de confirmação como uma revisão final antes de assinar um documento.",
    keywords: ["pede confirmacao", "operacao pendente", "seguranca ia"],
    relatedSlugs: ["como-revisar-uma-operacao-antes-de-confirmar", "a-ia-pode-executar-acoes-sem-autorizacao"],
    sortOrder: 20,
  }),
  makeHelpArticle({
    slug: "como-revisar-uma-operacao-antes-de-confirmar",
    categorySlug: "assistente-ia",
    title: "Como revisar uma operação antes de confirmar?",
    quickAnswer:
      "Leia todos os dados exibidos no cartão de operação pendente (título, módulo, campos e valores), confira se você está na organização correta e só então clique em 'Confirmar'.",
    purpose: "Evitar gravar informações incompletas ou erradas.",
    whenToUse: "Toda vez que um cartão de confirmação aparecer no Assistente de IA.",
    prerequisites: "Operação pendente exibida no chat.",
    steps: [
      "Confira o nome da ação exibida no cartão.",
      "Leia cada campo preenchido (título, descrição, prioridade, equipamento, status).",
      "Confirme no topo da tela se a organização ativa é a certa.",
      "Se estiver tudo certo, clique em 'Confirmar'; se algo estiver errado, clique em 'Cancelar' e peça o ajuste.",
    ],
    howToVerify: "Após confirmar, o cartão mostra o resultado da gravação.",
    commonIssues: [
      {
        problem: "Confirmei com um erro de digitação.",
        solution: "Abra o registro criado no módulo correspondente e edite o campo manualmente.",
      },
    ],
    importantTip: "Nunca clique em 'Confirmar' no automático sem ler os campos.",
    keywords: ["revisar operacao", "confirmar ia", "cancelar ia"],
    relatedSlugs: ["por-que-a-ia-pede-confirmacao", "a-ia-pode-criar-registros"],
    sortOrder: 21,
  }),
  makeHelpArticle({
    slug: "o-que-fazer-quando-a-ia-apresenta-informacoes-incorretas",
    categorySlug: "assistente-ia",
    title: "O que fazer quando a IA apresenta informações incorretas?",
    quickAnswer:
      "Não use a informação sem conferir: marque a resposta com avaliação negativa, verifique diretamente no módulo de origem (CMDB, Ativos, Incidentes, etc.) e reformule sua pergunta com mais detalhes.",
    purpose: "Manter a confiabilidade do trabalho usando verificação humana.",
    whenToUse: "Quando uma resposta da IA parecer estranha ou incompleta.",
    prerequisites: "Nenhum.",
    steps: [
      "Clique no ícone de avaliação negativa (polegar para baixo) na resposta.",
      "Abra o módulo correspondente no menu lateral para conferir os dados reais.",
      "Se precisar, inicie uma nova pergunta sendo mais específico.",
    ],
    howToVerify: "Você confirma o dado real diretamente na tela do módulo.",
    commonIssues: [
      {
        problem: "A IA respondeu sobre a organização errada?",
        solution: "Ela sempre consulta a organização selecionada na barra superior; confira qual está ativa.",
      },
    ],
    importantTip: "A IA é uma assistente muito útil, mas a conferência final em decisões importantes é sempre sua.",
    keywords: ["ia incorreta", "erro ia", "feedback negativo ia"],
    relatedSlugs: ["como-consultar-as-fontes-de-uma-resposta-ia", "como-saber-qual-organizacao-estou-acessando"],
    sortOrder: 22,
  }),
  makeHelpArticle({
    slug: "a-ia-consegue-acessar-todos-os-dados-da-organizacao",
    categorySlug: "assistente-ia",
    title: "A IA consegue acessar todos os dados da organização?",
    quickAnswer:
      "Não. A IA acessa apenas os módulos da organização ativa que o SEU usuário tem permissão para ver, e nunca acessa dados de outra organização.",
    purpose: "Esclarecer que a IA não fura regras de acesso nem mistura empresas.",
    whenToUse: "Para tirar dúvidas sobre privacidade e permissões no uso da IA.",
    prerequisites: "Nenhum.",
    steps: [
      "Se você não tem permissão para ver Incidentes ou Auditoria, a IA também não mostrará esses dados para você.",
      "Dados de outras organizações ficam completamente isolados pelo banco de dados (Multi-Tenant e RLS).",
    ],
    howToVerify: "Ao perguntar sobre algo para o qual você não tem permissão, a IA informa a restrição.",
    commonIssues: [
      {
        problem: "Meu colega vê mais informações na IA do que eu.",
        solution: "Isso acontece porque ele tem um perfil com mais permissões na organização.",
      },
    ],
    importantTip: "A segurança Multi-Tenant vale integralmente dentro do Assistente de IA.",
    keywords: ["permissoes ia", "isolamento ia", "quais dados ia acessa"],
    relatedSlugs: ["a-ia-pode-executar-acoes-sem-autorizacao", "como-funciona-a-separacao-de-dados-entre-organizacoes"],
    sortOrder: 23,
  }),
  makeHelpArticle({
    slug: "a-ia-pode-executar-acoes-sem-autorizacao",
    categorySlug: "assistente-ia",
    title: "A IA pode executar ações sem minha autorização?",
    quickAnswer:
      "Não. A IA nunca executa criações ou alterações sem que você clique em 'Confirmar', nunca executa operações críticas bloqueadas e nunca substitui aprovações formais de mudanças (CAB).",
    purpose: "Dar total tranquilidade ao usuário para conversar e testar consultas sem medo.",
    whenToUse: "Quando tiver receio de perguntar algo e alterar o sistema sem querer.",
    prerequisites: "Nenhum.",
    steps: [
      "Você pode fazer quantas perguntas quiser: consultas são somente leitura.",
      "Qualquer escrita exige seu clique explícito em 'Confirmar'.",
      "Exclusões, alterações de papéis/permissões, chaves de API e aprovações de CAB são bloqueadas.",
    ],
    howToVerify: "Nenhuma mudança é gravada sem passar pelo cartão de confirmação.",
    commonIssues: [
      {
        problem: "Fiquei com medo de clicar em algo errado.",
        solution: "Se não quiser executar uma ação sugerida, basta clicar em 'Cancelar'.",
      },
    ],
    importantTip: "Lembre sempre: perguntas e consultas nunca significam autorização para alterar informações.",
    keywords: ["sem autorizacao", "seguranca ia", "aprovacao formal"],
    relatedSlugs: ["por-que-a-ia-pede-confirmacao", "o-que-e-o-cab"],
    sortOrder: 24,
  }),
  makeHelpArticle({
    slug: "como-funciona-o-limite-de-utilizacao-da-ia",
    categorySlug: "assistente-ia",
    title: "Como funciona o limite de utilização da IA?",
    quickAnswer:
      "Para controlar custos e uso justo, a plataforma permite configurar limites diários e mensais de requisições e tokens por organização e por usuário.",
    purpose: "Evitar consumo excessivo e garantir disponibilidade para toda a empresa.",
    whenToUse: "Para entender os contadores ou alertas de consumo da IA.",
    prerequisites: "Nenhum.",
    steps: [
      "Cada mensagem trocada com a IA consome uma quantidade de requisições e tokens.",
      "Administradores podem acompanhar e configurar esses limites em 'Configurações' -> aba 'Enterprise AI'.",
    ],
    howToVerify: "Quando o uso se aproxima do limite, o sistema pode gerar alertas para os administradores.",
    commonIssues: [
      {
        problem: "Consigo ver quanto a empresa já consumiu?",
        solution: "Administradores e Platform Owners visualizam o consumo e custos estimados em 'Configurações' -> 'Enterprise AI'.",
      },
    ],
    importantTip: "Perguntas objetivas consomem menos tokens e geram respostas mais rápidas.",
    keywords: ["limite ia", "tokens", "cota ia", "consumo ia"],
    relatedSlugs: ["o-que-fazer-quando-o-limite-de-uso-e-atingido", "como-sao-definidos-os-limites-de-utilizacao-da-ia"],
    sortOrder: 25,
  }),
  makeHelpArticle({
    slug: "o-que-fazer-quando-o-limite-de-uso-e-atingido",
    categorySlug: "assistente-ia",
    title: "O que fazer quando o limite de uso é atingido?",
    quickAnswer:
      "Quando o limite diário ou mensal é atingido e o bloqueio está ativo, o chat informa que a cota foi alcançada. Aguarde a renovação do período (dia seguinte ou próximo mês) ou peça ao administrador para revisar os limites.",
    purpose: "Orientar o usuário sem interromper o trabalho nos demais módulos.",
    whenToUse: "Se aparecer mensagem de limite de uso da IA atingido.",
    prerequisites: "Nenhum.",
    steps: [
      "Você pode continuar usando todos os módulos normalmente pelo menu lateral (Incidentes, CMDB, Ativos, Relatórios, etc.).",
      "Se precisar com urgência do Assistente de IA, avise o Administrador da organização ou o Platform Owner para avaliar o limite.",
    ],
    howToVerify: "Após o administrador ajustar a cota ou virar o período, o Assistente de IA volta a responder.",
    commonIssues: [
      {
        problem: "O sistema inteiro parou quando a IA atingiu o limite?",
        solution: "Não. Apenas o Assistente de IA é pausado; todo o restante do Pandora Enterprise continua funcionando normalmente.",
      },
    ],
    importantTip: "Os módulos tradicionais no menu lateral não dependem da cota da IA.",
    keywords: ["limite atingido", "bloqueio ia", "cota esgotada"],
    relatedSlugs: ["como-funciona-o-limite-de-utilizacao-da-ia", "como-entrar-em-contato-com-administrador"],
    sortOrder: 26,
  }),
  makeHelpArticle({
    slug: "como-proteger-informacoes-confidenciais-ia",
    categorySlug: "assistente-ia",
    title: "Como proteger informações confidenciais ao conversar com a IA?",
    quickAnswer:
      "Nunca digite senhas, tokens, chaves de acesso, dados bancários ou documentos pessoais no chat da IA, e evite enviar dados sensíveis de terceiros sem necessidade.",
    purpose: "Manter a segurança da informação mesmo usando ferramentas modernas de inteligência artificial.",
    whenToUse: "Em todas as conversas com o Assistente de IA.",
    prerequisites: "Nenhum.",
    steps: [
      "Ao descrever um problema técnico, não cole senhas nem chaves secretas.",
      "Use códigos dos itens (ex: SRV-01, INC-0012) em vez de dados pessoais sensíveis.",
    ],
    howToVerify: "Suas mensagens ficam limpas de segredos no histórico de conversas.",
    commonIssues: [
      {
        problem: "Colei uma senha sem querer no chat.",
        solution: "Troque imediatamente aquela senha e avise o responsável pela segurança da organização.",
      },
    ],
    importantTip: "A regra de ouro é simples: se é uma senha ou segredo, nunca escreva no chat.",
    keywords: ["informacoes confidenciais", "privacidade ia", "senhas no chat"],
    relatedSlugs: ["por-que-nao-devo-compartilhar-minha-senha", "a-ia-consegue-acessar-todos-os-dados-da-organizacao"],
    sortOrder: 27,
  }),

  // =========================================================================
  // 5.16 VOZ NO ASSISTENTE DE IA (12 artigos)
  // =========================================================================
  makeHelpArticle({
    slug: "como-conversar-com-a-ia-por-voz",
    categorySlug: "assistente-voz",
    title: "Como conversar com a IA por voz?",
    quickAnswer:
      "No 'Assistente de IA', selecione um modo de voz (como 'Entrada por voz', 'Voz e texto' ou 'Conversa por voz'), permita o uso do microfone no navegador, grave sua fala, confira o texto e envie.",
    purpose: "Permitir usar o Assistente de IA falando em vez de digitar, e ouvir as respostas.",
    whenToUse: "Quando preferir ditar sua pergunta ou ouvir a resposta em voz alta.",
    prerequisites: "Acesso ao Assistente de IA e dispositivo com microfone/alto-falante.",
    steps: [
      "Abra 'Assistente de IA'.",
      "Escolha o modo desejado nos controles de voz: 'Somente texto', 'Entrada por voz', 'Voz e texto' ou 'Conversa por voz'.",
      "Clique no ícone de microfone para falar sua pergunta.",
      "Revise o texto reconhecido e envie.",
    ],
    howToVerify: "Sua fala aparece transformada em texto na caixa de mensagem e, nos modos com leitura, a IA lê a resposta em voz alta.",
    commonIssues: [
      {
        problem: "Não consigo falar nem ouvir.",
        solution: "Confira o modo selecionado (se estiver em 'Somente texto', o áudio fica desligado) e as permissões do navegador.",
      },
    ],
    importantTip: "Fale em um ambiente silencioso e próximo ao microfone para melhorar o reconhecimento.",
    keywords: ["conversar por voz", "voz ia", "modo voz"],
    relatedSlugs: ["como-ativar-o-microfone", "como-ouvir-a-resposta-da-ia"],
    sortOrder: 1,
  }),
  makeHelpArticle({
    slug: "como-ativar-o-microfone",
    categorySlug: "assistente-voz",
    title: "Como ativar o microfone?",
    quickAnswer:
      "No Assistente de IA, mude o modo de voz para 'Entrada por voz', 'Voz e texto' ou 'Conversa por voz' e clique no botão do microfone.",
    purpose: "Ligar a captação de voz no chat da IA.",
    whenToUse: "Quando quiser ditar uma pergunta em vez de digitar.",
    prerequisites: "Microfone conectado ao computador ou celular.",
    steps: [
      "Abra o 'Assistente de IA'.",
      "Nos controles de voz, selecione 'Entrada por voz' (ou outro modo com microfone).",
      "Clique no botão do microfone para ativar a gravação.",
    ],
    howToVerify: "O ícone do microfone mostrará que está gravando/escutando.",
    commonIssues: [
      {
        problem: "O botão do microfone não aparece.",
        solution: "Verifique se você não está no modo 'Somente texto'.",
      },
    ],
    importantTip: "Na primeira vez, o navegador pedirá sua permissão para usar o microfone.",
    keywords: ["ativar microfone", "ligar microfone"],
    relatedSlugs: ["como-permitir-uso-do-microfone-no-navegador", "como-iniciar-uma-gravacao-voz"],
    sortOrder: 2,
  }),
  makeHelpArticle({
    slug: "como-permitir-uso-do-microfone-no-navegador",
    categorySlug: "assistente-voz",
    title: "Como permitir o uso do microfone no navegador?",
    quickAnswer:
      "Quando o navegador mostrar o aviso 'Permitir que este site use seu microfone?', clique em 'Permitir'. Se bloqueou antes, clique no ícone de cadeado ao lado do endereço do site e libere o Microfone.",
    purpose: "Desbloquear o microfone para o Assistente de IA poder ouvir sua voz.",
    whenToUse: "Na primeira vez que usar a voz ou se aparecer aviso de permissão negada.",
    prerequisites: "Navegador atualizado (Chrome, Edge, Safari ou Firefox).",
    steps: [
      "Ao clicar no microfone pela primeira vez, clique em 'Permitir' na janela do navegador.",
      "Se você clicou em 'Bloquear' sem querer, clique no ícone de cadeado/configurações na barra de endereço do navegador.",
      "Encontre a opção 'Microfone', mude para 'Permitir' e recarregue a página.",
    ],
    howToVerify: "Ao clicar no microfone novamente, não aparecerá mais aviso de bloqueio.",
    commonIssues: [
      {
        problem: "O microfone está permitido no navegador, mas não capta som.",
        solution: "Verifique nas configurações de som do Windows/Mac/celular se o microfone correto está selecionado e não está no mudo.",
      },
    ],
    importantTip: "O navegador só escuta quando você inicia a gravação.",
    keywords: ["permitir microfone", "permissao navegador", "cadeado microfone"],
    relatedSlugs: ["como-ativar-o-microfone", "o-que-fazer-quando-o-microfone-nao-funciona"],
    sortOrder: 3,
  }),
  makeHelpArticle({
    slug: "como-iniciar-uma-gravacao-voz",
    categorySlug: "assistente-voz",
    title: "Como iniciar uma gravação?",
    quickAnswer:
      "Clique no botão do microfone no campo de mensagem do Assistente de IA e comece a falar sua pergunta naturalmente (duração máxima de 60 segundos por gravação).",
    purpose: "Captar sua pergunta por voz com clareza.",
    whenToUse: "Sempre que quiser ditar uma mensagem no chat.",
    prerequisites: "Modo de voz selecionado e microfone permitido no navegador.",
    steps: [
      "Clique no ícone de microfone.",
      "Aguarde o indicador de gravação aparecer e fale sua pergunta com calma.",
    ],
    howToVerify: "Você verá o indicador visual de que o áudio está sendo gravado ou transcrito.",
    commonIssues: [
      {
        problem: "Falei por mais de 1 minuto e parou.",
        solution: "Por limite técnico de envio, cada gravação de áudio tem duração máxima de 60 segundos.",
      },
    ],
    importantTip: "Fale frases objetivas para facilitar o reconhecimento exato das palavras.",
    keywords: ["iniciar gravacao", "gravar audio", "falar com ia"],
    relatedSlugs: ["como-parar-de-falar-voz", "como-revisar-o-texto-reconhecido"],
    sortOrder: 4,
  }),
  makeHelpArticle({
    slug: "como-parar-de-falar-voz",
    categorySlug: "assistente-voz",
    title: "Como parar de falar?",
    quickAnswer:
      "Clique novamente no botão do microfone (parar gravação) assim que terminar sua frase. O sistema finalizará a gravação e transformará sua fala em texto.",
    purpose: "Encerrar a captação no momento exato em que você terminou a pergunta.",
    whenToUse: "Logo após terminar de ditar sua mensagem.",
    prerequisites: "Gravação de voz em andamento.",
    steps: [
      "Termine de falar sua frase.",
      "Clique novamente no botão do microfone para encerrar a gravação.",
      "Aguarde alguns instantes para o texto aparecer na caixa de mensagem.",
    ],
    howToVerify: "O indicador de gravação desliga e o texto reconhecido aparece no campo de digitação.",
    commonIssues: [
      {
        problem: "Demorou um pouco para aparecer o texto.",
        solution: "Quando o áudio é enviado para transcrição, pode levar alguns segundos dependendo da sua internet.",
      },
    ],
    importantTip: "Respire um segundo antes de clicar em parar para não cortar a última palavra.",
    keywords: ["parar de falar", "parar gravacao", "encerrar audio"],
    relatedSlugs: ["como-iniciar-uma-gravacao-voz", "como-revisar-o-texto-reconhecido"],
    sortOrder: 5,
  }),
  makeHelpArticle({
    slug: "como-revisar-o-texto-reconhecido",
    categorySlug: "assistente-voz",
    title: "Como revisar o texto reconhecido?",
    quickAnswer:
      "Após parar a gravação, o texto transcrito aparece no campo de mensagem antes de ser enviado (ou para conferência), permitindo ler tudo antes de confirmar o envio.",
    purpose: "Garantir que o sistema entendeu exatamente o que você quis dizer.",
    whenToUse: "Logo após terminar uma gravação de voz.",
    prerequisites: "Áudio gravado e transcrito.",
    steps: [
      "Olhe para a caixa de texto do chat onde o texto reconhecido foi inserido.",
      "Leia a frase com atenção para ver se nomes e códigos estão certos.",
      "Se estiver tudo certo, envie a mensagem.",
    ],
    howToVerify: "Você vê exatamente o texto que será enviado para a IA.",
    commonIssues: [
      {
        problem: "Um código técnico (ex: SRV-01) foi escrito por extenso.",
        solution: "Basta clicar no campo de texto e corrigir antes de enviar.",
      },
    ],
    importantTip: "Sempre dê uma olhada rápida em nomes próprios e códigos antes de enviar.",
    keywords: ["revisar texto", "transcricao", "conferir voz"],
    relatedSlugs: ["como-corrigir-uma-palavra-reconhecida-incorretamente", "como-parar-de-falar-voz"],
    sortOrder: 6,
  }),
  makeHelpArticle({
    slug: "como-corrigir-uma-palavra-reconhecida-incorretamente",
    categorySlug: "assistente-voz",
    title: "Como corrigir uma palavra reconhecida incorretamente?",
    quickAnswer:
      "Clique normalmente dentro da caixa de texto onde apareceu a frase transcrita, apague ou edite a palavra errada pelo teclado e só depois clique para enviar.",
    purpose: "Evitar que erros de digitação por voz gerem respostas erradas.",
    whenToUse: "Sempre que o microfone trocar alguma palavra.",
    prerequisites: "Texto reconhecido exibido na caixa de mensagem.",
    steps: [
      "Clique na palavra errada dentro da caixa de mensagem.",
      "Corrija usando o teclado.",
      "Clique para enviar a pergunta corrigida.",
    ],
    howToVerify: "A mensagem enviada no chat aparecerá já com a correção feita.",
    commonIssues: [
      {
        problem: "O reconhecimento errou muitas palavras seguidas.",
        solution: "Tente falar mais devagar, mais perto do microfone, ou use o teclado se o ambiente estiver barulhento.",
      },
    ],
    importantTip: "Você pode misturar voz e teclado livremente na mesma mensagem.",
    keywords: ["corrigir palavra", "erro reconhecimento", "editar transcricao"],
    relatedSlugs: ["como-revisar-o-texto-reconhecido", "posso-continuar-utilizando-o-chat-por-texto"],
    sortOrder: 7,
  }),
  makeHelpArticle({
    slug: "como-ouvir-a-resposta-da-ia",
    categorySlug: "assistente-voz",
    title: "Como ouvir a resposta da IA?",
    quickAnswer:
      "Selecione o modo 'Voz e texto' ou 'Conversa por voz' nos controles do Assistente de IA (ou clique no botão de ouvir/reproduzir junto à resposta). Você também pode escolher a voz e ajustar o volume.",
    purpose: "Permitir que você ouça as respostas em voz alta usando o áudio do navegador.",
    whenToUse: "Quando preferir escutar a explicação sem ler textos longos na tela.",
    prerequisites: "Alto-falante ou fone de ouvido ligado e modo com voz habilitado.",
    steps: [
      "No Assistente de IA, escolha o modo 'Voz e texto' ou 'Conversa por voz'.",
      "Envie sua pergunta e aguarde a resposta.",
      "A leitura em voz alta iniciará automaticamente (ou clique no botão de leitura/áudio da mensagem).",
    ],
    howToVerify: "Você ouvirá a voz do navegador lendo a resposta e verá os controles de pausar/parar ativos.",
    commonIssues: [
      {
        problem: "A IA respondeu em texto, mas não saiu som.",
        solution: "Confira se o volume do computador/celular não está no mudo e se o modo de voz não está em 'Somente texto' ou 'Entrada por voz'.",
      },
    ],
    importantTip: "Nos ajustes de voz você pode escolher entre as vozes disponíveis no seu navegador e regular o volume.",
    keywords: ["ouvir resposta", "leitura em voz alta", "tts"],
    relatedSlugs: ["como-pausar-a-leitura-voz", "como-interromper-a-leitura-voz"],
    sortOrder: 8,
  }),
  makeHelpArticle({
    slug: "como-pausar-a-leitura-voz",
    categorySlug: "assistente-voz",
    title: "Como pausar a leitura?",
    quickAnswer:
      "Enquanto a IA estiver lendo uma resposta em voz alta, clique no botão 'Pausar' nos controles de áudio para interromper temporariamente e depois continuar de onde parou.",
    purpose: "Permitir atender uma ligação ou anotar algo sem perder o ponto da leitura.",
    whenToUse: "Quando precisar dar uma pausa rápida no meio da fala da IA.",
    prerequisites: "Leitura em voz alta em andamento.",
    steps: [
      "Localize os controles de leitura de voz no Assistente de IA.",
      "Clique no botão de pausar.",
      "Quando quiser continuar ouvindo, clique para retomar.",
    ],
    howToVerify: "O áudio para imediatamente e continua do mesmo ponto ao retomar.",
    commonIssues: [
      {
        problem: "O botão de pausar não funcionou em um navegador antigo.",
        solution: "Use o botão de parar para interromper o áudio completamente se necessário.",
      },
    ],
    importantTip: "Você pode ajustar o volume a qualquer momento durante o uso.",
    keywords: ["pausar leitura", "pausar voz", "retomar audio"],
    relatedSlugs: ["como-interromper-a-leitura-voz", "como-ouvir-a-resposta-da-ia"],
    sortOrder: 9,
  }),
  makeHelpArticle({
    slug: "como-interromper-a-leitura-voz",
    categorySlug: "assistente-voz",
    title: "Como interromper a leitura?",
    quickAnswer:
      "Clique no botão 'Parar' nos controles de voz (ou mude para o modo 'Somente texto') para encerrar imediatamente a leitura em voz alta.",
    purpose: "Silenciar a leitura na hora quando você já leu o que precisava na tela.",
    whenToUse: "Quando quiser parar a fala da IA imediatamente.",
    prerequisites: "Leitura de voz ativa.",
    steps: [
      "Clique no botão de parar leitura nos controles de áudio do chat.",
    ],
    howToVerify: "O som cessa na hora.",
    commonIssues: [
      {
        problem: "Quero desativar a leitura automática para todas as próximas respostas.",
        solution: "Troque o modo de voz para 'Somente texto' ou 'Entrada por voz'.",
      },
    ],
    importantTip: "Você também pode parar a leitura antes de iniciar uma nova gravação de pergunta.",
    keywords: ["interromper leitura", "parar voz", "silenciar ia"],
    relatedSlugs: ["como-pausar-a-leitura-voz", "posso-continuar-utilizando-o-chat-por-texto"],
    sortOrder: 10,
  }),
  makeHelpArticle({
    slug: "o-que-fazer-quando-o-microfone-nao-funciona",
    categorySlug: "assistente-voz",
    title: "O que fazer quando o microfone não funciona?",
    quickAnswer:
      "Verifique a permissão do microfone no cadeado do navegador, confirme se o microfone está conectado e sem mudo no sistema, e lembre-se de que você sempre pode digitar normalmente no chat.",
    purpose: "Resolver rápido problemas comuns de áudio sem travar seu trabalho.",
    whenToUse: "Se clicar no microfone e nada acontecer ou aparecer mensagem de erro.",
    prerequisites: "Nenhum.",
    steps: [
      "Clique no ícone de cadeado na barra de endereço do navegador e confira se o Microfone está como 'Permitir'.",
      "Teste se o microfone funciona em outro aplicativo ou se há botão físico de mudo no fone/notebook.",
      "Recarregue a página e tente novamente.",
      "Se continuar sem funcionar, digite sua pergunta normalmente na caixa de texto.",
    ],
    howToVerify: "Após liberar a permissão e selecionar o microfone certo, o indicador de gravação responderá à sua voz.",
    commonIssues: [
      {
        problem: "Meu navegador não tem suporte ao recurso de voz.",
        solution: "Use versões atualizadas do Google Chrome, Microsoft Edge ou Safari, ou utilize o chat por texto.",
      },
    ],
    importantTip: "O chat por texto funciona exatamente igual mesmo sem microfone.",
    keywords: ["microfone nao funciona", "erro audio", "sem som"],
    relatedSlugs: ["como-permitir-uso-do-microfone-no-navegador", "posso-continuar-utilizando-o-chat-por-texto"],
    sortOrder: 11,
  }),
  makeHelpArticle({
    slug: "posso-continuar-utilizando-o-chat-por-texto",
    categorySlug: "assistente-voz",
    title: "Posso continuar utilizando o chat por texto?",
    quickAnswer:
      "Sim! A qualquer momento você pode digitar no campo de mensagem ou selecionar o modo 'Somente texto' — voz e texto funcionam juntos na mesma conversa.",
    purpose: "Dar liberdade para escolher o jeito mais confortável conforme o ambiente.",
    whenToUse: "Em escritórios compartilhados, reuniões ou quando não quiser usar o microfone.",
    prerequisites: "Nenhum.",
    steps: [
      "Basta clicar na caixa de texto e digitar normalmente, mesmo que o modo de voz esteja ligado.",
      "Se preferir não ouvir áudio nenhum, selecione o modo 'Somente texto'.",
    ],
    howToVerify: "O histórico mantém todas as mensagens juntas, tenham sido enviadas por texto ou por voz.",
    commonIssues: [
      {
        problem: "Mudei para texto, mas a IA ainda falou.",
        solution: "Verifique se o modo selecionado foi mesmo alterado para 'Somente texto'.",
      },
    ],
    importantTip: "Em locais públicos ou silenciosos, o modo 'Somente texto' é a melhor escolha.",
    keywords: ["chat por texto", "somente texto", "alternar voz texto"],
    relatedSlugs: ["como-conversar-com-a-ia-por-voz", "como-interromper-a-leitura-voz"],
    sortOrder: 12,
  }),

  // =========================================================================
  // 5.17 AUDIT & SECURITY — AUDITORIA E SEGURANÇA (15 artigos)
  // =========================================================================
  makeHelpArticle({
    slug: "para-que-serve-a-auditoria",
    categorySlug: "auditoria-seguranca",
    title: "Para que serve a auditoria?",
    quickAnswer:
      "A auditoria registra automaticamente as ações importantes feitas na plataforma (quem fez, o que fez e quando fez), garantindo transparência, segurança e conformidade.",
    purpose: "Permitir rastrear alterações importantes e investigar incidentes de segurança.",
    whenToUse: "Para conferir mudanças de permissões, configurações, convites ou alterações em registros.",
    prerequisites: "Permissão `audit:read`.",
    steps: [
      "Acesse 'Configurações' no menu lateral e clique na aba 'Segurança & Auditoria'.",
      "Você também pode ver atividades recentes no Dashboard ('Visão geral') e históricos específicos em CMDB e Ativos.",
    ],
    howToVerify: "A trilha de auditoria exibe os eventos em ordem do mais recente para o mais antigo.",
    commonIssues: [
      {
        problem: "Alguém pode apagar registros da auditoria?",
        solution: "Não. Os registros de auditoria são preservados (somente leitura e adição) para manter a integridade.",
      },
    ],
    importantTip: "A auditoria protege tanto a empresa quanto os próprios usuários ao comprovar quem executou cada ação.",
    keywords: ["auditoria", "para que serve auditoria", "seguranca"],
    relatedSlugs: ["o-que-e-um-registro-de-auditoria", "como-consultar-atividades-realizadas"],
    sortOrder: 1,
  }),
  makeHelpArticle({
    slug: "o-que-e-um-registro-de-auditoria",
    categorySlug: "auditoria-seguranca",
    title: "O que é um registro de auditoria?",
    quickAnswer:
      "É uma anotação automática e permanente de uma ação feita no sistema, contendo data, hora, usuário responsável, tipo de ação e descrição do que aconteceu.",
    purpose: "Explicar o que aparece em cada linha da trilha de auditoria.",
    whenToUse: "Ao ler a aba 'Segurança & Auditoria' ou o painel de atividades do Dashboard.",
    prerequisites: "Nenhum.",
    steps: [
      "Cada linha mostra: qual ação ocorreu (ex: convite criado, papel alterado, item atualizado), quem executou e quando.",
    ],
    howToVerify: "Os registros aparecem listados cronologicamente.",
    commonIssues: [
      {
        problem: "Aparecem siglas como SEC_, AI_, AGENT_ ou PLATFORM_.",
        solution: "São prefixos que ajudam a filtrar eventos de Segurança, Inteligência Artificial, Agentes ou Plataforma.",
      },
    ],
    importantTip: "Registros de auditoria não podem ser editados depois de gravados.",
    keywords: ["registro de auditoria", "log auditoria", "o que e"],
    relatedSlugs: ["para-que-serve-a-auditoria", "como-consultar-eventos-de-seguranca"],
    sortOrder: 2,
  }),
  makeHelpArticle({
    slug: "como-consultar-atividades-realizadas",
    categorySlug: "auditoria-seguranca",
    title: "Como consultar atividades realizadas?",
    quickAnswer:
      "Vá em 'Configurações' -> aba 'Segurança & Auditoria' para consultar a trilha completa, ou veja o resumo recente no cartão de Auditoria do Dashboard ('Visão geral').",
    purpose: "Acompanhar o que foi feito na organização.",
    whenToUse: "Sempre que precisar conferir ações administrativas ou operacionais.",
    prerequisites: "Permissão `audit:read`.",
    steps: [
      "Clique em 'Configurações' no menu lateral.",
      "Abra a aba 'Segurança & Auditoria'.",
      "Use a busca e os filtros de categoria e dias para localizar as atividades.",
    ],
    howToVerify: "A tabela exibirá as atividades correspondentes aos filtros.",
    commonIssues: [
      {
        problem: "Não vejo a aba 'Segurança & Auditoria'.",
        solution: "Apenas perfis com permissão `audit:read` (como Proprietário, Administrador e Gerente) têm acesso.",
      },
    ],
    importantTip: "Para ver o histórico de um equipamento específico, abra o próprio item na CMDB ou em Ativos.",
    keywords: ["consultar atividades", "ver auditoria", "trilha auditoria"],
    relatedSlugs: ["como-localizar-uma-alteracao", "como-filtrar-registros-por-data"],
    sortOrder: 3,
  }),
  makeHelpArticle({
    slug: "como-localizar-uma-alteracao",
    categorySlug: "auditoria-seguranca",
    title: "Como localizar uma alteração?",
    quickAnswer:
      "Na aba 'Segurança & Auditoria' em 'Configurações', digite palavras-chave da ação ou descrição na caixa de busca (ou abra o histórico dentro do item na CMDB/Ativos).",
    purpose: "Encontrar rapidamente quando e por que algo mudou.",
    whenToUse: "Quando notar uma configuração ou registro diferente do esperado.",
    prerequisites: "Permissão `audit:read`.",
    steps: [
      "Acesse 'Configurações' -> 'Segurança & Auditoria'.",
      "Digite na busca o termo relacionado (ex: 'role', 'invite', 'SLA' ou o nome do item).",
      "Ajuste o filtro de dias se a mudança for mais antiga.",
    ],
    howToVerify: "A lista filtrada mostrará os eventos ligados àquela alteração.",
    commonIssues: [
      {
        problem: "Não apareceu na busca.",
        solution: "Amplie o filtro de dias (período) ou pesquise por outro termo mais curto.",
      },
    ],
    importantTip: "Combinar o filtro de categoria com a busca por texto agiliza muito a pesquisa.",
    keywords: ["localizar alteracao", "buscar auditoria", "quem mudou"],
    relatedSlugs: ["como-identificar-quem-realizou-uma-acao", "como-consultar-atividades-realizadas"],
    sortOrder: 4,
  }),
  makeHelpArticle({
    slug: "como-identificar-quem-realizou-uma-acao",
    categorySlug: "auditoria-seguranca",
    title: "Como identificar quem realizou uma ação?",
    quickAnswer:
      "Cada evento na trilha de auditoria (em 'Configurações' -> 'Segurança & Auditoria' e nos históricos da CMDB/Ativos) mostra o nome ou identificação do usuário que executou a ação.",
    purpose: "Garantir responsabilização clara e tirar dúvidas diretamente com quem fez a alteração.",
    whenToUse: "Quando precisar saber qual membro realizou uma operação.",
    prerequisites: "Permissão `audit:read`.",
    steps: [
      "Localize o evento na aba 'Segurança & Auditoria' (ou no histórico do item).",
      "Veja a coluna/campo do autor da ação.",
    ],
    howToVerify: "O responsável pela ação aparece claramente identificado no registro.",
    commonIssues: [
      {
        problem: "Aparece como ação do sistema ou agente.",
        solution: "Coletas automáticas do Agente de Inventário ou rotinas do sistema são identificadas como tal.",
      },
    ],
    importantTip: "Nunca compartilhe sua conta com colegas: tudo que for feito nela ficará registrado no seu nome.",
    keywords: ["quem realizou", "autor acao", "responsavel auditoria"],
    relatedSlugs: ["por-que-nao-devo-compartilhar-minha-senha", "como-pesquisar-por-usuario-auditoria"],
    sortOrder: 5,
  }),
  makeHelpArticle({
    slug: "como-consultar-eventos-de-seguranca",
    categorySlug: "auditoria-seguranca",
    title: "Como consultar eventos de segurança?",
    quickAnswer:
      "Na aba 'Segurança & Auditoria' em 'Configurações', selecione o filtro de categoria `SEC_` (Segurança) para listar apenas eventos ligados a acessos, permissões e segurança.",
    purpose: "Monitorar alterações sensíveis como troca de papéis, convites, bloqueios e alertas.",
    whenToUse: "Em revisões periódicas de segurança ou após suspeita de acesso indevido.",
    prerequisites: "Permissão `audit:read`.",
    steps: [
      "Acesse 'Configurações' -> aba 'Segurança & Auditoria'.",
      "No filtro de categoria, escolha `SEC_` (Segurança).",
      "Analise os eventos listados no período selecionado.",
    ],
    howToVerify: "Apenas eventos de segurança serão exibidos.",
    commonIssues: [
      {
        problem: "Não apareceram eventos recentes.",
        solution: "Isso significa que não houve eventos da categoria no intervalo de dias selecionado; amplie o período se quiser verificar mais para trás.",
      },
    ],
    importantTip: "Verifique regularmente se houve alterações de papéis administrativos inesperadas.",
    keywords: ["eventos de seguranca", "sec_", "monitorar seguranca"],
    relatedSlugs: ["como-identificar-uma-atividade-suspeita", "como-filtrar-registros-por-data"],
    sortOrder: 6,
  }),
  makeHelpArticle({
    slug: "como-filtrar-registros-por-data",
    categorySlug: "auditoria-seguranca",
    title: "Como filtrar registros por data?",
    quickAnswer:
      "Na aba 'Segurança & Auditoria' em 'Configurações', utilize o seletor de período em dias (auditFilterDays) para escolher quantos dias recentes deseja visualizar.",
    purpose: "Focar na janela de tempo em que algo aconteceu.",
    whenToUse: "Ao investigar um evento de hoje, da última semana ou do último mês.",
    prerequisites: "Permissão `audit:read`.",
    steps: [
      "Abra 'Configurações' -> 'Segurança & Auditoria'.",
      "Selecione o intervalo de dias desejado no filtro de período.",
    ],
    howToVerify: "A tabela atualiza exibindo apenas eventos dentro daquele número de dias.",
    commonIssues: [
      {
        problem: "Preciso de um evento de vários meses atrás.",
        solution: "Selecione o maior intervalo disponível no filtro.",
      },
    ],
    importantTip: "Combine o filtro de dias com a busca por texto para achar eventos específicos rápido.",
    keywords: ["filtrar por data", "periodo auditoria", "dias auditoria"],
    relatedSlugs: ["como-consultar-atividades-realizadas", "como-pesquisar-por-usuario-auditoria"],
    sortOrder: 7,
  }),
  makeHelpArticle({
    slug: "como-pesquisar-por-usuario-auditoria",
    categorySlug: "auditoria-seguranca",
    title: "Como pesquisar por usuário?",
    quickAnswer:
      "Na caixa de pesquisa da aba 'Segurança & Auditoria' (em 'Configurações'), digite o nome ou parte da descrição ligada ao usuário para filtrar os registros relacionados.",
    purpose: "Verificar todas as ações associadas a um colaborador específico.",
    whenToUse: "Em auditorias de acesso ou desligamentos.",
    prerequisites: "Permissão `audit:read`.",
    steps: [
      "Acesse 'Configurações' -> 'Segurança & Auditoria'.",
      "Digite o nome ou e-mail do usuário no campo de busca.",
      "Observe os registros retornados.",
    ],
    howToVerify: "A listagem exibe os eventos correspondentes.",
    commonIssues: [
      {
        problem: "Não encontrei ações de um usuário novo.",
        solution: "Se ele acabou de entrar e só leu telas, pode não haver eventos administrativos gravados ainda.",
      },
    ],
    importantTip: "Você também pode abrir os detalhes de um usuário em 'Usuários' para ver a situação do vínculo dele.",
    keywords: ["pesquisar por usuario", "auditoria usuario"],
    relatedSlugs: ["como-identificar-quem-realizou-uma-acao", "como-identificar-uma-atividade-suspeita"],
    sortOrder: 8,
  }),
  makeHelpArticle({
    slug: "como-identificar-uma-atividade-suspeita",
    categorySlug: "auditoria-seguranca",
    title: "Como identificar uma atividade suspeita?",
    quickAnswer:
      "Fique atento a ações fora do comum: convites para pessoas desconhecidas, mudanças inesperadas de perfil para Administrador/Proprietário, geração de chaves de API não combinadas ou revogações incomuns.",
    purpose: "Detectar sinais precoces de uso indevido da conta ou invasão.",
    whenToUse: "Ao revisar a aba 'Segurança & Auditoria' ou notificações de equipe.",
    prerequisites: "Permissão `audit:read`.",
    steps: [
      "Acesse 'Configurações' -> 'Segurança & Auditoria' e filtre por `SEC_`.",
      "Procure alterações de papéis, novos convites ou chaves de integração que ninguém da equipe solicitou.",
      "Se encontrar algo estranho, suspenda imediatamente o usuário envolvido (se for membro) e troque as senhas.",
    ],
    howToVerify: "Confirmando com os colegas que ninguém solicitou aquela ação, trate como incidente de segurança.",
    commonIssues: [
      {
        problem: "Um colega fez a ação e esqueceu de avisar.",
        solution: "Sempre confirme com o autor registrado antes de concluir que foi invasão.",
      },
    ],
    importantTip: "Revisar os logs de segurança semanalmente ajuda a manter a organização protegida.",
    keywords: ["atividade suspeita", "invasao", "alerta seguranca"],
    relatedSlugs: ["como-comunicar-um-possivel-problema-de-seguranca", "como-proteger-minha-conta"],
    sortOrder: 9,
  }),
  makeHelpArticle({
    slug: "o-que-fazer-se-visualizar-dados-de-outra-organizacao",
    categorySlug: "auditoria-seguranca",
    title: "O que fazer se eu visualizar informações que não pertencem à minha organização?",
    quickAnswer:
      "Se você visualizar informações que parecem pertencer a outra organização, não continue consultando nem alterando esses dados. Avise imediatamente o administrador ou responsável pela segurança.",
    purpose: "Proteger a confidencialidade e o isolamento Multi-Tenant em qualquer situação inesperada.",
    whenToUse: "Caso em algum momento apareçam dados que você não reconhece como sendo da sua empresa.",
    prerequisites: "Nenhum.",
    steps: [
      "Primeiro, confira o seletor de organização na barra superior: você pode ter trocado para outra organização à qual também tem acesso.",
      "Se você pertence a apenas uma organização (ou confirmou que está na organização certa) e mesmo assim vê dados estranhos: pare imediatamente de navegar ou editar esses registros.",
      "Anote em qual tela estava e avise imediatamente o Administrador da organização ou o responsável pela segurança.",
    ],
    howToVerify: "O administrador ou equipe de segurança investigará o caso com prioridade máxima.",
    commonIssues: [
      {
        problem: "Troquei de empresa sem perceber no seletor do topo.",
        solution: "Basta clicar no seletor da barra superior e voltar para a sua empresa.",
      },
    ],
    importantTip:
      "Se você visualizar informações que parecem pertencer a outra organização, não continue consultando nem alterando esses dados. Avise imediatamente o administrador ou responsável pela segurança.",
    keywords: ["outra organizacao", "vazamento", "dados estranhos", "multi-tenant"],
    relatedSlugs: ["como-funciona-a-separacao-de-dados-entre-organizacoes", "como-comunicar-um-possivel-problema-de-seguranca"],
    sortOrder: 10,
  }),
  makeHelpArticle({
    slug: "como-comunicar-um-possivel-problema-de-seguranca",
    categorySlug: "auditoria-seguranca",
    title: "Como comunicar um possível problema de segurança?",
    quickAnswer:
      "Pare a ação imediatamente, não compartilhe prints com senhas ou dados sensíveis em canais públicos e avise diretamente o Administrador da organização ou o responsável de segurança da empresa.",
    purpose: "Garantir resposta rápida e discreta diante de qualquer suspeita.",
    whenToUse: "Ao suspeitar de senha vazada, acesso indevido, código exposto ou dado de outra organização.",
    prerequisites: "Nenhum.",
    steps: [
      "Anote o horário, a tela acessada e o que aconteceu.",
      "Entre em contato diretamente por canal privado/corporativo com o Administrador ou responsável pela segurança.",
      "Se envolver sua própria conta, redefina sua senha imediatamente pelo fluxo 'Esqueci minha senha'.",
    ],
    howToVerify: "O responsável confirmará o recebimento e tomará medidas (como suspender acessos, revogar chaves ou revisar auditoria).",
    commonIssues: [
      {
        problem: "Fiquei com vergonha de avisar que cliquei ou enviei algo errado.",
        solution: "Avisar rápido reduz muito qualquer risco; segurança é trabalho em equipe.",
      },
    ],
    importantTip: "Quanto mais cedo um problema de segurança é comunicado, menor é o impacto.",
    keywords: ["comunicar problema seguranca", "reportar seguranca", "incidente seguranca"],
    relatedSlugs: ["o-que-fazer-se-visualizar-dados-de-outra-organizacao", "como-identificar-uma-atividade-suspeita"],
    sortOrder: 11,
  }),
  makeHelpArticle({
    slug: "por-que-nao-devo-compartilhar-minha-senha",
    categorySlug: "auditoria-seguranca",
    title: "Por que não devo compartilhar minha senha?",
    quickAnswer:
      "Porque sua senha identifica você pessoalmente. Se outra pessoa usar sua conta, todas as ações e alterações ficarão registradas no seu nome na auditoria e aumentam o risco de acesso indevido.",
    purpose: "Conscientizar sobre o uso individual de contas.",
    whenToUse: "Sempre que alguém pedir seu login emprestado.",
    prerequisites: "Nenhum.",
    steps: [
      "Cada colaborador deve ter o próprio convite e a própria conta.",
      "Se um colega precisa acessar um módulo, peça ao administrador para convidá-lo.",
    ],
    howToVerify: "Na aba 'Membros' de 'Usuários', cada pessoa tem seu próprio cadastro.",
    commonIssues: [
      {
        problem: "Um colega precisa fazer algo urgente e não tem acesso.",
        solution: "Não empreste sua senha; peça a um Administrador para enviar o convite ou executar a tarefa.",
      },
    ],
    importantTip: "Nenhum administrador ou suporte legítimo jamais pedirá a sua senha.",
    keywords: ["compartilhar senha", "emprestar login", "conta individual"],
    relatedSlugs: ["como-proteger-minha-conta", "como-identificar-quem-realizou-uma-acao"],
    sortOrder: 12,
  }),
  makeHelpArticle({
    slug: "como-proteger-minha-conta",
    categorySlug: "auditoria-seguranca",
    title: "Como proteger minha conta?",
    quickAnswer:
      "Use uma senha forte e exclusiva (mínimo 8 caracteres), nunca compartilhe sua senha, evite marcar 'Manter sessão conectada' em PCs compartilhados e sempre clique em 'Sair da plataforma' ao terminar.",
    purpose: "Ensinar hábitos simples que protegem seu acesso no dia a dia.",
    whenToUse: "No uso diário do Pandora Enterprise.",
    prerequisites: "Nenhum.",
    steps: [
      "Crie uma senha única que você não usa em redes sociais ou outros sites.",
      "Bloqueie a tela do seu computador sempre que se levantar da mesa.",
      "Em computadores compartilhados, desmarque 'Manter sessão conectada neste navegador' e faça logout ao sair.",
      "Se suspeitar que alguém descobriu sua senha, troque imediatamente em 'Esqueci minha senha'.",
    ],
    howToVerify: "Sua conta permanece segura e exclusiva para você.",
    commonIssues: [
      {
        problem: "Uso a mesma senha do e-mail pessoal.",
        solution: "Troque para uma senha diferente o quanto antes usando 'Esqueci minha senha'.",
      },
    ],
    importantTip: "Tratar a senha com cuidado protege todos os dados da empresa que você acessa.",
    keywords: ["proteger conta", "senha forte", "boas praticas conta"],
    relatedSlugs: ["por-que-nao-devo-compartilhar-minha-senha", "como-sair-do-sistema-com-seguranca"],
    sortOrder: 13,
  }),
  makeHelpArticle({
    slug: "por-que-nao-devo-compartilhar-codigos-de-ativacao",
    categorySlug: "auditoria-seguranca",
    title: "Por que não devo compartilhar códigos de ativação?",
    quickAnswer:
      "Porque qualquer pessoa com um código de ativação válido pode conectar um computador desconhecido à sua organização e enviar dados falsos de inventário.",
    purpose: "Proteger a entrada de equipamentos no Agente de Inventário.",
    whenToUse: "Ao gerar ou manusear códigos de ativação de agentes.",
    prerequisites: "Nenhum.",
    steps: [
      "Entregue o código de ativação apenas ao técnico que vai instalar o agente naquele momento.",
      "Defina sempre validade curta e limite exato de usos.",
    ],
    howToVerify: "Apenas os computadores autorizados aparecem na aba 'Computadores'.",
    commonIssues: [
      {
        problem: "Enviei o código no grupo errado.",
        solution: "Revogue o código imediatamente na aba 'Ativação' de 'Agente de Inventário' e gere um novo.",
      },
    ],
    importantTip: "Código de ativação é credencial de acesso da máquina à sua empresa — proteja como uma senha.",
    keywords: ["compartilhar codigo ativacao", "seguranca agente"],
    relatedSlugs: ["como-proteger-o-codigo-de-ativacao", "o-que-e-um-codigo-de-ativacao"],
    sortOrder: 14,
  }),
  makeHelpArticle({
    slug: "como-funciona-a-separacao-de-dados-entre-organizacoes",
    categorySlug: "auditoria-seguranca",
    title: "Como funciona a separação de dados entre organizações?",
    quickAnswer:
      "Cada organização tem seus próprios dados isolados diretamente no banco de dados (arquitetura Multi-Tenant com políticas de segurança RLS). Um usuário vê somente as informações das organizações às quais pertence.",
    purpose: "Explicar em linguagem simples como a plataforma garante privacidade entre empresas.",
    whenToUse: "Quando gestores ou clientes perguntarem se uma empresa pode ver dados de outra.",
    prerequisites: "Nenhum.",
    steps: [
      "Ao fazer login, o servidor verifica sua identidade e quais organizações você está autorizado a acessar.",
      "Todas as telas, buscas, relatórios e o Assistente de IA consultam apenas os dados da organização ativa.",
      "A própria camada do banco de dados (RLS) bloqueia qualquer leitura cruzada entre organizações.",
    ],
    howToVerify: "Ao trocar de organização na barra superior, toda a tela passa a mostrar somente os registros da organização escolhida.",
    commonIssues: [
      {
        problem: "E esta Central de Ajuda?",
        solution:
          "Os artigos globais de orientação da plataforma são compartilhados para ajudar todos os usuários; já eventuais artigos internos específicos de uma empresa respeitam o isolamento daquela organização.",
      },
    ],
    importantTip: "Essa separação é validada no servidor e no banco de dados, nunca apenas no navegador.",
    keywords: ["separacao de dados", "multi-tenant", "rls", "isolamento"],
    relatedSlugs: ["o-que-e-uma-organizacao-no-pandora", "o-que-fazer-se-visualizar-dados-de-outra-organizacao"],
    sortOrder: 15,
  }),

  // =========================================================================
  // 5.18 ADMINISTRAÇÃO GLOBAL — PLATFORM OWNER (12 artigos)
  // =========================================================================
  makeHelpArticle({
    slug: "o-que-e-platform-owner",
    categorySlug: "administracao-global",
    title: "O que é o Platform Owner?",
    quickAnswer:
      "Platform Owner é o responsável global por toda a plataforma Pandora Enterprise, com acesso às configurações globais, provedores de IA, limites gerais e gestão global de organizações.",
    purpose: "Explicar o papel do administrador global sem confundir com os papéis internos de cada empresa.",
    whenToUse: "Ao ver o selo 'Platform Owner' no perfil ou ler sobre administração global.",
    prerequisites: "Nenhum.",
    steps: [
      "O Platform Owner administra o ambiente global da plataforma.",
      "Usuários comuns não devem tentar criar ou modificar contas globais.",
    ],
    howToVerify: "Quando um usuário é Platform Owner, aparece a indicação 'Platform Owner (Global)' no menu do perfil.",
    commonIssues: [
      {
        problem: "Sou Proprietário da minha empresa; isso me torna Platform Owner?",
        solution: "Não. Proprietário (Owner) é o nível máximo dentro da sua organização; Platform Owner é o nível global da plataforma inteira.",
      },
    ],
    importantTip: "Apenas a pessoa responsável pela administração global da plataforma deve possuir acesso de Platform Owner.",
    keywords: ["platform owner", "administrador global", "o que e platform owner"],
    relatedSlugs: ["diferenca-entre-platform-owner-e-proprietario", "quem-pode-administrar-a-plataforma-globalmente"],
    sortOrder: 1,
  }),
  makeHelpArticle({
    slug: "diferenca-entre-platform-owner-e-proprietario",
    categorySlug: "administracao-global",
    title: "Qual a diferença entre Platform Owner e proprietário de uma organização?",
    quickAnswer:
      "O Proprietário (Owner) manda apenas dentro da sua própria organização (usuários, dados, configurações da empresa). O Platform Owner gerencia a plataforma inteira, incluindo configurações globais, organizações e provedores globais de IA.",
    purpose: "Evitar confusão entre o dono de uma empresa cliente e o administrador global do sistema.",
    whenToUse: "Ao definir responsabilidades de governança.",
    prerequisites: "Nenhum.",
    steps: [
      "Proprietário da Organização: administra membros, convites, SLA, aparência e dados da sua empresa.",
      "Platform Owner: administra configurações globais da plataforma, criação/status de organizações e provedores/limites globais de IA.",
    ],
    howToVerify: "No menu do perfil, aparecem separados o papel na organização ativa e a indicação de Platform Owner (quando aplicável).",
    commonIssues: [
      {
        problem: "Como Proprietário de organização, não consigo editar a aba 'Geral (Global)' em Configurações.",
        solution: "Isso é esperado: a aba 'Geral (Global)' é exclusiva do administrador global (Platform Owner).",
      },
    ],
    importantTip: "Essa divisão garante autonomia para cada empresa sem expor ajustes globais do sistema.",
    keywords: ["diferenca platform owner e proprietario", "owner vs platform owner"],
    relatedSlugs: ["o-que-e-platform-owner", "qual-a-diferenca-entre-proprietario-administrador-e-tecnico"],
    sortOrder: 2,
  }),
  makeHelpArticle({
    slug: "quem-pode-administrar-a-plataforma-globalmente",
    categorySlug: "administracao-global",
    title: "Quem pode administrar a plataforma globalmente?",
    quickAnswer:
      "Exclusivamente contas configuradas como administrador global (Platform Owner) durante a configuração inicial ou governança segura da plataforma.",
    purpose: "Garantir que configurações críticas não fiquem acessíveis a usuários comuns.",
    whenToUse: "Para esclarecer quem tem autoridade sobre ajustes globais.",
    prerequisites: "Nenhum.",
    steps: [
      "Apenas o Platform Owner possui permissão para alterar parâmetros na aba 'Geral (Global)' e gerenciar configurações globais de IA.",
      "Usuários comuns e administradores de organização não criam nem editam contas globais.",
    ],
    howToVerify: "As opções globais ficam restritas ou somente leitura para quem não é Platform Owner.",
    commonIssues: [
      {
        problem: "Preciso de um ajuste global na plataforma.",
        solution: "Entre em contato com o responsável global pela plataforma.",
      },
    ],
    importantTip: "Mantenha o número de contas globais estritamente controlado.",
    keywords: ["quem pode administrar globalmente", "acesso global"],
    relatedSlugs: ["o-que-e-platform-owner", "como-proteger-a-conta-de-administrador-global"],
    sortOrder: 3,
  }),
  makeHelpArticle({
    slug: "como-consultar-as-organizacoes-cadastradas",
    categorySlug: "administracao-global",
    title: "Como consultar as organizações cadastradas?",
    quickAnswer:
      "Acesse 'Organizações' no menu lateral (seção Administração) para visualizar a lista de organizações disponíveis para o seu perfil, com status e identificador.",
    purpose: "Consultar empresas cadastradas e seus status.",
    whenToUse: "Para gerenciar ou conferir informações das organizações autorizadas.",
    prerequisites: "Acesso ao menu 'Organizações' (Platform Owner vê visão global; usuários de organização veem suas organizações).",
    steps: [
      "Clique em 'Organizações' no menu lateral.",
      "Veja a tabela com nome, identificador (slug), situação e ações disponíveis.",
    ],
    howToVerify: "A lista exibe as organizações que você está autorizado a consultar.",
    commonIssues: [
      {
        problem: "Não vejo outras empresas na lista.",
        solution: "Por isolamento Multi-Tenant, usuários de organização veem apenas suas próprias organizações.",
      },
    ],
    importantTip: "Também é possível consultar a visão consolidada global na aba 'Enterprise AI' (para Platform Owner).",
    keywords: ["consultar organizacoes", "lista organizacoes"],
    relatedSlugs: ["como-cadastrar-uma-nova-organizacao", "como-funciona-a-administracao-global"],
    sortOrder: 4,
  }),
  makeHelpArticle({
    slug: "como-funciona-a-administracao-global",
    categorySlug: "administracao-global",
    title: "Como funciona a administração global?",
    quickAnswer:
      "A administração global centraliza ajustes que valem para toda a plataforma — como nome de exibição global, idioma/fuso padrão, política de criação de organizações, timeout de sessão e governança global de IA.",
    purpose: "Dar ao Platform Owner um painel único para manter o padrão da plataforma.",
    whenToUse: "Ao configurar padrões iniciais ou ajustar políticas globais.",
    prerequisites: "Perfil de Platform Owner.",
    steps: [
      "Acesse 'Configurações' no menu lateral.",
      "Na aba 'Geral (Global)', ajuste parâmetros gerais da plataforma.",
      "Na aba 'Enterprise AI', gerencie provedores, limites globais, custos e alertas.",
    ],
    howToVerify: "As alterações salvas passam a valer como padrão global da plataforma.",
    commonIssues: [
      {
        problem: "Uma organização personalizou sua própria aparência.",
        solution: "Organizações podem definir logo e cores próprias na aba 'Aparência', mantendo os padrões globais de segurança.",
      },
    ],
    importantTip: "Qualquer ajuste global impacta todas as organizações — revise com atenção antes de salvar.",
    keywords: ["administracao global", "geral global", "configuracoes globais"],
    relatedSlugs: ["por-que-as-configuracoes-globais-exigem-cuidado", "o-que-e-platform-owner"],
    sortOrder: 5,
  }),
  makeHelpArticle({
    slug: "como-sao-definidos-os-limites-de-utilizacao-da-ia",
    categorySlug: "administracao-global",
    title: "Como são definidos os limites de utilização da IA?",
    quickAnswer:
      "Em 'Configurações' -> aba 'Enterprise AI', o administrador autorizado define limites de tokens (por requisição, por dia, por mês e por usuário/dia), máximo de requisições diárias e se o uso deve ser bloqueado ao atingir o teto.",
    purpose: "Controlar o orçamento e evitar uso abusivo da inteligência artificial.",
    whenToUse: "Ao habilitar o Assistente de IA para a plataforma ou para uma organização.",
    prerequisites: "Permissão de gestão de IA (`ai:manage`) ou Platform Owner.",
    steps: [
      "Acesse 'Configurações' -> aba 'Enterprise AI'.",
      "Localize a seção de Limites e Cotas (escopo global ou da organização).",
      "Preencha os tetos de tokens e requisições e escolha se bloqueia ao atingir o limite.",
      "Salve as configurações.",
    ],
    howToVerify: "Os novos limites entram em vigor imediatamente nas próximas conversas.",
    commonIssues: [
      {
        problem: "Qual limite prevalece quando há configuração global e da organização?",
        solution: "A tela exibe claramente os limites por escopo para que a governança respeite o teto definido.",
      },
    ],
    importantTip: "Comece com limites conservadores e aumente conforme observar o consumo real.",
    keywords: ["definir limites ia", "cotas ia", "tokens diarios"],
    relatedSlugs: ["como-funciona-o-limite-de-utilizacao-da-ia", "como-configurar-alertas-de-consumo-ia"],
    sortOrder: 6,
  }),
  makeHelpArticle({
    slug: "como-sao-configurados-os-provedores-de-ia",
    categorySlug: "administracao-global",
    title: "Como são configurados os provedores de inteligência artificial?",
    quickAnswer:
      "Em 'Configurações' -> aba 'Enterprise AI', o administrador autorizado escolhe o provedor (como Gemini ou OpenAI), informa a credencial de API de forma segura no servidor, seleciona o modelo e executa o teste de conexão (health-check).",
    purpose: "Conectar o Assistente de IA aos modelos de inteligência artificial com segurança.",
    whenToUse: "Na ativação inicial da IA ou ao trocar de provedor/chave.",
    prerequisites: "Perfil autorizado (`ai:manage` ou Platform Owner) e chave válida do provedor.",
    steps: [
      "Acesse 'Configurações' -> aba 'Enterprise AI'.",
      "Selecione o provedor desejado (Gemini ou OpenAI) e informe o modelo padrão.",
      "Insira a chave de API no campo seguro (ela é armazenada protegida no servidor e nunca é exibida novamente no navegador).",
      "Execute o teste de verificação (health-check) e habilite o provedor.",
    ],
    howToVerify: "O status do provedor aparecerá como ativo e validado.",
    commonIssues: [
      {
        problem: "O teste de conexão falhou.",
        solution: "Verifique se a chave de API está correta, ativa e sem restrições no painel do provedor.",
      },
    ],
    importantTip: "Nunca compartilhe chaves de API em documentos ou mensagens.",
    keywords: ["provedores ia", "gemini", "openai", "configurar ia"],
    relatedSlugs: ["como-acompanhar-o-consumo-de-ia", "como-proteger-a-conta-de-administrador-global"],
    sortOrder: 7,
  }),
  makeHelpArticle({
    slug: "como-acompanhar-o-consumo-de-ia",
    categorySlug: "administracao-global",
    title: "Como acompanhar o consumo de IA?",
    quickAnswer:
      "Acesse 'Configurações' -> aba 'Enterprise AI' para ver o painel de consumo de requisições, tokens utilizados e visão consolidada por organização (para Platform Owner).",
    purpose: "Monitorar quanto a equipe está utilizando a inteligência artificial.",
    whenToUse: "Em revisões semanais ou mensais de uso.",
    prerequisites: "Permissão `ai:manage` ou Platform Owner.",
    steps: [
      "Acesse 'Configurações' -> aba 'Enterprise AI'.",
      "Consulte os indicadores de requisições e tokens consumidos no período.",
    ],
    howToVerify: "Os gráficos e contadores exibem o uso acumulado atualizado.",
    commonIssues: [
      {
        problem: "O consumo subiu muito em um único dia.",
        solution: "Verifique os registros de auditoria da IA (`AI_`) e os limites por usuário.",
      },
    ],
    importantTip: "Acompanhar o consumo ajuda a ajustar os limites antes de ocorrer bloqueio surpresa.",
    keywords: ["acompanhar consumo ia", "uso tokens", "metricas ia"],
    relatedSlugs: ["como-consultar-custos-estimados-ia", "como-configurar-alertas-de-consumo-ia"],
    sortOrder: 8,
  }),
  makeHelpArticle({
    slug: "como-consultar-custos-estimados-ia",
    categorySlug: "administracao-global",
    title: "Como consultar custos estimados?",
    quickAnswer:
      "Na aba 'Enterprise AI' de 'Configurações', você pode configurar as tarifas por mil tokens e visualizar o custo estimado calculado automaticamente com base no consumo.",
    purpose: "Dar previsibilidade financeira sobre os gastos com inteligência artificial.",
    whenToUse: "Para controle orçamentário mensal da plataforma ou da organização.",
    prerequisites: "Permissão `ai:manage` ou Platform Owner.",
    steps: [
      "Acesse 'Configurações' -> aba 'Enterprise AI'.",
      "Confira os valores configurados de tarifa e o painel de custo estimado.",
    ],
    howToVerify: "O valor estimado aparece calculado junto aos indicadores de consumo.",
    commonIssues: [
      {
        problem: "O custo estimado está zerado mesmo com uso.",
        solution: "Verifique se as tarifas de entrada/saída por 1k tokens foram informadas na configuração de preços.",
      },
    ],
    importantTip: "Lembre-se de que o valor exibido na plataforma é uma estimativa de apoio; confira sempre a fatura oficial do provedor.",
    keywords: ["custos estimados ia", "tarifa tokens", "orcamento ia"],
    relatedSlugs: ["como-acompanhar-o-consumo-de-ia", "como-configurar-alertas-de-consumo-ia"],
    sortOrder: 9,
  }),
  makeHelpArticle({
    slug: "como-configurar-alertas-de-consumo-ia",
    categorySlug: "administracao-global",
    title: "Como configurar alertas de consumo?",
    quickAnswer:
      "Em 'Configurações' -> aba 'Enterprise AI', defina os percentuais ou limites de alerta para que o sistema gere avisos quando o consumo se aproximar do teto, e reconheça os alertas já tratados.",
    purpose: "Avisar os administradores com antecedência antes que a cota seja atingida.",
    whenToUse: "Ao configurar limites da IA na organização ou plataforma.",
    prerequisites: "Permissão `ai:manage` ou Platform Owner.",
    steps: [
      "Abra 'Configurações' -> aba 'Enterprise AI'.",
      "Configure os limites e limiares de alerta.",
      "Acompanhe a lista de alertas gerados e clique para reconhecer (acknowledge) após tratá-los.",
    ],
    howToVerify: "Alertas ativos aparecem destacados no painel de Enterprise AI.",
    commonIssues: [
      {
        problem: "Um alerta antigo continua aparecendo.",
        solution: "Clique para marcar o alerta como reconhecido após verificar o consumo.",
      },
    ],
    importantTip: "Configurar um alerta em 80% do limite mensal dá tempo confortável para decidir se amplia ou não a cota.",
    keywords: ["alertas de consumo", "aviso limite ia", "acknowledge"],
    relatedSlugs: ["como-sao-definidos-os-limites-de-utilizacao-da-ia", "como-acompanhar-o-consumo-de-ia"],
    sortOrder: 10,
  }),
  makeHelpArticle({
    slug: "por-que-as-configuracoes-globais-exigem-cuidado",
    categorySlug: "administracao-global",
    title: "Por que as configurações globais exigem cuidado?",
    quickAnswer:
      "Porque mudanças em parâmetros globais (como provedores de IA, limites, tempo de sessão ou criação de organizações) podem afetar todas as empresas hospedadas na plataforma ao mesmo tempo.",
    purpose: "Reforçar a prudência antes de alterar parâmetros na administração global.",
    whenToUse: "Sempre que o Platform Owner for editar a aba 'Geral (Global)' ou configurações globais de IA.",
    prerequisites: "Nenhum.",
    steps: [
      "Revise o impacto da alteração antes de clicar em salvar.",
      "Evite alterar chaves de provedor ou limites críticos sem testar e avisar se necessário.",
    ],
    howToVerify: "Todas as alterações globais ficam registradas na trilha de auditoria.",
    commonIssues: [
      {
        problem: "Diminuí o limite global e várias organizações foram afetadas.",
        solution: "Restaure o limite anterior na aba 'Enterprise AI' e salve imediatamente.",
      },
    ],
    importantTip: "Sempre faça uma conferência dupla antes de salvar qualquer configuração global.",
    keywords: ["cuidado configuracoes globais", "impacto global"],
    relatedSlugs: ["como-funciona-a-administracao-global", "como-proteger-a-conta-de-administrador-global"],
    sortOrder: 11,
  }),
  makeHelpArticle({
    slug: "como-proteger-a-conta-de-administrador-global",
    categorySlug: "administracao-global",
    title: "Como proteger a conta de administrador global?",
    quickAnswer:
      "Use senha forte e exclusiva, nunca compartilhe o acesso, não deixe a sessão conectada em dispositivos compartilhados, saia sempre ao finalizar e revise os logs de auditoria regularmente.",
    purpose: "Proteger o nível mais sensível de acesso do Pandora Enterprise.",
    whenToUse: "Permanentemente por quem possui papel de Platform Owner.",
    prerequisites: "Nenhum.",
    steps: [
      "Utilize senha longa, única e guardada em gerenciador de senhas confiável.",
      "Nunca acesse a conta global em computadores públicos ou redes inseguras.",
      "Revise periodicamente a aba 'Segurança & Auditoria' para conferir atividades ligadas à conta.",
    ],
    howToVerify: "Somente ações esperadas e autorizadas aparecem na auditoria.",
    commonIssues: [
      {
        problem: "Suspeita de comprometimento da conta global.",
        solution: "Redefina a senha imediatamente e revise todas as organizações, chaves de API e registros de auditoria.",
      },
    ],
    importantTip: "Para tarefas operacionais do dia a dia dentro de uma empresa, evite usar privilégios globais sem necessidade.",
    keywords: ["proteger administrador global", "seguranca platform owner"],
    relatedSlugs: ["o-que-e-platform-owner", "como-proteger-minha-conta"],
    sortOrder: 12,
  }),
];
