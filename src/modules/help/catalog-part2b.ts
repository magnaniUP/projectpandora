import { makeHelpArticle } from "./catalog-helper";
import { HelpArticleItem } from "./types";

export const CATALOG_PART_2B: HelpArticleItem[] = [
  // =========================================================================
  // 5.9 INCIDENT MANAGEMENT — GESTÃO DE INCIDENTES (24 perguntas + tutorial)
  // =========================================================================
  makeHelpArticle({
    slug: "o-que-e-um-incidente",
    categorySlug: "incidentes",
    title: "O que é um incidente?",
    quickAnswer:
      "Um incidente é qualquer falha inesperada ou queda de um serviço que atrapalha ou impede o trabalho normal — como internet fora do ar, computador que não liga ou sistema exibindo erro.",
    purpose: "Dar nome aos problemas do dia a dia que precisam ser resolvidos rápido pela equipe de suporte.",
    whenToUse: "Sempre que algo que funcionava antes parar de funcionar ou ficar lento demais.",
    prerequisites: "Nenhum.",
    steps: [
      "Identifique o que parou de funcionar ou está com erro.",
      "Abra o módulo 'Incidentes' no menu lateral para registrar o ocorrido e acompanhar até a solução.",
    ],
    howToVerify: "Ao registrar, o sistema gera um número de chamado para acompanhamento.",
    commonIssues: [
      {
        problem: "Não sei se devo abrir um incidente ou cadastrar um problema.",
        solution: "Para falhas do dia a dia que precisam de atendimento imediato, abra sempre um Incidente.",
      },
    ],
    importantTip: "Quanto mais rápido o incidente for registrado, mais rápido a equipe consegue agir.",
    keywords: ["o que e incidente", "chamado", "falha", "suporte"],
    relatedSlugs: ["quando-devo-abrir-um-incidente", "tutorial-computador-sem-internet-abrir-incidente"],
    sortOrder: 1,
  }),
  makeHelpArticle({
    slug: "quando-devo-abrir-um-incidente",
    categorySlug: "incidentes",
    title: "Quando devo abrir um incidente?",
    quickAnswer:
      "Abra um incidente sempre que um computador, impressora, rede, internet ou sistema apresentar erro, lentidão grave ou interrupção que atrapalhe seu trabalho.",
    purpose: "Garantir que nenhum pedido de ajuda se perca em conversas informais.",
    whenToUse: "No momento em que perceber uma falha operacional.",
    prerequisites: "Acesso ao módulo Incidentes (ou pedir para alguém com permissão registrar).",
    steps: [
      "Confirme se o problema não é apenas um cabo desconectado ou equipamento desligado.",
      "Se o erro continuar, acesse 'Incidentes' no menu lateral e registre o chamado.",
    ],
    howToVerify: "O incidente ficará visível na lista com prioridade e prazo de atendimento (SLA).",
    commonIssues: [
      {
        problem: "O problema já aconteceu com outro colega hoje.",
        solution: "Mesmo assim, verifique se já existe um incidente aberto ou registre o seu informando quantas pessoas estão afetadas.",
      },
    ],
    importantTip: "Não espere o fim do dia para registrar uma falha que está impedindo você de trabalhar.",
    keywords: ["quando abrir incidente", "abrir chamado"],
    relatedSlugs: ["o-que-e-um-incidente", "como-registrar-um-incidente"],
    sortOrder: 2,
  }),
  makeHelpArticle({
    slug: "tutorial-computador-sem-internet-abrir-incidente",
    categorySlug: "incidentes",
    title: "Meu computador não está conectando à internet. Como abro um incidente?",
    quickAnswer:
      "Use outro computador ou celular conectado, acesse 'Incidentes' no Pandora Enterprise, clique para criar um novo incidente, descreva o erro (ex: 'Sem internet no computador da recepção'), informe impacto e urgência e salve.",
    purpose: "Tutorial prático passo a passo para registrar uma falha comum do dia a dia.",
    whenToUse: "Quando seu computador ficar sem acesso à internet ou rede.",
    prerequisites: "Acesso ao Pandora Enterprise por outro aparelho com internet (como o celular) ou apoio de um colega.",
    steps: [
      "Acesse o Pandora Enterprise pelo celular ou por outro computador com internet e clique em 'Incidentes' no menu lateral.",
      "Clique no botão para criar um novo incidente.",
      "No título, escreva de forma clara: 'Computador da recepção não conecta à internet'.",
      "Na descrição, conte o que acontece (ex: 'Aparece ícone sem acesso à rede desde as 9h, já tentei reiniciar e conferir o cabo').",
      "Escolha a categoria mais próxima (como Rede/Conectividade) e informe seus dados de solicitante.",
      "Selecione o Impacto (ex: apenas você ou todo o setor?) e a Urgência (ex: consegue trabalhar ou está totalmente parado?).",
      "Se souber qual é o computador na CMDB ou em Ativos, vincule o equipamento no formulário.",
      "Salve o incidente e anote o código gerado para acompanhar o atendimento.",
    ],
    howToVerify: "O incidente aparecerá na lista de 'Incidentes' com prioridade calculada (P1 a P4) e prazo de atendimento.",
    commonIssues: [
      {
        problem: "Meu celular também não tem acesso ao sistema no momento.",
        solution: "Peça a um colega da equipe ou ligue para o suporte registrar o incidente em seu nome.",
      },
    ],
    importantTip: "Dizer se apenas o seu computador caiu ou se o setor inteiro ficou sem internet ajuda muito a definir a prioridade certa.",
    keywords: ["computador sem internet", "tutorial incidente", "como abrir incidente", "exemplo incidente"],
    relatedSlugs: ["como-registrar-um-incidente", "como-descrever-um-problema", "como-funciona-a-prioridade"],
    sortOrder: 3,
  }),
  makeHelpArticle({
    slug: "como-registrar-um-incidente",
    categorySlug: "incidentes",
    title: "Como registrar um incidente?",
    quickAnswer:
      "Acesse 'Incidentes' no menu lateral, clique para abrir um novo incidente, preencha título, descrição, categoria, impacto, urgência e salve.",
    purpose: "Criar um chamado oficial para a equipe de atendimento resolver.",
    whenToUse: "Sempre que surgir uma falha técnica ou operacional.",
    prerequisites: "Permissão `incidents:write`.",
    steps: [
      "Clique em 'Incidentes' no menu lateral esquerdo.",
      "Clique no botão de novo incidente.",
      "Preencha o título resumido e a descrição detalhada do que está acontecendo.",
      "Informe os dados do solicitante, categoria, impacto e urgência (o sistema calcula a prioridade automaticamente).",
      "Se aplicável, vincule o equipamento (CI/Ativo), software ou serviço afetado e salve.",
    ],
    howToVerify: "O incidente é criado com código único e status inicial aberto.",
    commonIssues: [
      {
        problem: "Não sei qual equipamento técnico escolher.",
        solution: "Os vínculos com CI, Ativo e Software são opcionais; se não souber, basta descrever bem no texto.",
      },
    ],
    importantTip: "Você também pode pedir ao 'Assistente de IA' para ajudar a registrar um incidente (ele pedirá sua confirmação antes de salvar).",
    keywords: ["registrar incidente", "novo incidente", "criar chamado"],
    relatedSlugs: ["como-descrever-um-problema", "como-escolher-a-categoria-incidente"],
    sortOrder: 4,
  }),
  makeHelpArticle({
    slug: "como-descrever-um-problema",
    categorySlug: "incidentes",
    title: "Como descrever um problema?",
    quickAnswer:
      "Escreva em palavras simples: o que você estava tentando fazer, o que aconteceu na tela (mensagem de erro), desde quando começou e quantas pessoas estão afetadas.",
    purpose: "Evitar idas e vindas de perguntas para que o técnico resolva o chamado mais rápido.",
    whenToUse: "Ao preencher o campo Descrição de qualquer incidente.",
    prerequisites: "Nenhum.",
    steps: [
      "Diga o que falhou (ex: 'Ao tentar emitir nota no sistema financeiro...').",
      "Copie a mensagem de erro exata que apareceu, se houver.",
      "Informe se funcionava antes e quando começou a falhar.",
      "Diga se acontece só com você ou com mais colegas.",
    ],
    howToVerify: "Qualquer pessoa que ler sua descrição entenderá o cenário sem precisar ligar para perguntar o básico.",
    commonIssues: [
      {
        problem: "Escrevi só 'Não funciona' no chamado.",
        solution: "Descrições genéricas atrasam o atendimento. Use a opção de adicionar comentário para complementar os detalhes.",
      },
    ],
    importantTip: "Uma boa descrição reduz pela metade o tempo até a solução.",
    keywords: ["descrever problema", "descricao incidente", "boas praticas chamado"],
    relatedSlugs: ["como-registrar-um-incidente", "como-adicionar-informacoes-complementares"],
    sortOrder: 5,
  }),
  makeHelpArticle({
    slug: "como-escolher-a-categoria-incidente",
    categorySlug: "incidentes",
    title: "Como escolher a categoria?",
    quickAnswer:
      "Escolha a categoria que melhor representa o assunto da falha (por exemplo: Hardware, Software, Rede, Acesso, Impressora ou Serviço) para direcionar o chamado à equipe certa.",
    purpose: "Organizar os incidentes por especialidade e gerar relatórios precisos.",
    whenToUse: "Ao registrar ou classificar um incidente.",
    prerequisites: "Formulário de incidente aberto.",
    steps: [
      "Leia as opções do campo Categoria (e Subcategoria, se disponível).",
      "Se for cabo, mouse ou tela quebrada: Hardware. Se for programa travando: Software. Se for Wi-Fi ou internet: Rede. Se for senha ou login: Acesso.",
    ],
    howToVerify: "A categoria selecionada fica visível no cabeçalho do incidente.",
    commonIssues: [
      {
        problem: "Fiquei em dúvida entre duas categorias.",
        solution: "Escolha a que parecer mais próxima; o técnico responsável pode ajustar a categoria durante o atendimento.",
      },
    ],
    importantTip: "Categorias bem escolhidas ajudam a descobrir quais áreas dão mais problemas na empresa.",
    keywords: ["escolher categoria", "categoria incidente", "subcategoria"],
    relatedSlugs: ["como-registrar-um-incidente", "o-que-e-impacto"],
    sortOrder: 6,
  }),
  makeHelpArticle({
    slug: "o-que-e-impacto",
    categorySlug: "incidentes",
    title: "O que é impacto?",
    quickAnswer:
      "Impacto mede o tamanho do estrago na empresa: quantas pessoas, setores ou serviços importantes foram afetados pela falha.",
    purpose: "Diferenciar uma falha que atinge uma única pessoa de uma falha que para a empresa inteira.",
    whenToUse: "Ao preencher ou avaliar um incidente.",
    prerequisites: "Nenhum.",
    steps: [
      "Impacto baixo: atinge apenas um usuário ou um recurso secundário.",
      "Impacto médio: atinge um grupo pequeno ou setor específico.",
      "Impacto alto / crítico: atinge toda a empresa, clientes externos ou um serviço essencial.",
    ],
    howToVerify: "Ao escolher Impacto e Urgência, a Prioridade é calculada automaticamente.",
    commonIssues: [
      {
        problem: "Todo mundo coloca impacto alto para ser atendido rápido.",
        solution: "Classificar errado atrapalha quem realmente está com um setor inteiro parado. Seja fiel à realidade.",
      },
    ],
    importantTip: "Impacto responde à pergunta: 'Quantas pessoas ou áreas foram atingidas?'.",
    keywords: ["o que e impacto", "impacto incidente", "classificacao"],
    relatedSlugs: ["o-que-e-urgencia", "como-funciona-a-prioridade"],
    sortOrder: 7,
  }),
  makeHelpArticle({
    slug: "o-que-e-urgencia",
    categorySlug: "incidentes",
    title: "O que é urgência?",
    quickAnswer:
      "Urgência mede a pressa necessária para resolver: se o trabalho parou completamente agora ou se existe um jeito provisório de continuar trabalhando enquanto o suporte resolve.",
    purpose: "Ajudar a ordenar o atendimento pelo que realmente não pode esperar.",
    whenToUse: "Ao abrir ou triar um incidente.",
    prerequisites: "Nenhum.",
    steps: [
      "Urgência baixa: não impede o trabalho; pode aguardar o atendimento normal.",
      "Urgência média: atrapalha o trabalho, mas há alternativa temporária.",
      "Urgência alta / crítica: trabalho totalmente parado ou prazo legal/comercial imediato em risco.",
    ],
    howToVerify: "A combinação de Impacto + Urgência define a Prioridade final do incidente.",
    commonIssues: [
      {
        problem: "Confundo Impacto com Urgência.",
        solution: "Lembre: Impacto = quantas pessoas afeta. Urgência = quão rápido precisa ser resolvido.",
      },
    ],
    importantTip: "Se você consegue usar outro computador ou solução temporária, a urgência não é crítica.",
    keywords: ["o que e urgencia", "urgencia incidente"],
    relatedSlugs: ["o-que-e-impacto", "como-funciona-a-prioridade"],
    sortOrder: 8,
  }),
  makeHelpArticle({
    slug: "como-funciona-a-prioridade",
    categorySlug: "incidentes",
    title: "Como funciona a prioridade?",
    quickAnswer:
      "O Pandora Enterprise calcula a prioridade automaticamente (de P1 Crítica até P4 Baixa) cruzando o Impacto com a Urgência. Essa prioridade define os prazos de atendimento (SLA).",
    purpose: "Garantir que os chamados mais graves sejam atendidos primeiro com critério justo.",
    whenToUse: "Ao abrir um incidente ou organizar a fila de atendimento.",
    prerequisites: "Nenhum.",
    steps: [
      "Ao selecionar Impacto e Urgência, o sistema calcula a prioridade (P1, P2, P3 ou P4).",
      "P1 é a prioridade mais alta (emergência); P4 é a mais baixa.",
      "Usuários com permissão especial podem ajustar a prioridade manualmente informando uma justificativa.",
    ],
    howToVerify: "O selo de prioridade (P1 a P4) aparece destacado no cartão e na lista do incidente.",
    commonIssues: [
      {
        problem: "Não consigo mudar a prioridade manualmente.",
        solution: "A troca manual exige a permissão específica `incidents:override_priority` e justificativa obrigatória.",
      },
    ],
    importantTip: "Deixe o cálculo automático agir preenchendo Impacto e Urgência com honestidade.",
    keywords: ["prioridade", "p1", "p2", "p3", "p4", "calculo prioridade"],
    relatedSlugs: ["o-que-e-impacto", "o-que-e-urgencia", "o-que-e-sla"],
    sortOrder: 9,
  }),
  makeHelpArticle({
    slug: "como-acompanhar-um-incidente",
    categorySlug: "incidentes",
    title: "Como acompanhar um incidente?",
    quickAnswer:
      "Acesse 'Incidentes' no menu lateral, clique sobre o chamado desejado para abrir a página de detalhes e acompanhe o status, o técnico responsável, os comentários e o prazo (SLA).",
    purpose: "Saber em que pé está o atendimento sem precisar ficar ligando para o suporte.",
    whenToUse: "Sempre que quiser ver novidades sobre um chamado aberto.",
    prerequisites: "Permissão de leitura em Incidentes.",
    steps: [
      "Clique em 'Incidentes' no menu lateral.",
      "Localize o chamado na lista (use a busca pelo título ou código).",
      "Clique no incidente para abrir a tela completa com histórico e comentários.",
    ],
    howToVerify: "Você verá o status atual, atualizações recentes e o tempo restante de SLA.",
    commonIssues: [
      {
        problem: "Não vejo notas internas dos técnicos.",
        solution: "Notas internas são visíveis apenas para quem tem permissão da equipe técnica; comentários públicos ficam visíveis normalmente.",
      },
    ],
    importantTip: "Responda rápido caso o técnico peça alguma informação adicional nos comentários.",
    keywords: ["acompanhar incidente", "ver chamado", "status chamado"],
    relatedSlugs: ["como-consultar-incidentes-em-aberto", "o-que-significa-incidente-em-atendimento"],
    sortOrder: 10,
  }),
  makeHelpArticle({
    slug: "como-consultar-incidentes-em-aberto",
    categorySlug: "incidentes",
    title: "Como consultar incidentes em aberto?",
    quickAnswer:
      "Na tela 'Incidentes', use o filtro de status para exibir os chamados Novos, Abertos, Atribuídos ou Em atendimento (excluindo Resolvidos, Fechados e Cancelados).",
    purpose: "Enxergar rapidamente tudo o que ainda precisa de solução.",
    whenToUse: "Na rotina diária de acompanhamento da fila.",
    prerequisites: "Permissão de leitura em Incidentes.",
    steps: [
      "Acesse 'Incidentes' no menu lateral.",
      "Observe os cartões de resumo no topo da página.",
      "Selecione o filtro de status desejado ou digite uma palavra-chave na busca.",
    ],
    howToVerify: "A tabela mostrará apenas os chamados pendentes de solução.",
    commonIssues: [
      {
        problem: "Um chamado sumiu da lista filtrada.",
        solution: "Limpe os filtros para verificar se ele já foi marcado como Resolvido ou Fechado.",
      },
    ],
    importantTip: "Fique atento aos incidentes com SLA 'Em risco' ou 'Violado' para priorizá-los.",
    keywords: ["incidentes em aberto", "filtrar incidentes", "fila chamados"],
    relatedSlugs: ["como-identificar-incidentes-pendentes", "como-acompanhar-prazos-de-atendimento"],
    sortOrder: 11,
  }),
  makeHelpArticle({
    slug: "como-atribuir-um-incidente-a-um-tecnico",
    categorySlug: "incidentes",
    title: "Como atribuir um incidente a um técnico?",
    quickAnswer:
      "Abra os detalhes do incidente, selecione o técnico responsável (e o grupo de suporte, se aplicável) no painel de atribuição e salve.",
    purpose: "Definir claramente quem é o dono do atendimento daquele chamado.",
    whenToUse: "Na triagem de novos incidentes ou ao transferir um atendimento.",
    prerequisites: "Permissão `incidents:assign`.",
    steps: [
      "Acesse 'Incidentes' e clique no chamado.",
      "Localize a seção de atribuição de responsável.",
      "Escolha o técnico na lista e confirme.",
    ],
    howToVerify: "O nome do técnico responsável aparecerá no chamado e o status poderá avançar para Atribuído/Em atendimento.",
    commonIssues: [
      {
        problem: "Não consigo alterar o técnico responsável.",
        solution: "Verifique se seu papel possui permissão para atribuir incidentes (`incidents:assign`).",
      },
    ],
    importantTip: "Evite deixar incidentes sem responsável por muito tempo para não estourar o prazo de resposta.",
    keywords: ["atribuir incidente", "responsavel incidente", "tecnico"],
    relatedSlugs: ["como-registrar-uma-atualizacao-incidente", "o-que-significa-incidente-em-atendimento"],
    sortOrder: 12,
  }),
  makeHelpArticle({
    slug: "como-registrar-uma-atualizacao-incidente",
    categorySlug: "incidentes",
    title: "Como registrar uma atualização?",
    quickAnswer:
      "Abra a página de detalhes do incidente, escreva a atualização no campo de comentários (escolhendo se é pública ou nota interna, se disponível) e envie.",
    purpose: "Manter o solicitante e a equipe informados sobre o andamento da análise.",
    whenToUse: "Sempre que fizer um teste, pedir uma informação ou avançar na solução.",
    prerequisites: "Permissão de escrita ou comentário em Incidentes.",
    steps: [
      "Abra o incidente na tela 'Incidentes'.",
      "Role até a área de Comentários / Atualizações.",
      "Digite sua mensagem clara e clique para enviar.",
    ],
    howToVerify: "A atualização aparecerá imediatamente na linha do tempo do chamado com data e autor.",
    commonIssues: [
      {
        problem: "Não vejo a opção de Nota Interna.",
        solution: "Notas internas são restritas a perfis técnicos (`incidents:internal_notes`).",
      },
    ],
    importantTip: "Escreva atualizações claras para que qualquer colega que assumir o chamado entenda o que já foi testado.",
    keywords: ["atualizacao incidente", "comentar incidente", "nota interna"],
    relatedSlugs: ["como-adicionar-informacoes-complementares", "como-consultar-o-historico-incidente"],
    sortOrder: 13,
  }),
  makeHelpArticle({
    slug: "como-adicionar-informacoes-complementares",
    categorySlug: "incidentes",
    title: "Como adicionar informações complementares?",
    quickAnswer:
      "Abra o incidente que você registrou e adicione um novo comentário com os detalhes extras (como nova mensagem de erro ou horário em que voltou a acontecer).",
    purpose: "Completar dados sem precisar abrir um segundo chamado duplicado.",
    whenToUse: "Quando lembrar de algo importante após já ter aberto o incidente.",
    prerequisites: "Acesso ao incidente aberto.",
    steps: [
      "Abra o incidente em 'Incidentes'.",
      "Escreva as informações adicionais na caixa de comentário e envie.",
    ],
    howToVerify: "O comentário ficará anexado ao mesmo chamado.",
    commonIssues: [
      {
        problem: "O chamado já foi fechado.",
        solution: "Chamados fechados não podem mais ser editados; se o problema voltou, abra um novo incidente (ou peça reabertura se estiver apenas 'Resolvido').",
      },
    ],
    importantTip: "Nunca abra vários incidentes iguais para o mesmo problema; comente no primeiro.",
    keywords: ["informacoes complementares", "adicionar detalhe", "comentario"],
    relatedSlugs: ["como-registrar-uma-atualizacao-incidente", "como-descrever-um-problema"],
    sortOrder: 14,
  }),
  makeHelpArticle({
    slug: "como-relacionar-um-incidente-a-um-equipamento",
    categorySlug: "incidentes",
    title: "Como relacionar um incidente a um equipamento?",
    quickAnswer:
      "Ao criar ou editar um incidente, selecione o equipamento no campo de Item de Configuração (CMDB) ou Ativo (ITAM).",
    purpose: "Identificar quais equipamentos dão mais defeito e facilitar a investigação técnica.",
    whenToUse: "Quando o incidente envolver um computador, servidor, impressora ou roteador cadastrado.",
    prerequisites: "Equipamento cadastrado na CMDB ou em Ativos.",
    steps: [
      "No formulário do incidente (ou nos detalhes), localize o campo de CI (CMDB) ou Ativo.",
      "Pesquise e selecione o equipamento afetado.",
      "Salve o incidente.",
    ],
    howToVerify: "O nome do equipamento aparecerá vinculado na ficha do incidente.",
    commonIssues: [
      {
        problem: "O equipamento ainda não está cadastrado.",
        solution: "Você pode abrir o incidente normalmente sem o vínculo e informar o nome/etiqueta do aparelho na descrição.",
      },
    ],
    importantTip: "Vincular equipamentos ajuda a perceber quando um mesmo aparelho já teve vários chamados seguidos.",
    keywords: ["relacionar incidente equipamento", "vincular ci incidente", "ativo incidente"],
    relatedSlugs: ["como-relacionar-um-incidente-a-um-servico", "como-identificar-incidentes-repetidos"],
    sortOrder: 15,
  }),
  makeHelpArticle({
    slug: "como-relacionar-um-incidente-a-um-servico",
    categorySlug: "incidentes",
    title: "Como relacionar um incidente a um serviço?",
    quickAnswer:
      "No cadastro ou edição do incidente, preencha o campo de Serviço afetado (ou vincule o CI do tipo Serviço de TI).",
    purpose: "Saber quais serviços da empresa (como E-mail, ERP ou Internet) estão sofrendo mais falhas.",
    whenToUse: "Sempre que o incidente afetar um sistema ou serviço corporativo.",
    prerequisites: "Permissão para criar ou editar o incidente.",
    steps: [
      "Abra o formulário ou os detalhes do incidente.",
      "Informe o serviço afetado no campo correspondente.",
      "Salve a alteração.",
    ],
    howToVerify: "O serviço afetado ficará destacado nos detalhes do chamado.",
    commonIssues: [
      {
        problem: "Não sei o nome oficial do serviço.",
        solution: "Consulte o menu 'Serviços' (Catálogo de Serviços) para ver os nomes dos serviços da empresa.",
      },
    ],
    importantTip: "Relacionar serviços ajuda os gestores a priorizar melhorias onde há maior impacto para o negócio.",
    keywords: ["relacionar incidente servico", "servico afetado"],
    relatedSlugs: ["o-que-e-o-catalogo-de-servicos", "como-relacionar-um-incidente-a-um-equipamento"],
    sortOrder: 16,
  }),
  makeHelpArticle({
    slug: "como-consultar-o-historico-incidente",
    categorySlug: "incidentes",
    title: "Como consultar o histórico?",
    quickAnswer:
      "Dentro da página de detalhes do incidente, consulte a linha do tempo de eventos e comentários para ver todas as mudanças de status, atribuições e mensagens.",
    purpose: "Acompanhar tudo o que já foi feito desde a abertura até o encerramento.",
    whenToUse: "Para revisar atendimentos longos ou auditorias.",
    prerequisites: "Permissão de leitura em Incidentes.",
    steps: [
      "Clique no incidente na lista de 'Incidentes'.",
      "Role pela página de detalhes para ler comentários, histórico de status e investigação.",
    ],
    howToVerify: "Todos os registros mostram data, hora e autor.",
    commonIssues: [
      {
        problem: "Faltam comentários antigos que achei que existiam.",
        solution: "Verifique se você não está olhando outro chamado parecido.",
      },
    ],
    importantTip: "O histórico completo fica guardado mesmo depois que o incidente é fechado.",
    keywords: ["historico incidente", "linha do tempo", "auditoria chamado"],
    relatedSlugs: ["como-acompanhar-um-incidente", "como-registrar-a-solucao"],
    sortOrder: 17,
  }),
  makeHelpArticle({
    slug: "o-que-significa-incidente-em-atendimento",
    categorySlug: "incidentes",
    title: "O que significa incidente em atendimento?",
    quickAnswer:
      "Significa que um técnico já assumiu o chamado e está trabalhando ativamente para investigar e resolver o problema.",
    purpose: "Informar ao usuário que o pedido já saiu da fila de espera.",
    whenToUse: "Ao acompanhar o status de um chamado.",
    prerequisites: "Nenhum.",
    steps: [
      "Confira o selo de status no topo do incidente.",
      "Quando estiver 'Em atendimento' (ou 'Em andamento'), fique atento aos comentários caso o técnico peça algum teste.",
    ],
    howToVerify: "O status aparece atualizado na lista e nos detalhes do incidente.",
    commonIssues: [
      {
        problem: "Está em atendimento há muito tempo sem novidades.",
        solution: "Adicione um comentário educado perguntando sobre a previsão ou falando com o técnico responsável.",
      },
    ],
    importantTip: "Acompanhe também se o prazo (SLA) está dentro do previsto.",
    keywords: ["em atendimento", "em andamento", "status incidente"],
    relatedSlugs: ["o-que-significa-incidente-resolvido", "como-acompanhar-um-incidente"],
    sortOrder: 18,
  }),
  makeHelpArticle({
    slug: "o-que-significa-incidente-resolvido",
    categorySlug: "incidentes",
    title: "O que significa incidente resolvido?",
    quickAnswer:
      "Significa que o técnico já aplicou uma solução e o serviço voltou ao normal, aguardando apenas a confirmação final antes de ser encerrado (Fechado).",
    purpose: "Dar oportunidade de confirmar que tudo realmente voltou a funcionar antes do fechamento definitivo.",
    whenToUse: "Quando um chamado mudar para o status 'Resolvido'.",
    prerequisites: "Nenhum.",
    steps: [
      "Teste novamente o computador ou sistema que estava falhando.",
      "Se funcionou, o chamado poderá ser encerrado (Fechado).",
      "Se o erro continuar, avise nos comentários para que o chamado seja reaberto (conforme permissão).",
    ],
    howToVerify: "A solução aplicada fica registrada nos detalhes do incidente.",
    commonIssues: [
      {
        problem: "O status está Resolvido, mas o erro voltou.",
        solution: "Comente imediatamente no chamado e solicite a reabertura para continuar o atendimento.",
      },
    ],
    importantTip: "Sempre teste antes de confirmar o encerramento.",
    keywords: ["incidente resolvido", "solucao aplicada", "reabrir"],
    relatedSlugs: ["quando-um-incidente-pode-ser-encerrado", "como-registrar-a-solucao"],
    sortOrder: 19,
  }),
  makeHelpArticle({
    slug: "como-registrar-a-solucao",
    categorySlug: "incidentes",
    title: "Como registrar a solução?",
    quickAnswer:
      "Nos detalhes do incidente, preencha os campos de resolução/solução explicando de forma clara o que foi feito para corrigir a falha e altere o status para 'Resolvido'.",
    purpose: "Criar memória técnica para ajudar em futuros chamados parecidos.",
    whenToUse: "Quando o técnico concluir o reparo de um incidente.",
    prerequisites: "Permissão de escrita em Incidentes.",
    steps: [
      "Abra o incidente que foi solucionado.",
      "Preencha o resumo da solução e causa identificada.",
      "Altere o status para 'Resolvido' e salve.",
    ],
    howToVerify: "O incidente passa para o status 'Resolvido' com a solução registrada.",
    commonIssues: [
      {
        problem: "Coloquei apenas 'Resolvido' no texto da solução.",
        solution: "Descreva o que realmente resolveu (ex: 'Substituído cabo de rede da porta 4') para ajudar na próxima vez.",
      },
    ],
    importantTip: "Soluções bem escritas podem virar artigos na Base de Conhecimento.",
    keywords: ["registrar solucao", "resolver incidente", "resolucao"],
    relatedSlugs: ["o-que-significa-incidente-resolvido", "quando-um-incidente-pode-ser-encerrado"],
    sortOrder: 20,
  }),
  makeHelpArticle({
    slug: "quando-um-incidente-pode-ser-encerrado",
    categorySlug: "incidentes",
    title: "Quando um incidente pode ser encerrado?",
    quickAnswer:
      "Um incidente pode ser encerrado ('Fechado') depois que já está como 'Resolvido' e foi confirmado que o funcionamento voltou ao normal. Após fechado, o chamado não pode ser reaberto.",
    purpose: "Evitar encerrar chamados antes da confirmação de que o problema acabou.",
    whenToUse: "Na etapa final do atendimento de um incidente resolvido.",
    prerequisites: "Permissão `incidents:close` e incidente no status 'Resolvido'.",
    steps: [
      "Confirme que o usuário voltou a trabalhar normalmente.",
      "Nos detalhes do incidente, execute a ação de fechar/encerrar o chamado.",
    ],
    howToVerify: "O status mudará para 'Fechado' e o SLA será marcado como concluído.",
    commonIssues: [
      {
        problem: "Não consigo reabrir um chamado que já está 'Fechado'.",
        solution: "No sistema, os status 'Fechado' e 'Cancelado' são finais. Se o problema voltar depois disso, registre um novo incidente.",
      },
    ],
    importantTip: "Só feche o chamado depois de ter certeza da solução.",
    keywords: ["encerrar incidente", "fechar chamado", "status fechado"],
    relatedSlugs: ["o-que-significa-incidente-resolvido", "como-registrar-a-solucao"],
    sortOrder: 21,
  }),
  makeHelpArticle({
    slug: "como-identificar-incidentes-repetidos",
    categorySlug: "incidentes",
    title: "Como identificar incidentes repetidos?",
    quickAnswer:
      "Pesquise na lista de 'Incidentes' por palavras-chave, equipamento (CI) ou categoria parecida, consulte a seção de incidentes relacionados no chamado ou analise em 'Relatórios' -> 'Incidentes'.",
    purpose: "Perceber quando a mesma falha está acontecendo várias vezes para investigar a causa definitiva no módulo 'Problemas'.",
    whenToUse: "Ao notar que o mesmo erro volta toda semana.",
    prerequisites: "Permissão de leitura em Incidentes.",
    steps: [
      "Em 'Incidentes', pesquise pelo nome do sistema ou equipamento.",
      "Veja quantos chamados parecidos já foram abertos recentemente.",
      "Se houver repetição constante, abra um registro em 'Problemas' e vincule esses incidentes a ele.",
    ],
    howToVerify: "Você enxergará o padrão de repetição e poderá atacá-lo na raiz.",
    commonIssues: [
      {
        problem: "Cada usuário abre com um título diferente.",
        solution: "Vincular sempre o mesmo CI (equipamento/sistema) ajuda a agrupar mesmo quando os títulos mudam.",
      },
    ],
    importantTip: "Incidentes repetidos são o principal sinal de que é hora de abrir um Problema.",
    keywords: ["incidentes repetidos", "recorrentes", "padrao falhas"],
    relatedSlugs: ["quando-devo-criar-um-problema", "como-relacionar-incidentes-a-um-problema"],
    sortOrder: 22,
  }),
  makeHelpArticle({
    slug: "como-consultar-indicadores-de-atendimento",
    categorySlug: "incidentes",
    title: "Como consultar indicadores de atendimento?",
    quickAnswer:
      "Veja os cartões de resumo no topo da tela 'Incidentes' ou acesse 'Relatórios' -> 'Por Módulo' -> 'Incidentes' para consultar volumes, prioridades e cumprimento de prazos.",
    purpose: "Acompanhar o desempenho do suporte e o volume de chamados.",
    whenToUse: "Em reuniões de acompanhamento ou revisões semanais.",
    prerequisites: "Permissão de leitura em Incidentes ou Relatórios.",
    steps: [
      "Acesse 'Incidentes' para ver os números imediatos no topo da tela.",
      "Para análises por período e exportação CSV, acesse 'Relatórios' no menu lateral e selecione 'Incidentes'.",
    ],
    howToVerify: "Os indicadores mostram totais abertos, resolvidos e situação de SLA.",
    commonIssues: [
      {
        problem: "Preciso de dados de um mês específico.",
        solution: "Use o filtro de período dentro do módulo 'Relatórios'.",
      },
    ],
    importantTip: "Acompanhe não só quantos chamados abrem, mas quantos estouram o prazo.",
    keywords: ["indicadores atendimento", "metricas incidentes", "relatorio suporte"],
    relatedSlugs: ["o-que-e-sla", "como-consultar-dados-de-incidentes-relatorios"],
    sortOrder: 23,
  }),
  makeHelpArticle({
    slug: "o-que-e-sla",
    categorySlug: "incidentes",
    title: "O que é SLA?",
    quickAnswer:
      "SLA (Acordo de Nível de Serviço) é o prazo combinado para a equipe responder e resolver um chamado, de acordo com a prioridade dele (por exemplo, um caso crítico P1 tem prazo muito menor que um caso P4).",
    purpose: "Dar previsibilidade para quem espera o atendimento e metas claras para quem atende.",
    whenToUse: "Ao verificar em quanto tempo um incidente deve ser resolvido.",
    prerequisites: "Nenhum.",
    steps: [
      "Cada prioridade (P1, P2, P3, P4) possui prazos de resposta e solução configurados em 'Configurações' -> 'SLA e Horários'.",
      "O sistema calcula automaticamente a data limite e mostra se o incidente está Dentro do SLA, Em risco ou Violado.",
    ],
    howToVerify: "O selo de situação do SLA aparece em cada incidente.",
    commonIssues: [
      {
        problem: "O prazo parece estar pausado.",
        solution: "Quando o chamado aguarda retorno do solicitante ou está fora do horário comercial configurado, o SLA pode ficar pausado.",
      },
    ],
    importantTip: "Administradores podem ajustar os prazos de SLA da empresa em 'Configurações' -> aba 'SLA e Horários'.",
    keywords: ["sla", "o que e sla", "prazo atendimento", "acordo nivel servico"],
    relatedSlugs: ["como-acompanhar-prazos-de-atendimento", "como-funciona-a-prioridade"],
    sortOrder: 24,
  }),
  makeHelpArticle({
    slug: "como-acompanhar-prazos-de-atendimento",
    categorySlug: "incidentes",
    title: "Como acompanhar prazos de atendimento?",
    quickAnswer:
      "Na lista de 'Incidentes' e dentro de cada chamado, observe o indicador de SLA que mostra se o atendimento está Dentro do SLA, Em risco, Violado, Pausado ou Concluído.",
    purpose: "Evitar atrasos nos chamados mais importantes.",
    whenToUse: "Diariamente ao revisar os chamados em aberto.",
    prerequisites: "Permissão de leitura em Incidentes.",
    steps: [
      "Acesse 'Incidentes' no menu lateral.",
      "Observe a coluna/selo de SLA na listagem.",
      "Dê atenção imediata aos itens marcados como 'Em risco' ou 'Violado'.",
    ],
    howToVerify: "Cada incidente exibe o status atual do seu SLA.",
    commonIssues: [
      {
        problem: "Todos os prazos estão contando nos fins de semana.",
        solution: "Um Administrador pode configurar o calendário e horário de atendimento em 'Configurações' -> 'SLA e Horários'.",
      },
    ],
    importantTip: "Responder rapidamente chamados 'Em risco' mantém o índice de satisfação alto.",
    keywords: ["prazos atendimento", "sla em risco", "sla violado"],
    relatedSlugs: ["o-que-e-sla", "como-consultar-incidentes-em-aberto"],
    sortOrder: 25,
  }),

  // =========================================================================
  // 5.10 PROBLEM MANAGEMENT — GESTÃO DE PROBLEMAS (16 artigos)
  // =========================================================================
  makeHelpArticle({
    slug: "o-que-e-um-problema-na-gestao-de-ti",
    categorySlug: "problemas",
    title: "O que é um problema na gestão de TI?",
    quickAnswer:
      "Na gestão de TI, um 'Problema' é a causa escondida por trás de um ou mais incidentes que ficam se repetindo ou causam grande impacto.",
    purpose: "Ir além de 'apagar incêndios' e descobrir por que a falha continua acontecendo.",
    whenToUse: "Quando vários incidentes parecidos acontecem ou quando uma falha grave precisa de investigação profunda.",
    prerequisites: "Permissão de leitura ou escrita em Problemas.",
    steps: [
      "No menu lateral esquerdo, clique em 'Problemas'.",
      "Veja a lista de investigações em andamento e também a biblioteca de Erros Conhecidos (KEDB).",
    ],
    howToVerify: "A tela 'Gerenciamento de Problemas' exibirá os registros e ferramentas de investigação.",
    commonIssues: [
      {
        problem: "Abri um Problema para pedir troca de mouse.",
        solution: "Pedidos simples ou falhas pontuais são Incidentes, não Problemas. Use 'Problemas' para investigar causas de falhas recorrentes ou graves.",
      },
    ],
    importantTip: "Pense na diferença médica: Incidente é a febre que precisa baixar logo; Problema é descobrir qual infecção está causando a febre toda semana.",
    keywords: ["o que e problema", "gestao de problemas", "causa"],
    relatedSlugs: ["qual-a-diferenca-entre-incidente-e-problema", "quando-devo-criar-um-problema"],
    sortOrder: 1,
  }),
  makeHelpArticle({
    slug: "qual-a-diferenca-entre-incidente-e-problema",
    categorySlug: "problemas",
    title: "Qual a diferença entre incidente e problema?",
    quickAnswer:
      "Incidente é a falha acontecendo agora (que precisa voltar a funcionar rápido). Problema é a investigação para descobrir a causa raiz e impedir que aquela falha aconteça de novo.",
    purpose: "Ajudar a equipe a usar os dois módulos corretamente.",
    whenToUse: "Sempre que houver dúvida entre abrir em 'Incidentes' ou em 'Problemas'.",
    prerequisites: "Nenhum.",
    steps: [
      "Exemplo: toda segunda-feira o sistema de vendas trava por 10 minutos.",
      "Cada travamento gera um Incidente para reiniciar e liberar os vendedores rápido.",
      "Em paralelo, cria-se um Problema para investigar por que trava toda segunda-feira e corrigir de vez.",
    ],
    howToVerify: "No módulo 'Problemas', você pode vincular todos os incidentes ligados àquela mesma investigação.",
    commonIssues: [
      {
        problem: "Se eu abrir um Problema, não preciso abrir Incidente?",
        solution: "Precisa sim, se o usuário estiver parado agora. O Incidente cuida do retorno rápido; o Problema cuida da solução definitiva.",
      },
    ],
    importantTip: "Incidente = restaurar o serviço rápido. Problema = eliminar a causa para sempre.",
    keywords: ["diferenca incidente e problema", "incidente vs problema"],
    relatedSlugs: ["o-que-e-um-problema-na-gestao-de-ti", "como-relacionar-incidentes-a-um-problema"],
    sortOrder: 2,
  }),
  makeHelpArticle({
    slug: "quando-devo-criar-um-problema",
    categorySlug: "problemas",
    title: "Quando devo criar um problema?",
    quickAnswer:
      "Crie um problema quando o mesmo incidente acontecer várias vezes, quando uma falha grave não tiver causa clara imediata ou quando for preciso montar um plano de ação definitivo.",
    purpose: "Evitar que a equipe resolva o mesmo erro dezenas de vezes sem corrigir a origem.",
    whenToUse: "Após identificar incidentes repetidos ou falhas de alto impacto.",
    prerequisites: "Permissão `problems:write`.",
    steps: [
      "Observe se há incidentes recorrentes no mesmo sistema ou equipamento.",
      "Acesse 'Problemas' no menu lateral e crie um novo registro.",
      "Relacione os incidentes já ocorridos a esse problema.",
    ],
    howToVerify: "O problema entra na fila de investigação com prioridade definida.",
    commonIssues: [
      {
        problem: "Já sabemos a solução definitiva na hora.",
        solution: "Se for simples e pontual, resolva no próprio incidente; se exigir investigação e ações corretivas, registre o Problema.",
      },
    ],
    importantTip: "Não crie um Problema para toda pequena falha isolada; reserve para casos recorrentes ou graves.",
    keywords: ["quando criar problema", "incidentes recorrentes"],
    relatedSlugs: ["como-cadastrar-um-problema", "como-identificar-incidentes-repetidos"],
    sortOrder: 3,
  }),
  makeHelpArticle({
    slug: "como-cadastrar-um-problema",
    categorySlug: "problemas",
    title: "Como cadastrar um problema?",
    quickAnswer:
      "Acesse 'Problemas' no menu lateral, clique para criar novo problema, preencha título, descrição, impacto, urgência, categoria e salve.",
    purpose: "Iniciar formalmente uma investigação de causa raiz.",
    whenToUse: "Ao identificar uma falha recorrente ou sem causa conhecida.",
    prerequisites: "Permissão `problems:write`.",
    steps: [
      "Clique em 'Problemas' no menu lateral.",
      "Clique no botão de novo problema.",
      "Informe título, descrição detalhada dos sintomas, categoria, impacto e urgência.",
      "Se desejar, vincule o item da CMDB relacionado e salve.",
    ],
    howToVerify: "O problema aparecerá na lista com código próprio para iniciar a investigação.",
    commonIssues: [
      {
        problem: "Ainda não sei a causa raiz na hora de cadastrar.",
        solution: "Sem problemas: o campo de causa raiz começa como 'Desconhecida' e você vai preenchendo durante a investigação.",
      },
    ],
    importantTip: "Logo após cadastrar, vincule os incidentes que motivaram a abertura do problema.",
    keywords: ["cadastrar problema", "novo problema"],
    relatedSlugs: ["como-relacionar-incidentes-a-um-problema", "como-investigar-uma-causa"],
    sortOrder: 4,
  }),
  makeHelpArticle({
    slug: "como-relacionar-incidentes-a-um-problema",
    categorySlug: "problemas",
    title: "Como relacionar incidentes?",
    quickAnswer:
      "Abra a página de detalhes do problema em 'Problemas' e use a área de vínculo para associar os incidentes que têm ligação com aquela investigação.",
    purpose: "Reunir todas as ocorrências em um só lugar para medir o impacto real.",
    whenToUse: "Sempre que surgir um novo incidente causado por um problema que já está sendo investigado.",
    prerequisites: "Permissão `problems:write`.",
    steps: [
      "Acesse 'Problemas' e clique no problema desejado.",
      "Localize a seção de Incidentes Relacionados.",
      "Selecione o incidente na lista e confirme o vínculo.",
    ],
    howToVerify: "O incidente aparecerá listado dentro dos detalhes do problema.",
    commonIssues: [
      {
        problem: "Um incidente fechado pode ser vinculado?",
        solution: "Sim, você pode vincular incidentes anteriores para compor o histórico da investigação.",
      },
    ],
    importantTip: "Vincular incidentes ajuda a justificar o investimento na correção definitiva.",
    keywords: ["relacionar incidentes", "vincular incidente problema"],
    relatedSlugs: ["como-cadastrar-um-problema", "qual-a-diferenca-entre-incidente-e-problema"],
    sortOrder: 5,
  }),
  makeHelpArticle({
    slug: "como-investigar-uma-causa",
    categorySlug: "problemas",
    title: "Como investigar uma causa?",
    quickAnswer:
      "Abra o problema em 'Problemas' e use as ferramentas de análise disponíveis na tela: 5 Porquês, Diagrama de Ishikawa, linha do tempo e eventos relacionados.",
    purpose: "Guiar a equipe de forma organizada para não pular para conclusões erradas.",
    whenToUse: "Durante a análise de um problema aberto.",
    prerequisites: "Permissão `problems:write`.",
    steps: [
      "Abra o problema na lista de 'Problemas'.",
      "Escolha o método de investigação mais adequado (5 Porquês para casos diretos, ou Ishikawa quando houver várias possíveis causas).",
      "Preencha as etapas da análise e registre as evidências encontradas.",
      "Atualize o status da causa raiz (Desconhecida -> Provável -> Confirmada).",
    ],
    howToVerify: "Os dados da investigação ficam salvos na ficha do problema para toda a equipe consultar.",
    commonIssues: [
      {
        problem: "Não sei qual método escolher.",
        solution: "Comece pelos '5 Porquês' se for uma linha simples de acontecimentos; use 'Ishikawa' se envolver pessoas, processos e tecnologia ao mesmo tempo.",
      },
    ],
    importantTip: "Converse com quem enfrentou o erro na prática antes de concluir a investigação.",
    keywords: ["investigar causa", "analise problema", "rca"],
    relatedSlugs: ["o-que-sao-os-5-porques", "o-que-e-o-diagrama-de-ishikawa", "o-que-e-causa-raiz"],
    sortOrder: 6,
  }),
  makeHelpArticle({
    slug: "o-que-sao-os-5-porques",
    categorySlug: "problemas",
    title: "O que são os 5 Porquês?",
    quickAnswer:
      "É uma técnica simples de investigação onde você pergunta 'Por quê?' cinco vezes seguidas até sair do sintoma superficial e chegar na verdadeira origem do problema.",
    purpose: "Descobrir a causa real usando perguntas simples, sem complicação técnica.",
    whenToUse: "Ao investigar problemas do dia a dia dentro do módulo 'Problemas'.",
    prerequisites: "Nenhum.",
    steps: [
      "Exemplo cotidiano — O carro não ligou hoje de manhã:",
      "1. Por quê? Porque a bateria descarregou.",
      "2. Por quê? Porque o farol ficou aceso a noite toda.",
      "3. Por quê? Porque o motorista não ouviu o alerta sonoro.",
      "4. Por quê? Porque o aviso sonoro da porta estava quebrado.",
      "5. Por quê? Porque não foi feita a revisão elétrica no prazo.",
      "No Pandora Enterprise, abra o problema e preencha os 5 campos na aba/seção '5 Whys (5 Porquês)'.",
    ],
    howToVerify: "A sequência de respostas fica salva no problema mostrando claramente o caminho até a causa raiz.",
    commonIssues: [
      {
        problem: "Preciso preencher exatamente 5 se já achei na 3ª pergunta?",
        solution: "O número 5 é um guia; se chegar na causa raiz definitiva antes, registre claramente a conclusão.",
      },
    ],
    importantTip: "Foque no processo que falhou, nunca em procurar culpados pessoais.",
    keywords: ["5 porques", "5 whys", "cinco porques"],
    relatedSlugs: ["o-que-e-o-diagrama-de-ishikawa", "o-que-e-causa-raiz"],
    sortOrder: 7,
  }),
  makeHelpArticle({
    slug: "o-que-e-o-diagrama-de-ishikawa",
    categorySlug: "problemas",
    title: "O que é o diagrama de Ishikawa?",
    quickAnswer:
      "Também chamado de espinha de peixe, é uma forma de organizar todas as possíveis causas de um problema em 6 grupos: Pessoas, Processos, Tecnologia, Infraestrutura, Ambiente e Fornecedores.",
    purpose: "Garantir que você não esqueça nenhum lado da história ao investigar uma falha complexa.",
    whenToUse: "Quando um problema tiver vários fatores misturados.",
    prerequisites: "Aberto um registro no módulo 'Problemas'.",
    steps: [
      "Exemplo cotidiano — Um bolo solou no forno: em Pessoas (esqueceu o fermento?), Processos (abriu o forno cedo?), Tecnologia/Equipamento (forno desregulado?), Ambiente (dia muito frio?).",
      "No Pandora Enterprise, abra o problema e preencha as causas levantadas em cada uma das 6 categorias do Diagrama de Ishikawa.",
    ],
    howToVerify: "As causas organizadas por grupo ficam registradas nos detalhes do problema.",
    commonIssues: [
      {
        problem: "Não tenho causa em todas as 6 categorias.",
        solution: "Não é obrigatório preencher todas; preencha apenas onde houver fatores relevantes.",
      },
    ],
    importantTip: "Reúna pessoas de áreas diferentes para preencher o Ishikawa juntos — cada um vê um ângulo diferente.",
    keywords: ["ishikawa", "espinha de peixe", "diagrama"],
    relatedSlugs: ["o-que-sao-os-5-porques", "como-investigar-uma-causa"],
    sortOrder: 8,
  }),
  makeHelpArticle({
    slug: "o-que-e-causa-raiz",
    categorySlug: "problemas",
    title: "O que é causa raiz?",
    quickAnswer:
      "É o motivo original verdadeiro que faz o problema acontecer. Se você corrigir a causa raiz, os incidentes param de se repetir.",
    purpose: "Diferenciar um 'quebra-galho' da correção verdadeira.",
    whenToUse: "Ao concluir a investigação de um Problema.",
    prerequisites: "Nenhum.",
    steps: [
      "Sintoma: a internet cai toda tarde às 15h.",
      "Solução temporária: reiniciar o roteador.",
      "Causa raiz: fonte elétrica do roteador com defeito superaquecendo no calor da tarde.",
    ],
    howToVerify: "No módulo 'Problemas', você registra a descrição da causa raiz e muda o status dela para 'Confirmada'.",
    commonIssues: [
      {
        problem: "Ainda não temos certeza da causa.",
        solution: "Marque como 'Provável' enquanto realiza testes de confirmação.",
      },
    ],
    importantTip: "Só encerre um Problema depois de confirmar e tratar a causa raiz.",
    keywords: ["causa raiz", "origem problema", "root cause"],
    relatedSlugs: ["o-que-e-um-erro-conhecido", "como-registrar-a-solucao-definitiva"],
    sortOrder: 9,
  }),
  makeHelpArticle({
    slug: "o-que-e-um-erro-conhecido",
    categorySlug: "problemas",
    title: "O que é um erro conhecido?",
    quickAnswer:
      "É um problema cuja causa já foi identificada e que possui uma solução alternativa (workaround) documentada na Biblioteca de Erros Conhecidos (KEDB) para ajudar o suporte a agir rápido se acontecer de novo.",
    purpose: "Compartilhar o aprendizado imediatamente enquanto a correção definitiva ainda está sendo feita.",
    whenToUse: "Quando já se sabe o que causa a falha e como contorná-la.",
    prerequisites: "Problema em investigação.",
    steps: [
      "Abra o módulo 'Problemas' e acesse a aba da Biblioteca de Erros Conhecidos (KEDB) ou crie um erro conhecido direto dentro do problema.",
      "Registre o erro conhecido com sintomas, causa e solução alternativa.",
    ],
    howToVerify: "O erro conhecido fica disponível para consulta na aba KEDB do módulo Problemas.",
    commonIssues: [
      {
        problem: "O erro conhecido ainda está em rascunho.",
        solution: "Um perfil com permissão de aprovação KEDB (`problems:approve_kedb`) precisa publicá-lo.",
      },
    ],
    importantTip: "Registrar erros conhecidos reduz drasticamente o tempo de atendimento de futuros incidentes.",
    keywords: ["erro conhecido", "kedb", "biblioteca erros"],
    relatedSlugs: ["o-que-e-uma-solucao-alternativa", "o-que-e-causa-raiz"],
    sortOrder: 10,
  }),
  makeHelpArticle({
    slug: "o-que-e-uma-solucao-alternativa",
    categorySlug: "problemas",
    title: "O que é uma solução alternativa?",
    quickAnswer:
      "É um jeito provisório e seguro de fazer o trabalho continuar funcionando enquanto a correção definitiva ainda não fica pronta (também chamada de workaround).",
    purpose: "Não deixar o usuário parado esperando uma troca de peça ou atualização demorada.",
    whenToUse: "Quando a solução definitiva vai levar dias, mas existe um caminho provisório.",
    prerequisites: "Nenhum.",
    steps: [
      "Exemplo: a impressora do 2º andar quebrou e a peça chega em 3 dias. Solução alternativa: orientar a equipe a imprimir temporariamente na impressora do 1º andar.",
      "Registre esse passo a passo provisório no campo de Solução Alternativa do Problema ou do Erro Conhecido.",
    ],
    howToVerify: "Qualquer técnico que consultar o Problema ou KEDB verá a orientação provisória.",
    commonIssues: [
      {
        problem: "A solução alternativa virou permanente e esqueceram de consertar.",
        solution: "Mantenha o Problema aberto com um Plano de Ação até aplicar a solução definitiva.",
      },
    ],
    importantTip: "Explique a solução alternativa em linguagem simples para o usuário conseguir seguir.",
    keywords: ["solucao alternativa", "workaround", "contorno"],
    relatedSlugs: ["o-que-e-um-erro-conhecido", "como-registrar-a-solucao-definitiva"],
    sortOrder: 11,
  }),
  makeHelpArticle({
    slug: "como-criar-um-plano-de-acao-problema",
    categorySlug: "problemas",
    title: "Como criar um plano de ação?",
    quickAnswer:
      "Dentro dos detalhes do problema em 'Problemas', adicione itens no Plano de Ação informando o que precisa ser feito, quem é o responsável, prioridade e prazo.",
    purpose: "Transformar a descoberta da causa em tarefas concretas até resolver de vez.",
    whenToUse: "Após identificar a causa raiz ou provável de um problema.",
    prerequisites: "Permissão `problems:write`.",
    steps: [
      "Abra o problema na tela 'Problemas'.",
      "Acesse a seção de Plano de Ação / Ações Corretivas.",
      "Adicione cada tarefa necessária com descrição, responsável e data prevista.",
      "Salve.",
    ],
    howToVerify: "As ações aparecerão listadas com seu status de andamento.",
    commonIssues: [
      {
        problem: "A ação exige alterar um servidor importante.",
        solution: "Para alterações em produção, abra também uma Mudança no módulo 'Mudanças' para avaliação de risco e aprovação.",
      },
    ],
    importantTip: "Divida planos grandes em tarefas pequenas e com prazo definido.",
    keywords: ["plano de acao", "acoes corretivas", "tarefas problema"],
    relatedSlugs: ["como-acompanhar-acoes-corretivas", "como-criar-uma-mudanca"],
    sortOrder: 12,
  }),
  makeHelpArticle({
    slug: "como-acompanhar-acoes-corretivas",
    categorySlug: "problemas",
    title: "Como acompanhar ações corretivas?",
    quickAnswer:
      "Abra o problema em 'Problemas' e verifique a lista do Plano de Ação, atualizando o status de cada tarefa conforme ela avança até ser concluída.",
    purpose: "Garantir que as melhorias combinadas realmente saiam do papel.",
    whenToUse: "Em reuniões de acompanhamento ou revisões semanais de Problemas.",
    prerequisites: "Permissão de leitura/escrita em Problemas.",
    steps: [
      "Acesse 'Problemas' e abra o registro.",
      "Confira as datas e os status de cada ação corretiva.",
      "Atualize o status das tarefas concluídas.",
    ],
    howToVerify: "Quando todas as ações forem concluídas, o problema estará pronto para a solução definitiva.",
    commonIssues: [
      {
        problem: "Uma ação venceu o prazo.",
        solution: "Converse com o responsável para atualizar a previsão ou remover impedimentos.",
      },
    ],
    importantTip: "Não encerre o problema enquanto ainda houver ações corretivas pendentes.",
    keywords: ["acompanhar acoes", "acoes corretivas", "andamento plano"],
    relatedSlugs: ["como-criar-um-plano-de-acao-problema", "como-encerrar-um-problema"],
    sortOrder: 13,
  }),
  makeHelpArticle({
    slug: "como-registrar-a-solucao-definitiva",
    categorySlug: "problemas",
    title: "Como registrar a solução definitiva?",
    quickAnswer:
      "Nos detalhes do problema, registre o resumo da resolução definitiva aplicada e a justificativa de encerramento antes de fechar o problema.",
    purpose: "Documentar o que eliminou o problema de forma permanente.",
    whenToUse: "Depois que as ações corretivas forem executadas e validadas.",
    prerequisites: "Permissão `problems:close` (ou `problems:write` conforme etapa).",
    steps: [
      "Abra o problema em 'Problemas'.",
      "Preencha o resumo da solução definitiva aplicada.",
      "Confirme que os incidentes ligados a ele pararam de ocorrer.",
    ],
    howToVerify: "O resumo da solução fica gravado no histórico do problema.",
    commonIssues: [
      {
        problem: "Não consigo fechar o problema.",
        solution: "Verifique se seu perfil possui permissão `problems:close`.",
      },
    ],
    importantTip: "Se a solução definitiva ajudar outros usuários, crie também um artigo na Base de Conhecimento.",
    keywords: ["solucao definitiva", "resolucao problema", "fechar problema"],
    relatedSlugs: ["como-encerrar-um-problema", "o-que-e-uma-solucao-alternativa"],
    sortOrder: 14,
  }),
  makeHelpArticle({
    slug: "como-consultar-problemas-em-andamento",
    categorySlug: "problemas",
    title: "Como consultar problemas em andamento?",
    quickAnswer:
      "Acesse 'Problemas' no menu lateral e use os filtros de status para visualizar apenas os problemas abertos ou em investigação.",
    purpose: "Acompanhar todas as investigações ativas na organização.",
    whenToUse: "Para revisar o andamento das causas investigadas.",
    prerequisites: "Permissão `problems:read`.",
    steps: [
      "Clique em 'Problemas' no menu lateral.",
      "Observe o painel de indicadores no topo.",
      "Filtre a tabela por status em andamento/investigação.",
    ],
    howToVerify: "A lista exibirá os problemas ativos ordenados conforme os filtros.",
    commonIssues: [
      {
        problem: "A lista está vazia.",
        solution: "Limpe os filtros ou confira se já existe algum problema cadastrado.",
      },
    ],
    importantTip: "Priorize problemas que estejam gerando muitos incidentes repetidos.",
    keywords: ["consultar problemas", "problemas em andamento", "lista problemas"],
    relatedSlugs: ["como-acompanhar-acoes-corretivas", "como-encerrar-um-problema"],
    sortOrder: 15,
  }),
  makeHelpArticle({
    slug: "como-encerrar-um-problema",
    categorySlug: "problemas",
    title: "Como encerrar um problema?",
    quickAnswer:
      "Após confirmar a causa raiz e aplicar a solução definitiva, abra o problema, preencha o resumo da resolução e a justificativa de encerramento e conclua o fechamento.",
    purpose: "Finalizar formalmente a investigação mantendo o histórico completo para consultas futuras.",
    whenToUse: "Quando não houver mais ações pendentes e a falha estiver resolvida em definitivo.",
    prerequisites: "Permissão `problems:close`.",
    steps: [
      "Acesse 'Problemas' e abra o registro.",
      "Confirme que o plano de ação foi concluído.",
      "Preencha o resumo da resolução e a justificativa de encerramento.",
      "Clique para encerrar o problema.",
    ],
    howToVerify: "O status do problema mudará para encerrado/fechado.",
    commonIssues: [
      {
        problem: "O botão de encerrar está bloqueado.",
        solution: "Apenas perfis com permissão `problems:close` podem encerrar problemas.",
      },
    ],
    importantTip: "Revise se o Erro Conhecido (KEDB) vinculado precisa ser atualizado ou inativado após a correção definitiva.",
    keywords: ["encerrar problema", "fechar problema", "concluir investigacao"],
    relatedSlugs: ["como-registrar-a-solucao-definitiva", "como-consultar-problemas-em-andamento"],
    sortOrder: 16,
  }),

  // =========================================================================
  // 5.11 CHANGE MANAGEMENT — GESTÃO DE MUDANÇAS (21 artigos)
  // =========================================================================
  makeHelpArticle({
    slug: "o-que-e-uma-mudanca-em-ti",
    categorySlug: "mudancas",
    title: "O que é uma mudança em TI?",
    quickAnswer:
      "É qualquer alteração planejada em um sistema, servidor, rede ou equipamento importante — como atualizar um programa, trocar uma peça de servidor ou mudar uma regra de segurança.",
    purpose: "Garantir que alterações importantes sejam combinadas antes, com menos risco de derrubar o trabalho de ninguém.",
    whenToUse: "Antes de fazer atualizações ou modificações em sistemas e infraestrutura.",
    prerequisites: "Permissão de leitura ou escrita em Mudanças.",
    steps: [
      "Imagine que a equipe precisa atualizar um sistema utilizado por toda a empresa.",
      "Antes de realizar a atualização, registra no módulo 'Mudanças' o que será feito, quem pode ser afetado, quando ocorrerá e como voltar à versão anterior se algo der errado.",
    ],
    howToVerify: "No menu lateral 'Mudanças', ficam listadas todas as mudanças planejadas, aprovadas e executadas.",
    commonIssues: [
      {
        problem: "Preciso abrir uma mudança para trocar um mouse?",
        solution: "Não. Mudanças são para alterações em sistemas, redes, servidores ou serviços que podem afetar usuários.",
      },
    ],
    importantTip: "Planejar antes evita paradas inesperadas no meio do expediente.",
    keywords: ["o que e mudanca", "change management", "gestao de mudancas"],
    relatedSlugs: ["por-que-precisamos-registrar-mudancas", "como-criar-uma-mudanca"],
    sortOrder: 1,
  }),
  makeHelpArticle({
    slug: "por-que-precisamos-registrar-mudancas",
    categorySlug: "mudancas",
    title: "Por que precisamos registrar mudanças?",
    quickAnswer:
      "Para avaliar riscos antes de agir, evitar conflitos de horários entre duas alterações no mesmo dia, obter aprovação dos responsáveis e saber exatamente o que mudou se algo falhar depois.",
    purpose: "Reduzir falhas causadas por alterações sem aviso ou sem plano de volta.",
    whenToUse: "Sempre que uma alteração técnica puder afetar serviços ou usuários.",
    prerequisites: "Nenhum.",
    steps: [
      "Registrar o que vai mudar avisa toda a equipe.",
      "O sistema verifica automaticamente se há conflito de horário com outra mudança.",
      "Se algo der errado durante a execução, o plano de reversão já está pronto.",
    ],
    howToVerify: "Todas as mudanças ficam documentadas com aprovações e histórico.",
    commonIssues: [
      {
        problem: "Parece burocrático para coisas urgentes.",
        solution: "Para emergências reais existe o tipo 'Emergencial', que agiliza o fluxo mantendo o registro.",
      },
    ],
    importantTip: "Grande parte dos incidentes graves em empresas acontece logo após uma mudança mal planejada.",
    keywords: ["por que registrar mudancas", "importancia mudanca"],
    relatedSlugs: ["o-que-e-uma-mudanca-em-ti", "qual-a-diferenca-entre-mudanca-padrao-normal-e-emergencial"],
    sortOrder: 2,
  }),
  makeHelpArticle({
    slug: "como-criar-uma-mudanca",
    categorySlug: "mudancas",
    title: "Como criar uma mudança?",
    quickAnswer:
      "Acesse 'Mudanças' no menu lateral, clique para criar uma nova mudança, escolha o tipo (Padrão, Normal ou Emergencial), descreva o que será feito, defina a janela de horário e salve.",
    purpose: "Solicitar e planejar formalmente uma alteração.",
    whenToUse: "Antes de executar uma atualização, migração ou ajuste em ambiente produtivo.",
    prerequisites: "Permissão `changes:write`.",
    steps: [
      "Clique em 'Mudanças' no menu lateral.",
      "Clique no botão para criar uma nova mudança.",
      "Escolha o tipo (Padrão, Normal ou Emergencial).",
      "Preencha título, descrição, motivo, janela planejada (início e fim) e itens da CMDB afetados.",
      "Salve e complete o risco, plano de implementação e plano de rollback nos detalhes.",
    ],
    howToVerify: "A mudança aparecerá na lista com código próprio e verificação automática de conflito de horário.",
    commonIssues: [
      {
        problem: "Apareceu aviso de conflito de agenda.",
        solution: "Verifique qual outra mudança está marcada no mesmo horário e ajuste a janela se necessário.",
      },
    ],
    importantTip: "Sempre preencha o plano de reversão (rollback) antes de pedir aprovação.",
    keywords: ["criar mudanca", "nova mudanca", "rfc"],
    relatedSlugs: ["qual-a-diferenca-entre-mudanca-padrao-normal-e-emergencial", "como-definir-uma-janela-de-mudanca"],
    sortOrder: 3,
  }),
  makeHelpArticle({
    slug: "qual-a-diferenca-entre-mudanca-padrao-normal-e-emergencial",
    categorySlug: "mudancas",
    title: "Qual a diferença entre mudança padrão, normal e emergencial?",
    quickAnswer:
      "Padrão é uma alteração rotineira de baixo risco já conhecida; Normal é uma alteração planejada que precisa de avaliação de risco e aprovação; Emergencial é uma correção urgente para resolver uma parada grave.",
    purpose: "Usar o ritmo de aprovação adequado para cada situação.",
    whenToUse: "Ao criar uma nova mudança no módulo 'Mudanças'.",
    prerequisites: "Nenhum.",
    steps: [
      "Padrão (Standard): tarefa repetida e segura, com passos já testados.",
      "Normal: maioria das atualizações de sistemas e servidores; passa por análise de risco, janela e aprovação.",
      "Emergencial (Emergency): usada apenas quando um serviço crítico parou e não dá para esperar a reunião normal de aprovação.",
    ],
    howToVerify: "O tipo escolhido aparece em destaque na ficha da mudança.",
    commonIssues: [
      {
        problem: "Tudo virou mudança emergencial porque esqueceram de planejar antes.",
        solution: "Use Emergencial apenas para falhas reais urgentes; falta de planejamento deve ser tratada como Normal.",
      },
    ],
    importantTip: "Quanto melhor o planejamento, menos mudanças emergenciais a empresa precisa fazer.",
    keywords: ["mudanca padrao", "mudanca normal", "mudanca emergencial", "tipos mudanca"],
    relatedSlugs: ["como-criar-uma-mudanca", "o-que-e-o-cab"],
    sortOrder: 4,
  }),
  makeHelpArticle({
    slug: "como-descrever-uma-mudanca",
    categorySlug: "mudancas",
    title: "Como descrever uma mudança?",
    quickAnswer:
      "Explique em linguagem clara o que vai ser alterado, por que a mudança é necessária, quais sistemas ou setores podem sentir impacto e o resultado esperado.",
    purpose: "Permitir que aprovadores e gestores entendam a mudança sem precisar decifrar jargões.",
    whenToUse: "Ao preencher o formulário de criação da mudança.",
    prerequisites: "Nenhum.",
    steps: [
      "Escreva o objetivo (ex: 'Atualizar o sistema de vendas para a versão 2.4 para corrigir lentidão').",
      "Explique quem será afetado (ex: 'Vendedores não poderão emitir pedidos durante 15 minutos').",
      "Informe se haverá indisponibilidade (downtime) ou não.",
    ],
    howToVerify: "Qualquer aprovador conseguirá entender o risco e o benefício rapidamente.",
    commonIssues: [
      {
        problem: "A mudança foi devolvida por falta de informação.",
        solution: "Complete a descrição dizendo claramente o impacto para os usuários e os passos de retorno.",
      },
    ],
    importantTip: "Sempre informe se o sistema vai precisar ficar fora do ar e por quantos minutos.",
    keywords: ["descrever mudanca", "justificativa mudanca"],
    relatedSlugs: ["como-avaliar-o-impacto-de-uma-mudanca", "o-que-e-um-plano-de-implementacao"],
    sortOrder: 5,
  }),
  makeHelpArticle({
    slug: "o-que-e-avaliacao-de-risco",
    categorySlug: "mudancas",
    title: "O que é avaliação de risco?",
    quickAnswer:
      "É a análise feita antes da mudança para medir a chance de algo dar errado e o tamanho do prejuízo operacional, financeiro, de segurança ou de disponibilidade se falhar.",
    purpose: "Decidir quais cuidados extras, testes e aprovações são necessários antes de mexer no sistema.",
    whenToUse: "Antes de enviar uma mudança para aprovação.",
    prerequisites: "Mudança criada no módulo 'Mudanças'.",
    steps: [
      "Abra os detalhes da mudança.",
      "Acesse a seção de Avaliação de Risco.",
      "Avalie os impactos operacional, financeiro, de segurança, disponibilidade e desempenho, e indique se haverá parada (downtime).",
      "Salve a avaliação.",
    ],
    howToVerify: "O nível de risco calculado ficará visível na ficha da mudança.",
    commonIssues: [
      {
        problem: "O risco ficou alto.",
        solution: "Risco alto não impede a mudança, apenas exige testes prévios, janela fora do expediente e aprovação reforçada.",
      },
    ],
    importantTip: "Nunca subestime o risco apenas para aprovar mais rápido.",
    keywords: ["avaliacao de risco", "risco mudanca", "analise risco"],
    relatedSlugs: ["como-avaliar-o-impacto-de-uma-mudanca", "o-que-e-um-plano-de-rollback"],
    sortOrder: 6,
  }),
  makeHelpArticle({
    slug: "como-avaliar-o-impacto-de-uma-mudanca",
    categorySlug: "mudancas",
    title: "Como avaliar o impacto de uma mudança?",
    quickAnswer:
      "Consulte os relacionamentos dos equipamentos na CMDB para ver quais sistemas e pessoas dependem do item que será alterado, e registre isso na avaliação da mudança.",
    purpose: "Não ser pego de surpresa por um sistema que parou sem ninguém esperar.",
    whenToUse: "Durante o planejamento da mudança.",
    prerequisites: "Acesso à CMDB e ao módulo Mudanças.",
    steps: [
      "Veja quais itens da CMDB serão alterados.",
      "Confira na CMDB o que está ligado a eles (bancos de dados, aplicativos, serviços).",
      "Preencha na avaliação de risco da mudança quantos usuários e processos dependem desses serviços.",
    ],
    howToVerify: "Todos os serviços e itens impactados ficam listados na mudança.",
    commonIssues: [
      {
        problem: "Um serviço parou e não estava na lista de impacto.",
        solution: "Após resolver, atualize os relacionamentos na CMDB para que não aconteça de novo.",
      },
    ],
    importantTip: "Combine a mudança para horários fora do pico sempre que o impacto envolver muitas pessoas.",
    keywords: ["avaliar impacto", "impacto mudanca", "dependencias"],
    relatedSlugs: ["como-identificar-equipamentos-relacionados-a-um-servidor", "o-que-e-avaliacao-de-risco"],
    sortOrder: 7,
  }),
  makeHelpArticle({
    slug: "o-que-e-um-plano-de-implementacao",
    categorySlug: "mudancas",
    title: "O que é um plano de implementação?",
    quickAnswer:
      "É o roteiro passo a passo do que será executado durante a mudança, em ordem, com o responsável por cada tarefa e os testes para confirmar que funcionou.",
    purpose: "Evitar improvisos na hora de aplicar a alteração.",
    whenToUse: "Antes de iniciar a janela da mudança.",
    prerequisites: "Mudança criada no módulo 'Mudanças'.",
    steps: [
      "Abra a mudança e acesse a aba/seção de Plano de Implementação / Tarefas.",
      "Liste cada etapa na ordem certa (ex: 1. Fazer backup; 2. Parar serviço; 3. Atualizar; 4. Testar; 5. Liberar acesso).",
      "Defina quem executa cada etapa.",
    ],
    howToVerify: "Todas as tarefas ficam visíveis para acompanhamento durante a execução.",
    commonIssues: [
      {
        problem: "Esqueci de incluir a etapa de backup no início.",
        solution: "Inclua o backup sempre como uma das primeiras tarefas do plano.",
      },
    ],
    importantTip: "Um bom plano de implementação permite que até outro colega execute ou ajude se precisar.",
    keywords: ["plano de implementacao", "tarefas mudanca", "roteiro"],
    relatedSlugs: ["o-que-e-um-plano-de-rollback", "como-registrar-a-execucao-mudanca"],
    sortOrder: 8,
  }),
  makeHelpArticle({
    slug: "o-que-e-um-plano-de-rollback",
    categorySlug: "mudancas",
    title: "O que é um plano de rollback?",
    quickAnswer:
      "É o plano de volta atrás (reversão): as instruções exatas de como desfazer a mudança e voltar o sistema ao estado anterior que funcionava, caso algo dê errado.",
    purpose: "Proteger a empresa contra longas paradas se a atualização falhar.",
    whenToUse: "Em toda mudança antes da aprovação.",
    prerequisites: "Mudança criada no módulo 'Mudanças'.",
    steps: [
      "Nos detalhes da mudança, abra a seção de Plano de Rollback / Reversão.",
      "Descreva passo a passo como restaurar a versão anterior ou o backup.",
      "Informe quanto tempo leva para reverter e quem executa.",
    ],
    howToVerify: "O plano de rollback fica salvo e pronto para consulta imediata durante a janela.",
    commonIssues: [
      {
        problem: "Escrevi apenas 'Restaurar backup' sem explicar qual backup.",
        solution: "Seja específico: diga onde está o backup e como validar que voltou ao normal.",
      },
    ],
    importantTip: "Nunca comece uma mudança sem saber exatamente como voltar atrás.",
    keywords: ["plano de rollback", "reversao", "voltar atras"],
    relatedSlugs: ["por-que-precisamos-de-um-plano-de-reversao", "como-registrar-uma-mudanca-que-nao-deu-certo"],
    sortOrder: 9,
  }),
  makeHelpArticle({
    slug: "por-que-precisamos-de-um-plano-de-reversao",
    categorySlug: "mudancas",
    title: "Por que precisamos de um plano de reversão?",
    quickAnswer:
      "Porque imprevistos acontecem mesmo com testes. Ter um plano de reversão garante que, se a atualização falhar, a equipe consegue restaurar o sistema rápido em vez de ficar perdida tentando consertar sob pressão.",
    purpose: "Reduzir o tempo de indisponibilidade caso a mudança dê errado.",
    whenToUse: "Na etapa de planejamento de qualquer mudança.",
    prerequisites: "Nenhum.",
    steps: [
      "Defina antes da mudança qual é o 'horário limite': se não funcionar até tal hora, aciona a reversão.",
      "Garanta que o backup foi feito antes de começar.",
    ],
    howToVerify: "Os aprovadores conferem o plano de reversão antes de autorizar a mudança.",
    commonIssues: [
      {
        problem: "A mudança não permite voltar a versão do banco facilmente.",
        solution: "Nesse caso, o backup completo antes da mudança é obrigatório como plano de reversão.",
      },
    ],
    importantTip: "Definir um horário limite para reverter evita que a empresa fique parada até o dia seguinte.",
    keywords: ["por que plano reversao", "rollback", "seguranca mudanca"],
    relatedSlugs: ["o-que-e-um-plano-de-rollback", "o-que-e-avaliacao-de-risco"],
    sortOrder: 10,
  }),
  makeHelpArticle({
    slug: "como-definir-uma-janela-de-mudanca",
    categorySlug: "mudancas",
    title: "Como definir uma janela de mudança?",
    quickAnswer:
      "Ao criar ou editar a mudança, preencha a data e hora de início e término planejados. O sistema verifica automaticamente se há conflito com outra mudança no mesmo período.",
    purpose: "Escolher o melhor horário para não atrapalhar os usuários e evitar duas mudanças se chocando.",
    whenToUse: "Ao agendar qualquer mudança.",
    prerequisites: "Permissão `changes:write`.",
    steps: [
      "Escolha um horário com menos uso do sistema (como noite ou fim de semana, se aplicável).",
      "Preencha os campos de Início Planejado e Fim Planejado incluindo tempo para testes e eventual reversão.",
      "Salve e confira se não apareceu alerta de conflito de agenda.",
    ],
    howToVerify: "A janela aparece no cabeçalho da mudança e no calendário de conflitos.",
    commonIssues: [
      {
        problem: "A janela ficou curta demais.",
        solution: "Inclua sempre uma margem de segurança para testes finais.",
      },
    ],
    importantTip: "Avise os usuários afetados com antecedência sempre que houver parada prevista na janela.",
    keywords: ["janela de mudanca", "horario mudanca", "agendamento"],
    relatedSlugs: ["como-identificar-conflitos-entre-mudancas", "como-criar-uma-mudanca"],
    sortOrder: 11,
  }),
  makeHelpArticle({
    slug: "como-solicitar-aprovacao-mudanca",
    categorySlug: "mudancas",
    title: "Como solicitar aprovação?",
    quickAnswer:
      "Depois de preencher a mudança, a avaliação de risco, o plano de implementação e o plano de rollback, avance o status da mudança para a etapa de aprovação.",
    purpose: "Submeter a mudança para validação dos responsáveis antes de executar.",
    whenToUse: "Quando o planejamento estiver completo.",
    prerequisites: "Permissão `changes:write`.",
    steps: [
      "Confira se todos os campos e planos da mudança estão preenchidos.",
      "Nos detalhes da mudança, envie para revisão/aprovação.",
      "Aguarde o registro das aprovações necessárias.",
    ],
    howToVerify: "O status da mudança passa para aguardando aprovação.",
    commonIssues: [
      {
        problem: "Posso pedir para o Assistente de IA aprovar minha mudança?",
        solution: "Não. Aprovações de mudanças (CAB) são bloqueadas na IA e exigem decisão humana autorizada.",
      },
    ],
    importantTip: "Envie para aprovação com antecedência para dar tempo de os aprovadores lerem.",
    keywords: ["solicitar aprovacao", "enviar aprovacao mudanca"],
    relatedSlugs: ["o-que-e-o-cab", "quem-pode-aprovar-uma-mudanca"],
    sortOrder: 12,
  }),
  makeHelpArticle({
    slug: "o-que-e-o-cab",
    categorySlug: "mudancas",
    title: "O que é o CAB?",
    quickAnswer:
      "CAB (Comitê Consultivo de Mudanças) é o grupo de pessoas responsáveis por revisar mudanças importantes, conferir riscos e autorizar (ou pedir ajustes) antes da execução.",
    purpose: "Garantir que alterações de maior risco tenham mais de um par de olhos avaliando antes de ir ao ar.",
    whenToUse: "Em mudanças Normais de médio/alto impacto ou mudanças críticas.",
    prerequisites: "Nenhum.",
    steps: [
      "O CAB reúne visões de gestão, técnica, segurança e serviço.",
      "No Pandora Enterprise, as aprovações do CAB ficam registradas diretamente nos detalhes da mudança.",
    ],
    howToVerify: "Cada membro aprovador registra sua decisão (aprovada ou rejeitada) com data e comentário.",
    commonIssues: [
      {
        problem: "Toda mudança precisa do CAB?",
        solution: "Mudanças Padrão de baixo risco seguem fluxo simplificado; o CAB atua nas mudanças que exigem avaliação colegiada.",
      },
    ],
    importantTip: "A IA não substitui a aprovação formal de mudanças nem do CAB.",
    keywords: ["cab", "comite de mudancas", "aprovacao cab"],
    relatedSlugs: ["quem-pode-aprovar-uma-mudanca", "como-solicitar-aprovacao-mudanca"],
    sortOrder: 13,
  }),
  makeHelpArticle({
    slug: "quem-pode-aprovar-uma-mudanca",
    categorySlug: "mudancas",
    title: "Quem pode aprovar uma mudança?",
    quickAnswer:
      "Apenas usuários com permissão de aprovação de mudanças (`changes:approve` ou `changes:cab`), como Proprietários, Administradores, Gerentes ou membros autorizados do CAB.",
    purpose: "Garantir independência e responsabilidade nas autorizações.",
    whenToUse: "Ao verificar quem falta aprovar uma mudança pendente.",
    prerequisites: "Permissões configuradas por papel na organização.",
    steps: [
      "Veja nos detalhes da mudança quais etapas de aprovação estão pendentes (gerente, responsável técnico, dono do serviço, segurança, CAB).",
      "Os usuários com o papel autorizado clicam para aprovar ou solicitar ajustes.",
    ],
    howToVerify: "O nome do aprovador e o horário da aprovação aparecem registrados na mudança.",
    commonIssues: [
      {
        problem: "Sou Técnico e não vejo o botão de aprovar CAB.",
        solution: "Aprovação de mudanças e CAB é restrita a perfis com permissão de aprovação.",
      },
    ],
    importantTip: "É uma boa prática que quem executa a mudança não seja o único aprovador dela.",
    keywords: ["quem pode aprovar", "aprovador mudanca", "permissoes cab"],
    relatedSlugs: ["o-que-e-o-cab", "como-consultar-mudancas-pendentes"],
    sortOrder: 14,
  }),
  makeHelpArticle({
    slug: "como-consultar-mudancas-pendentes",
    categorySlug: "mudancas",
    title: "Como consultar mudanças pendentes?",
    quickAnswer:
      "Acesse 'Mudanças' no menu lateral e filtre pelo status de aprovação ou pendentes de execução para ver o que aguarda decisão ou janela.",
    purpose: "Evitar que mudanças fiquem paradas esperando aprovação.",
    whenToUse: "Diariamente por gestores e aprovadores.",
    prerequisites: "Permissão `changes:read`.",
    steps: [
      "Clique em 'Mudanças' no menu lateral.",
      "Observe os cartões no topo da tela e filtre por status.",
    ],
    howToVerify: "A lista exibe todas as mudanças aguardando aprovação ou execução.",
    commonIssues: [
      {
        problem: "Uma mudança venceu a janela sem ser aprovada.",
        solution: "Atualize a janela planejada para uma nova data antes de aprovar.",
      },
    ],
    importantTip: "Acompanhe as aprovações na véspera da janela programada.",
    keywords: ["mudancas pendentes", "aguardando aprovacao"],
    relatedSlugs: ["como-acompanhar-o-andamento-mudanca", "quem-pode-aprovar-uma-mudanca"],
    sortOrder: 15,
  }),
  makeHelpArticle({
    slug: "como-acompanhar-o-andamento-mudanca",
    categorySlug: "mudancas",
    title: "Como acompanhar o andamento?",
    quickAnswer:
      "Abra a mudança na lista de 'Mudanças' para acompanhar em tempo real a etapa atual, as aprovações já dadas e a conclusão de cada tarefa do plano de implementação.",
    purpose: "Dar visibilidade clara durante o planejamento e a execução.",
    whenToUse: "Antes, durante e depois da janela da mudança.",
    prerequisites: "Permissão `changes:read`.",
    steps: [
      "Acesse 'Mudanças' e clique no registro desejado.",
      "Confira o status no topo, as aprovações e o andamento das tarefas.",
    ],
    howToVerify: "Cada etapa concluída atualiza o progresso da mudança.",
    commonIssues: [
      {
        problem: "A mudança está em execução além do horário previsto.",
        solution: "Verifique nos comentários/tarefas se houve atraso ou se será necessário acionar o plano de reversão.",
      },
    ],
    importantTip: "Mantenha o status atualizado durante a execução para que outros gestores acompanhem.",
    keywords: ["andamento mudanca", "acompanhar mudanca", "progresso"],
    relatedSlugs: ["como-registrar-a-execucao-mudanca", "como-consultar-mudancas-pendentes"],
    sortOrder: 16,
  }),
  makeHelpArticle({
    slug: "como-registrar-a-execucao-mudanca",
    categorySlug: "mudancas",
    title: "Como registrar a execução?",
    quickAnswer:
      "Durante a janela aprovada, abra a mudança, marque as tarefas do plano de implementação conforme forem sendo feitas e atualize o status para Em Execução e depois Concluída.",
    purpose: "Deixar registrado o que realmente aconteceu na prática.",
    whenToUse: "No momento em que a equipe estiver aplicando a mudança.",
    prerequisites: "Mudança aprovada e permissão `changes:write`.",
    steps: [
      "Abra a mudança aprovada no início da janela.",
      "Mude o status para Em Execução.",
      "Vá marcando as tarefas concluídas e adicione observações se necessário.",
      "Ao finalizar os testes de validação, avance para a revisão pós-implementação/conclusão.",
    ],
    howToVerify: "O status e os horários reais de execução ficam gravados.",
    commonIssues: [
      {
        problem: "A mudança não foi aprovada ainda.",
        solution: "Não execute mudanças Normais antes de obter as aprovações exigidas.",
      },
    ],
    importantTip: "Sempre execute os testes finais antes de encerrar a janela.",
    keywords: ["registrar execucao", "executar mudanca", "implementar"],
    relatedSlugs: ["o-que-e-revisao-pos-implementacao", "como-registrar-uma-mudanca-que-nao-deu-certo"],
    sortOrder: 17,
  }),
  makeHelpArticle({
    slug: "como-registrar-uma-mudanca-que-nao-deu-certo",
    categorySlug: "mudancas",
    title: "Como registrar uma mudança que não deu certo?",
    quickAnswer:
      "Execute o plano de rollback para voltar o sistema ao normal, registre nos detalhes da mudança que houve falha/reversão e documente o motivo na revisão pós-implementação (PIR).",
    purpose: "Aprender com o ocorrido sem esconder erros e evitar que se repita.",
    whenToUse: "Quando uma mudança falhar nos testes ou precisar ser revertida.",
    prerequisites: "Permissão `changes:write`.",
    steps: [
      "Aplique imediatamente o Plano de Rollback para restaurar o serviço.",
      "Atualize o status da mudança indicando falha ou reversão.",
      "Registre na Revisão Pós-Implementação (PIR) o que aconteceu e o que precisa ser corrigido antes de tentar novamente.",
    ],
    howToVerify: "A mudança fica marcada com o resultado real e lições aprendidas.",
    commonIssues: [
      {
        problem: "A falha gerou queda de serviço para os usuários.",
        solution: "Registre também um Incidente se houver impacto ativo para acompanhar o restabelecimento.",
      },
    ],
    importantTip: "Reverter dentro da janela planejada é sinal de maturidade e controle, não de fracasso.",
    keywords: ["mudanca falhou", "nao deu certo", "reversao executada"],
    relatedSlugs: ["o-que-e-um-plano-de-rollback", "o-que-e-revisao-pos-implementacao"],
    sortOrder: 18,
  }),
  makeHelpArticle({
    slug: "o-que-e-revisao-pos-implementacao",
    categorySlug: "mudancas",
    title: "O que é revisão pós-implementação?",
    quickAnswer:
      "É a conferência final (PIR) feita após a mudança terminar, para confirmar se o objetivo foi atingido, se não surgiram efeitos colaterais e registrar lições aprendidas.",
    purpose: "Fechar o ciclo de melhoria contínua antes de encerrar a mudança.",
    whenToUse: "Logo após concluir ou reverter uma mudança.",
    prerequisites: "Mudança executada e permissão `changes:write`.",
    steps: [
      "Nos detalhes da mudança, abra a seção de Revisão Pós-Implementação (PIR).",
      "Informe se a mudança teve sucesso, se houve incidentes decorrentes e observações para futuras mudanças.",
      "Salve a revisão.",
    ],
    howToVerify: "A PIR fica salva permanentemente na ficha da mudança.",
    commonIssues: [
      {
        problem: "Esqueceram de preencher a PIR.",
        solution: "Crie o hábito de preencher a PIR no dia seguinte à mudança, após confirmar que tudo está estável.",
      },
    ],
    importantTip: "Uma PIR honesta ajuda toda a equipe a fazer mudanças melhores da próxima vez.",
    keywords: ["revisao pos implementacao", "pir", "licoes aprendidas"],
    relatedSlugs: ["como-registrar-a-execucao-mudanca", "como-consultar-o-historico-de-mudancas"],
    sortOrder: 19,
  }),
  makeHelpArticle({
    slug: "como-consultar-o-historico-de-mudancas",
    categorySlug: "mudancas",
    title: "Como consultar o histórico de mudanças?",
    quickAnswer:
      "Acesse 'Mudanças' no menu lateral e limpe os filtros (ou filtre por concluídas/fechadas) para ver todas as alterações já realizadas na organização.",
    purpose: "Descobrir rapidamente o que mudou recentemente quando algum sistema começar a se comportar de forma estranha.",
    whenToUse: "Ao investigar incidentes recentes ou em auditorias.",
    prerequisites: "Permissão `changes:read`.",
    steps: [
      "Clique em 'Mudanças' no menu lateral.",
      "Use a pesquisa ou os filtros de data/status para consultar mudanças passadas.",
      "Você também pode consultar dados consolidados em 'Relatórios' -> 'Por Módulo' -> 'Mudanças'.",
    ],
    howToVerify: "A lista mostra todas as mudanças anteriores com datas e resultados.",
    commonIssues: [
      {
        problem: "Não aparece uma mudança que fiz ontem.",
        solution: "Confira se não há filtro de status ativo escondendo mudanças já concluídas.",
      },
    ],
    importantTip: "Quando um sistema falhar sem explicação, uma das primeiras perguntas é: 'Houve alguma mudança ontem?'.",
    keywords: ["historico mudancas", "mudancas antigas", "auditoria mudancas"],
    relatedSlugs: ["o-que-e-revisao-pos-implementacao", "como-acompanhar-indicadores-de-mudancas-relatorios"],
    sortOrder: 20,
  }),
  makeHelpArticle({
    slug: "como-identificar-conflitos-entre-mudancas",
    categorySlug: "mudancas",
    title: "Como identificar conflitos entre mudanças?",
    quickAnswer:
      "O Pandora Enterprise detecta automaticamente conflitos de horário entre mudanças com janelas sobrepostas e exibe um alerta na mudança.",
    purpose: "Evitar que duas equipes mexam no mesmo ambiente ao mesmo tempo e causem falhas cruzadas.",
    whenToUse: "Ao definir ou aprovar a janela de uma mudança.",
    prerequisites: "Janelas de início e fim preenchidas nas mudanças.",
    steps: [
      "Ao preencher a janela planejada de uma mudança, observe se o sistema sinaliza conflito de agenda.",
      "Compare as janelas na lista de 'Mudanças' para decidir qual deve ser reagendada.",
    ],
    howToVerify: "Mudanças sem sobreposição de horário aparecem sem alerta de conflito.",
    commonIssues: [
      {
        problem: "Duas mudanças precisam acontecer na mesma noite.",
        solution: "Combine horários sequenciais (uma após a outra) para não haver sobreposição.",
      },
    ],
    importantTip: "Nunca aprove duas mudanças conflitantes no mesmo servidor para o mesmo horário.",
    keywords: ["conflitos mudancas", "sobreposicao janela", "agenda mudancas"],
    relatedSlugs: ["como-definir-uma-janela-de-mudanca", "como-criar-uma-mudanca"],
    sortOrder: 21,
  }),

  // =========================================================================
  // 5.12 KNOWLEDGE MANAGEMENT — BASE DE CONHECIMENTO (19 artigos)
  // =========================================================================
  makeHelpArticle({
    slug: "o-que-e-a-base-de-conhecimento",
    categorySlug: "base-conhecimento",
    title: "O que é a Base de Conhecimento?",
    quickAnswer:
      "A Base de Conhecimento é o repositório da sua organização para guardar manuais internos, procedimentos operacionais, políticas e soluções técnicas usadas pela equipe.",
    purpose:
      "Centralizar o conhecimento técnico e operacional da empresa para não depender apenas da memória das pessoas.",
    whenToUse:
      "Para consultar ou publicar procedimentos internos da organização (diferente desta Central de Ajuda, que ensina como usar o Pandora Enterprise).",
    prerequisites: "Permissão `knowledge:read`.",
    steps: [
      "No menu lateral esquerdo, clique em 'Base de conhecimento'.",
      "Navegue pelas abas Biblioteca, Favoritos e Administração.",
    ],
    howToVerify: "A tela 'Base de Conhecimento' abrirá mostrando os artigos e categorias da sua organização.",
    commonIssues: [
      {
        problem: "Qual a diferença entre a Base de Conhecimento e esta Central de Ajuda?",
        solution:
          "Esta Central de Ajuda ensina como usar os módulos do Pandora Enterprise. A Base de Conhecimento guarda os manuais, procedimentos e políticas próprias da sua empresa.",
      },
    ],
    importantTip: "Mantenha os procedimentos internos da sua empresa na Base de Conhecimento separados desta Central de Ajuda.",
    keywords: ["base de conhecimento", "knowledge management", "kb", "manuais internos"],
    relatedSlugs: ["para-que-serve-a-base-de-conhecimento", "como-pesquisar-um-artigo-kb"],
    sortOrder: 1,
  }),
  makeHelpArticle({
    slug: "para-que-serve-a-base-de-conhecimento",
    categorySlug: "base-conhecimento",
    title: "Para que serve?",
    quickAnswer:
      "Serve para registrar soluções que funcionaram, padronizar procedimentos da equipe de TI, guardar políticas internas e acelerar o atendimento de incidentes.",
    purpose: "Evitar retrabalho e preservar o conhecimento mesmo quando pessoas mudam de equipe.",
    whenToUse: "Sempre que resolver um problema novo ou criar um procedimento padrão.",
    prerequisites: "Acesso ao módulo 'Base de conhecimento'.",
    steps: [
      "Pesquise soluções antes de abrir ou atender um incidente.",
      "Documente novos procedimentos em artigos revisados e aprovados.",
    ],
    howToVerify: "Com o tempo, os artigos publicados reduzem o tempo médio de atendimento.",
    commonIssues: [
      {
        problem: "A Base de Conhecimento está vazia na nossa organização.",
        solution: "Cada organização constrói sua própria base conforme suas necessidades; comece documentando os 5 procedimentos mais comuns da equipe.",
      },
    ],
    importantTip: "Escreva artigos pensando em quem acabou de entrar na equipe.",
    keywords: ["para que serve kb", "documentacao interna"],
    relatedSlugs: ["o-que-e-a-base-de-conhecimento", "como-criar-um-artigo-kb"],
    sortOrder: 2,
  }),
  makeHelpArticle({
    slug: "como-pesquisar-um-artigo-kb",
    categorySlug: "base-conhecimento",
    title: "Como pesquisar um artigo?",
    quickAnswer:
      "Acesse 'Base de conhecimento' e digite palavras-chave, título ou código do artigo na barra de pesquisa, usando os filtros de categoria, tipo e status se precisar.",
    purpose: "Encontrar rapidamente um procedimento ou solução já documentada.",
    whenToUse: "Antes de iniciar uma investigação do zero.",
    prerequisites: "Permissão `knowledge:read`.",
    steps: [
      "Clique em 'Base de conhecimento' no menu lateral.",
      "Digite o termo desejado na caixa de busca.",
      "Use os seletores de Categoria, Tipo ou Status para refinar.",
    ],
    howToVerify: "Os artigos correspondentes aparecem imediatamente na lista.",
    commonIssues: [
      {
        problem: "Não encontrei o artigo que um colega mencionou.",
        solution: "Verifique se ele já foi publicado ou se está restrito a determinados perfis.",
      },
    ],
    importantTip: "Você também pode pesquisar artigos da Base de Conhecimento através do Assistente de IA.",
    keywords: ["pesquisar artigo", "buscar kb", "procurar manual"],
    relatedSlugs: ["como-encontrar-uma-solucao-kb", "como-pesquisar-artigos-base-conhecimento-ia"],
    sortOrder: 3,
  }),
  makeHelpArticle({
    slug: "como-encontrar-uma-solucao-kb",
    categorySlug: "base-conhecimento",
    title: "Como encontrar uma solução?",
    quickAnswer:
      "Pesquise pelos sintomas ou nome do sistema na 'Base de conhecimento' e filtre pelo tipo 'Troubleshooting', 'Solução de Contorno' ou 'Erro Conhecido'.",
    purpose: "Localizar passos já validados para resolver um erro.",
    whenToUse: "Ao atender um incidente ou tentar resolver uma dúvida técnica.",
    prerequisites: "Permissão `knowledge:read`.",
    steps: [
      "Entre em 'Base de conhecimento'.",
      "Busque pelo erro ou nome do programa.",
      "Filtre pelo tipo 'Troubleshooting' ou 'How-to' para ir direto às soluções práticas.",
    ],
    howToVerify: "Clique no artigo para ler o passo a passo completo.",
    commonIssues: [
      {
        problem: "Encontrei dois artigos parecidos.",
        solution: "Prefira o artigo mais recente ou o que tiver melhor avaliação da equipe.",
      },
    ],
    importantTip: "Se o artigo resolveu seu caso, clique em 'Útil' para destacá-lo para os colegas.",
    keywords: ["encontrar solucao", "troubleshooting", "solucao kb"],
    relatedSlugs: ["como-pesquisar-um-artigo-kb", "como-avaliar-um-artigo-kb"],
    sortOrder: 4,
  }),
  makeHelpArticle({
    slug: "como-criar-um-artigo-kb",
    categorySlug: "base-conhecimento",
    title: "Como criar um artigo?",
    quickAnswer:
      "Em 'Base de conhecimento', clique no botão para criar novo artigo, preencha título, resumo, conteúdo, tipo, categoria, nível de acesso e salve como rascunho ou envie para revisão.",
    purpose: "Documentar um procedimento ou solução para a organização.",
    whenToUse: "Quando tiver um passo a passo útil que outras pessoas também possam precisar.",
    prerequisites: "Permissão `knowledge:write`.",
    steps: [
      "Acesse 'Base de conhecimento' no menu lateral.",
      "Clique para adicionar um novo artigo.",
      "Preencha Título, Resumo, Conteúdo, Tipo, Categoria, Tags/Palavras-chave e Nível de Acesso.",
      "Escolha se deseja salvar como Rascunho ou enviar direto para Revisão.",
    ],
    howToVerify: "O artigo recebe um código automático (ex: KB-2026-0001) e aparece na listagem.",
    commonIssues: [
      {
        problem: "Quem pode ver o artigo que criei?",
        solution: "Depende do Nível de Acesso escolhido: Público na Organização, Restrito a Perfis Autorizados ou Uso Interno.",
      },
    ],
    importantTip: "Escreva títulos claros que respondam a uma pergunta ou descrevam exatamente o procedimento.",
    keywords: ["criar artigo", "novo artigo kb", "escrever manual"],
    relatedSlugs: ["como-editar-um-artigo-kb", "como-enviar-um-artigo-para-aprovacao"],
    sortOrder: 5,
  }),
  makeHelpArticle({
    slug: "como-editar-um-artigo-kb",
    categorySlug: "base-conhecimento",
    title: "Como editar um artigo?",
    quickAnswer:
      "Abra o artigo na 'Base de conhecimento', ative o modo de edição/nova versão, faça as alterações no título, resumo ou conteúdo, informe o motivo da mudança e salve.",
    purpose: "Corrigir ou melhorar artigos existentes mantendo o histórico de versões.",
    whenToUse: "Quando um procedimento mudar ou precisar de mais clareza.",
    prerequisites: "Permissão `knowledge:write`.",
    steps: [
      "Clique no artigo em 'Base de conhecimento' para abri-lo.",
      "Clique na opção de editar / criar nova versão.",
      "Altere os campos necessários e informe o motivo da atualização.",
      "Salve para gerar a nova versão.",
    ],
    howToVerify: "O número da versão aumentará e a versão anterior continuará salva no histórico.",
    commonIssues: [
      {
        problem: "Editei um artigo publicado e ele sumiu?",
        solution: "Verifique o status após criar nova versão; dependendo do fluxo, pode ser necessário publicar a nova versão.",
      },
    ],
    importantTip: "Sempre preencha o motivo da mudança para que todos saibam o que foi atualizado.",
    keywords: ["editar artigo", "alterar artigo kb", "nova versao"],
    relatedSlugs: ["como-atualizar-um-artigo-publicado", "como-consultar-versoes-anteriores-kb"],
    sortOrder: 6,
  }),
  makeHelpArticle({
    slug: "como-organizar-artigos-por-categoria-kb",
    categorySlug: "base-conhecimento",
    title: "Como organizar artigos por categoria?",
    quickAnswer:
      "Ao criar ou editar um artigo, selecione a categoria mais adequada. Administradores e gerentes podem criar novas categorias específicas da organização.",
    purpose: "Facilitar a navegação por assunto na Base de Conhecimento.",
    whenToUse: "Sempre que cadastrar um artigo novo ou revisar a estrutura da base.",
    prerequisites: "Permissão `knowledge:manage_categories` para criar categorias.",
    steps: [
      "Na tela 'Base de conhecimento', use o botão de gerenciar categorias (para quem tem permissão) para criar categorias novas se precisar.",
      "Em cada artigo, selecione a categoria correspondente no formulário.",
    ],
    howToVerify: "Os artigos aparecem agrupados e filtráveis pelas categorias escolhidas.",
    commonIssues: [
      {
        problem: "Já existem categorias globais prontas?",
        solution: "Sim, o sistema já traz categorias padrão (Hardware, Software, Redes, Segurança, etc.) e permite criar categorias extras da organização.",
      },
    ],
    importantTip: "Evite criar dezenas de categorias muito parecidas; prefira poucas categorias bem claras.",
    keywords: ["organizar categorias", "categorias kb", "gerenciar categorias"],
    relatedSlugs: ["como-criar-um-artigo-kb", "como-manter-a-documentacao-organizada"],
    sortOrder: 7,
  }),
  makeHelpArticle({
    slug: "o-que-significa-rascunho-kb",
    categorySlug: "base-conhecimento",
    title: "O que significa rascunho?",
    quickAnswer:
      "Rascunho significa que o artigo ainda está sendo escrito pelo autor e ainda não foi enviado para revisão nem publicado para leitura geral.",
    purpose: "Permitir escrever com calma sem mostrar texto incompleto para toda a empresa.",
    whenToUse: "Enquanto estiver redigindo ou revisando um novo artigo.",
    prerequisites: "Nenhum.",
    steps: [
      "Ao criar um artigo sem marcar 'Enviar para revisão', ele fica salvo como Rascunho.",
      "Quando estiver pronto, envie-o para revisão.",
    ],
    howToVerify: "O selo 'Rascunho' aparece ao lado do artigo.",
    commonIssues: [
      {
        problem: "Um colega com papel Visualizador não vê meu rascunho.",
        solution: "Isso é esperado: visualizadores veem apenas artigos publicados com acesso público na organização.",
      },
    ],
    importantTip: "Use o rascunho para montar a estrutura aos poucos antes de enviar para aprovação.",
    keywords: ["rascunho", "draft", "status artigo"],
    relatedSlugs: ["o-que-significa-em-revisao-kb", "como-enviar-um-artigo-para-aprovacao"],
    sortOrder: 8,
  }),
  makeHelpArticle({
    slug: "o-que-significa-em-revisao-kb",
    categorySlug: "base-conhecimento",
    title: "O que significa em revisão?",
    quickAnswer:
      "Significa que o autor já terminou de escrever o artigo e o enviou para que um revisor confira se o texto está correto e claro antes da aprovação e publicação.",
    purpose: "Garantir qualidade e precisão técnica antes de liberar o conteúdo.",
    whenToUse: "Após concluir a escrita de um rascunho.",
    prerequisites: "Nenhum.",
    steps: [
      "O artigo sai de Rascunho para Em Revisão.",
      "Um revisor autorizado lê o conteúdo e aprova para publicação ou devolve com comentários.",
    ],
    howToVerify: "O selo 'Em Revisão' fica visível no artigo.",
    commonIssues: [
      {
        problem: "O artigo está parado em revisão.",
        solution: "Avise um usuário com permissão de revisão (`knowledge:review`) para analisar.",
      },
    ],
    importantTip: "Uma boa revisão garante que não haja senhas ou dados sensíveis expostos no texto.",
    keywords: ["em revisao", "revisar artigo", "status revisao"],
    relatedSlugs: ["como-enviar-um-artigo-para-aprovacao", "quem-pode-aprovar-artigo-kb"],
    sortOrder: 9,
  }),
  makeHelpArticle({
    slug: "como-enviar-um-artigo-para-aprovacao",
    categorySlug: "base-conhecimento",
    title: "Como enviar um artigo para aprovação?",
    quickAnswer:
      "Abra o artigo em rascunho na 'Base de conhecimento' e use o botão de transição de fluxo para enviá-lo para revisão/aprovação.",
    purpose: "Colocar o artigo na fila dos revisores e aprovadores.",
    whenToUse: "Quando terminar de escrever e revisar seu texto.",
    prerequisites: "Permissão `knowledge:write`.",
    steps: [
      "Abra o artigo desejado na 'Base de conhecimento'.",
      "Localize as ações de fluxo de publicação.",
      "Clique para enviar para revisão/aprovação.",
    ],
    howToVerify: "O status do artigo muda para 'Em Revisão' ou 'Aguardando Aprovação'.",
    commonIssues: [
      {
        problem: "O botão não aparece.",
        solution: "Verifique se o artigo ainda está em Rascunho ou Rejeitado e se você tem permissão de escrita.",
      },
    ],
    importantTip: "Releia o texto em voz alta antes de enviar para ver se está fácil de entender.",
    keywords: ["enviar para aprovacao", "submeter artigo", "fluxo kb"],
    relatedSlugs: ["como-publicar-um-artigo-kb", "quem-pode-aprovar-artigo-kb"],
    sortOrder: 10,
  }),
  makeHelpArticle({
    slug: "como-publicar-um-artigo-kb",
    categorySlug: "base-conhecimento",
    title: "Como publicar um artigo?",
    quickAnswer:
      "Após o artigo ser revisado e aprovado, um usuário com permissão de publicação abre o artigo e clica em 'Publicar'.",
    purpose: "Tornar o artigo visível para o público-alvo definido na organização.",
    whenToUse: "Quando o artigo já estiver aprovado e pronto para uso.",
    prerequisites: "Permissão `knowledge:publish`.",
    steps: [
      "Abra o artigo aprovado na 'Base de conhecimento'.",
      "Nas ações de fluxo, clique em 'Publicar'.",
      "Opcionalmente, adicione um comentário de publicação.",
    ],
    howToVerify: "O selo muda para 'Publicado' com a data de publicação registrada.",
    commonIssues: [
      {
        problem: "Não consigo publicar meu próprio artigo.",
        solution: "Publicar exige a permissão `knowledge:publish` (Gerente, Administrador ou Proprietário).",
      },
    ],
    importantTip: "Confira o 'Nível de Acesso' antes de publicar (Público na Organização vs Uso Interno).",
    keywords: ["publicar artigo", "liberar artigo", "status publicado"],
    relatedSlugs: ["quem-pode-aprovar-artigo-kb", "como-atualizar-um-artigo-publicado"],
    sortOrder: 11,
  }),
  makeHelpArticle({
    slug: "quem-pode-aprovar-artigo-kb",
    categorySlug: "base-conhecimento",
    title: "Quem pode aprovar?",
    quickAnswer:
      "Usuários com permissão de revisão (`knowledge:review`) ou publicação (`knowledge:publish`), conforme os papéis configurados na organização (como Gerentes, Administradores e Proprietários; Técnicos também revisam conforme papel).",
    purpose: "Garantir que o conteúdo publicado tenha validação antes de chegar a todos.",
    whenToUse: "Quando quiser saber quem pode liberar um artigo pendente.",
    prerequisites: "Nenhum.",
    steps: [
      "Confira na tela 'Usuários' quem possui papel de Gerente, Administrador ou Proprietário.",
      "Peça a uma dessas pessoas para revisar e publicar o artigo.",
    ],
    howToVerify: "O histórico de revisões dentro do artigo mostra quem aprovou e quem publicou.",
    commonIssues: [
      {
        problem: "Sou Visualizador ou Analista; posso aprovar?",
        solution: "Não, esses perfis não possuem permissão de aprovação ou publicação.",
      },
    ],
    importantTip: "Definir revisores fixos na equipe agiliza a publicação de novos manuais.",
    keywords: ["quem pode aprovar", "revisor kb", "publicador"],
    relatedSlugs: ["como-publicar-um-artigo-kb", "como-enviar-um-artigo-para-aprovacao"],
    sortOrder: 12,
  }),
  makeHelpArticle({
    slug: "como-atualizar-um-artigo-publicado",
    categorySlug: "base-conhecimento",
    title: "Como atualizar um artigo publicado?",
    quickAnswer:
      "Abra o artigo publicado, crie uma nova versão editando o conteúdo e informando o motivo da atualização, e depois publique a nova versão.",
    purpose: "Manter os manuais em dia quando um processo ou tela mudar.",
    whenToUse: "Quando um artigo já publicado ficar desatualizado.",
    prerequisites: "Permissão `knowledge:write` (e `knowledge:publish` para republicar).",
    steps: [
      "Abra o artigo na 'Base de conhecimento'.",
      "Clique para editar / criar nova versão.",
      "Atualize as instruções, explique o motivo da alteração e salve.",
    ],
    howToVerify: "O número da versão avança e a data de atualização é renovada.",
    commonIssues: [
      {
        problem: "Preciso consultar o que estava escrito antes.",
        solution: "Todas as versões anteriores ficam guardadas na seção de histórico de versões do artigo.",
      },
    ],
    importantTip: "Registre sempre o motivo da atualização para facilitar auditorias futuras.",
    keywords: ["atualizar artigo publicado", "nova versao artigo"],
    relatedSlugs: ["como-consultar-versoes-anteriores-kb", "como-identificar-artigos-desatualizados"],
    sortOrder: 13,
  }),
  makeHelpArticle({
    slug: "como-consultar-versoes-anteriores-kb",
    categorySlug: "base-conhecimento",
    title: "Como consultar versões anteriores?",
    quickAnswer:
      "Na página de detalhes do artigo em 'Base de conhecimento', consulte a seção de Histórico de Versões para ver todas as edições passadas com autor, data e motivo.",
    purpose: "Rastrear como um procedimento evoluiu ao longo do tempo.",
    whenToUse: "Quando precisar comparar uma instrução antiga com a atual.",
    prerequisites: "Permissão `knowledge:read`.",
    steps: [
      "Abra o artigo na 'Base de conhecimento'.",
      "Role até a seção de Histórico de Versões.",
      "Visualize as versões numeradas (v1, v2, etc.) e seus motivos de alteração.",
    ],
    howToVerify: "Todas as versões ficam listadas em ordem da mais recente para a mais antiga.",
    commonIssues: [
      {
        problem: "O artigo só tem a versão 1.",
        solution: "Isso significa que ele ainda não foi editado desde a criação.",
      },
    ],
    importantTip: "O histórico de versões é imutável, garantindo segurança e rastreabilidade.",
    keywords: ["versoes anteriores", "historico versoes", "v1 v2"],
    relatedSlugs: ["como-atualizar-um-artigo-publicado", "como-editar-um-artigo-kb"],
    sortOrder: 14,
  }),
  makeHelpArticle({
    slug: "como-avaliar-um-artigo-kb",
    categorySlug: "base-conhecimento",
    title: "Como avaliar um artigo?",
    quickAnswer:
      "Ao final da leitura de um artigo na 'Base de conhecimento', clique nos botões de avaliação positiva ('Útil') ou negativa e, se desejar, deixe um comentário explicando o que pode melhorar.",
    purpose: "Ajudar os autores a saber quais artigos funcionam bem e quais precisam de revisão.",
    whenToUse: "Sempre que terminar de ler um artigo da Base de Conhecimento.",
    prerequisites: "Acesso de leitura ao artigo.",
    steps: [
      "Abra o artigo na 'Base de conhecimento'.",
      "Role até a área de avaliação (feedback).",
      "Clique em 'Útil' ou 'Não útil' e escreva um comentário opcional.",
    ],
    howToVerify: "Os contadores de avaliação do artigo são atualizados.",
    commonIssues: [
      {
        problem: "Dei avaliação negativa; alguém vê por quê?",
        solution: "Sim, se você deixar um comentário explicando o que faltou, o autor consegue corrigir muito mais rápido.",
      },
    ],
    importantTip: "Seu feedback é o jeito mais rápido de manter a Base de Conhecimento útil.",
    keywords: ["avaliar artigo", "feedback kb", "util"],
    relatedSlugs: ["como-favoritar-um-artigo-kb", "como-identificar-artigos-desatualizados"],
    sortOrder: 15,
  }),
  makeHelpArticle({
    slug: "como-favoritar-um-artigo-kb",
    categorySlug: "base-conhecimento",
    title: "Como favoritar um artigo?",
    quickAnswer:
      "Na lista ou dentro do artigo da 'Base de conhecimento', clique no ícone de estrela para salvá-lo na sua aba 'Favoritos'.",
    purpose: "Ter acesso com um clique aos manuais que você consulta toda semana.",
    whenToUse: "Quando encontrar um artigo muito útil para sua rotina.",
    prerequisites: "Permissão `knowledge:read`.",
    steps: [
      "Encontre o artigo na 'Base de conhecimento'.",
      "Clique no ícone de estrela.",
      "Para consultar depois, basta abrir a aba 'Favoritos' no topo da tela.",
    ],
    howToVerify: "A estrela fica preenchida e o artigo aparece na aba 'Favoritos'.",
    commonIssues: [
      {
        problem: "Meus favoritos aparecem para outros colegas?",
        solution: "Não. Os favoritos são pessoais de cada usuário.",
      },
    ],
    importantTip: "Favorite os procedimentos que você usa com mais frequência para economizar tempo.",
    keywords: ["favoritar artigo", "estrela", "favoritos kb"],
    relatedSlugs: ["como-pesquisar-um-artigo-kb", "como-avaliar-um-artigo-kb"],
    sortOrder: 16,
  }),
  makeHelpArticle({
    slug: "como-identificar-artigos-desatualizados",
    categorySlug: "base-conhecimento",
    title: "Como identificar artigos desatualizados?",
    quickAnswer:
      "Use o painel e a aba 'Administração' da 'Base de conhecimento', que destacam artigos com revisão vencida, expirados ou com muitas avaliações negativas.",
    purpose: "Evitar que a equipe siga instruções antigas que não funcionam mais.",
    whenToUse: "Em revisões mensais dos responsáveis pela documentação.",
    prerequisites: "Acesso à 'Base de conhecimento'.",
    steps: [
      "Acesse 'Base de conhecimento'.",
      "Confira os indicadores no painel superior (artigos vencendo revisão ou expirados) e a aba 'Administração'.",
      "Abra os artigos sinalizados para atualizar ou arquivar.",
    ],
    howToVerify: "Após atualizar e revisar, o prazo de próxima revisão é renovado.",
    commonIssues: [
      {
        problem: "Um artigo ainda serve, mas venceu o prazo de revisão.",
        solution: "Abra, confira se está tudo certo e registre uma revisão/atualização.",
      },
    ],
    importantTip: "Artigos antigos e incorretos atrapalham mais do que a falta de artigo — arquive o que não se usa mais.",
    keywords: ["artigos desatualizados", "revisao vencida", "expirados kb"],
    relatedSlugs: ["como-atualizar-um-artigo-publicado", "como-manter-a-documentacao-organizada"],
    sortOrder: 17,
  }),
  makeHelpArticle({
    slug: "como-consultar-artigos-relacionados-a-incidentes",
    categorySlug: "base-conhecimento",
    title: "Como consultar artigos relacionados a incidentes?",
    quickAnswer:
      "Abra o artigo na 'Base de conhecimento' e consulte a seção de Relacionamentos para ver incidentes, problemas, mudanças ou itens da CMDB vinculados a ele.",
    purpose: "Ligar a teoria (artigo) à prática (chamados resolvidos com aquele conhecimento).",
    whenToUse: "Para ver em quais atendimentos o artigo foi usado.",
    prerequisites: "Permissão `knowledge:read`.",
    steps: [
      "Acesse 'Base de conhecimento' e abra o artigo.",
      "Role até a seção de Relacionamentos.",
      "Veja os incidentes, problemas, mudanças ou CIs vinculados (ou adicione novos vínculos).",
    ],
    howToVerify: "Os registros vinculados aparecem listados com link.",
    commonIssues: [
      {
        problem: "Não há vínculos listados.",
        solution: "Os técnicos podem vincular incidentes diretamente na página de detalhes do artigo.",
      },
    ],
    importantTip: "Vincular artigos a incidentes mostra na prática quais manuais mais ajudam o suporte.",
    keywords: ["artigos relacionados incidentes", "vinculos kb"],
    relatedSlugs: ["como-encontrar-uma-solucao-kb", "o-que-e-a-base-de-conhecimento"],
    sortOrder: 18,
  }),
  makeHelpArticle({
    slug: "como-manter-a-documentacao-organizada",
    categorySlug: "base-conhecimento",
    title: "Como manter a documentação organizada?",
    quickAnswer:
      "Use categorias claras, preencha resumo e palavras-chave em todos os artigos, revise prazos periodicamente e arquive conteúdos obsoletos.",
    purpose: "Garantir que qualquer pessoa encontre o que precisa em poucos segundos.",
    whenToUse: "Como padrão contínuo da equipe.",
    prerequisites: "Participação dos autores e revisores da organização.",
    steps: [
      "Padronize títulos em forma de ação ou pergunta.",
      "Preencha sempre o Resumo e as Palavras-chave para melhorar a busca.",
      "Separe conteúdo operacional interno (na Base de Conhecimento) do conteúdo de uso da plataforma (na Central de Ajuda).",
      "Revise os artigos sinalizados como vencidos ou com feedback negativo.",
    ],
    howToVerify: "A busca retorna resultados precisos e com alta taxa de avaliações positivas.",
    commonIssues: [
      {
        problem: "Existem vários artigos repetidos sobre o mesmo assunto.",
        solution: "Una as informações no artigo melhor e arquive os antigos.",
      },
    ],
    importantTip: "Documentação curta, com passos numerados e linguagem simples é muito mais lida do que textos longos.",
    keywords: ["organizar documentacao", "boas praticas kb", "padrao"],
    relatedSlugs: ["como-organizar-artigos-por-categoria-kb", "como-identificar-artigos-desatualizados"],
    sortOrder: 19,
  }),
];
