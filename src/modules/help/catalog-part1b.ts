import { makeHelpArticle } from "./catalog-helper";
import { HelpArticleItem } from "./types";

export const CATALOG_PART_1B: HelpArticleItem[] = [
  // =========================================================================
  // 5.4 CMDB — CONFIGURATION MANAGEMENT DATABASE (34 artigos)
  // =========================================================================
  makeHelpArticle({
    slug: "o-que-e-a-cmdb",
    categorySlug: "cmdb",
    title: "O que é a CMDB?",
    quickAnswer:
      "A CMDB funciona como um cadastro organizado de tudo que faz parte da estrutura de tecnologia da organização. Nela podemos registrar computadores, servidores, equipamentos de rede, sistemas, aplicativos e outros componentes.",
    purpose:
      "Dar clareza sobre quais recursos de tecnologia existem na empresa e como eles dependem uns dos outros.",
    whenToUse:
      "Sempre que precisar consultar ou cadastrar um item da estrutura de tecnologia da empresa.",
    prerequisites: "Ter permissão de leitura ou escrita no módulo CMDB.",
    steps: [
      "No menu lateral esquerdo, clique em 'CMDB'.",
      "Veja a lista de itens cadastrados com código, nome, tipo, situação operacional e ciclo de vida.",
      "Clique em qualquer item para abrir seus detalhes técnicos e relacionamentos.",
    ],
    howToVerify:
      "A tela 'CMDB — Itens de Configuração' abrirá exibindo os itens da sua organização.",
    commonIssues: [
      {
        problem: "A lista da CMDB está vazia.",
        solution:
          "Isso significa que nenhum item foi cadastrado ainda na organização ativa. Use 'Novo item' ou o Agente de Inventário para começar.",
      },
    ],
    importantTip:
      "Exemplo prático: um servidor hospeda um sistema, e esse sistema utiliza um banco de dados. Na CMDB, você registra esses três elementos e liga um ao outro.",
    keywords: ["cmdb", "o que e cmdb", "itens de configuracao", "estrutura tecnologia"],
    relatedSlugs: ["para-que-serve-a-cmdb", "o-que-e-um-item-de-configuracao", "qual-a-diferenca-entre-ci-e-ativo"],
    sortOrder: 1,
  }),
  makeHelpArticle({
    slug: "para-que-serve-a-cmdb",
    categorySlug: "cmdb",
    title: "Para que serve a CMDB?",
    quickAnswer:
      "Ela serve para mapear a infraestrutura de tecnologia da empresa, mostrando não só cada equipamento ou sistema, mas também quem depende de quem caso algo pare de funcionar.",
    purpose:
      "Ajudar a equipe a resolver incidentes mais rápido e planejar mudanças sem causar surpresas em outros sistemas.",
    whenToUse:
      "Antes de atualizar um servidor, ao investigar uma falha ou ao documentar um novo sistema.",
    prerequisites: "Acesso ao módulo CMDB.",
    steps: [
      "Cadastre os equipamentos, sistemas e serviços importantes da empresa.",
      "Registre os relacionamentos entre eles (por exemplo, qual sistema roda em qual servidor).",
      "Consulte a CMDB ao abrir incidentes ou planejar mudanças para saber o que pode ser afetado.",
    ],
    howToVerify:
      "Ao abrir um item na CMDB, você consegue ver rapidamente os itens ligados a ele.",
    commonIssues: [
      {
        problem: "Os relacionamentos não aparecem.",
        solution:
          "Os relacionamentos precisam ser criados na aba '9. Relacionamentos' ao editar o item ou na página de detalhes dele.",
      },
    ],
    importantTip:
      "Quanto mais atualizada estiver a CMDB, mais fácil fica encontrar a causa de um problema.",
    keywords: ["para que serve cmdb", "finalidade cmdb", "impacto", "dependencias"],
    relatedSlugs: ["o-que-e-a-cmdb", "o-que-sao-relacionamentos-entre-itens"],
    sortOrder: 2,
  }),
  makeHelpArticle({
    slug: "o-que-e-um-item-de-configuracao",
    categorySlug: "cmdb",
    title: "O que é um item de configuração?",
    quickAnswer:
      "Um item de configuração (também chamado de CI) é qualquer componente de tecnologia importante que você quer controlar na CMDB, como um computador, servidor, roteador, aplicativo, banco de dados ou serviço de TI.",
    purpose:
      "Dar um nome padrão para cada peça que faz a tecnologia da empresa funcionar.",
    whenToUse: "Ao cadastrar ou consultar registros dentro do módulo CMDB.",
    prerequisites: "Nenhum.",
    steps: [
      "No Pandora Enterprise, existem 15 tipos de itens de configuração: Servidor, Servidor Virtual, Computador, Notebook, Dispositivo de Rede, Roteador, Firewall, Ponto de Acesso Wi-Fi, Impressora, Armazenamento, Dispositivo Móvel, Software, Aplicativo, Banco de Dados e Serviço de TI.",
      "Cada item recebe um código único na organização e ficha técnica própria.",
    ],
    howToVerify:
      "Cada linha exibida na tabela do módulo CMDB representa um item de configuração.",
    commonIssues: [
      {
        problem: "Não sei qual tipo escolher para um equipamento.",
        solution:
          "Escolha o tipo mais próximo da função real do item (por exemplo, Notebook para laptop, Dispositivo de Rede para switch).",
      },
    ],
    importantTip:
      "Não precisa cadastrar cabos simples ou mouses baratos na CMDB; foque nos itens que impactam o trabalho se falharem.",
    keywords: ["item de configuracao", "ci", "o que e ci", "tipos de ci"],
    relatedSlugs: ["qual-a-diferenca-entre-ci-e-ativo", "como-cadastrar-um-novo-item-na-cmdb"],
    sortOrder: 3,
  }),
  makeHelpArticle({
    slug: "qual-a-diferenca-entre-ci-e-ativo",
    categorySlug: "cmdb",
    title: "Qual a diferença entre um CI e um ativo?",
    quickAnswer:
      "O Ativo (no módulo Ativos) foca no controle patrimonial e financeiro (compra, nota fiscal, garantia, contrato, quem está usando). O CI (na CMDB) foca no funcionamento técnico e nas conexões com outros sistemas.",
    purpose:
      "Evitar confusão entre os módulos CMDB e Ativos.",
    whenToUse: "Sempre que for decidir onde cadastrar ou consultar uma informação.",
    prerequisites: "Nenhum.",
    steps: [
      "Use 'Ativos' para controlar nota fiscal, valor pago, fornecedor, garantia, contrato, centro de custo e movimentações de entrega.",
      "Use 'CMDB' para controlar endereço IP, sistema operacional, dependências entre servidores, bancos de dados e aplicativos.",
      "Você pode vincular um Ativo a um CI para que os dois mundos fiquem conectados.",
    ],
    howToVerify:
      "Na ficha do Ativo existe a aba 'Ciclo & Vínculo CI', mostrando se ele está ligado a um item da CMDB.",
    commonIssues: [
      {
        problem: "Preciso cadastrar um computador nos dois lugares?",
        solution:
          "Ao criar um ativo na tela 'Ativos', você pode marcar a opção de criar o CI vinculado automaticamente, evitando retrabalho.",
      },
    ],
    importantTip:
      "Pense assim: Ativo = dinheiro, nota fiscal e patrimônio. CI = funcionamento técnico e conexões.",
    keywords: ["diferenca ci e ativo", "cmdb vs ativos", "itam", "vinculo"],
    relatedSlugs: ["qual-a-diferenca-entre-cmdb-e-gestao-de-ativos", "como-relacionar-um-ativo-a-um-ci-da-cmdb"],
    sortOrder: 4,
  }),
  makeHelpArticle({
    slug: "como-cadastrar-um-novo-item-na-cmdb",
    categorySlug: "cmdb",
    title: "Como cadastrar um novo item na CMDB?",
    quickAnswer:
      "Acesse 'CMDB' no menu lateral, clique em 'Novo item' (ou botão de criação), escolha o tipo do item na aba '1. Classificação', preencha código e nome na aba '2. Identificação' e avance pelas abas para salvar.",
    purpose: "Registrar novos equipamentos, sistemas ou serviços na CMDB.",
    whenToUse: "Sempre que um novo recurso entrar em operação na empresa.",
    prerequisites: "Permissão de escrita na CMDB (`cmdb:write`).",
    steps: [
      "Clique em 'CMDB' no menu lateral.",
      "Clique no botão de novo cadastro na parte superior da tela.",
      "Na aba '1. Classificação', selecione o tipo correto (computador, servidor, roteador, aplicativo etc.).",
      "Na aba '2. Identificação', informe um código único (ex: SRV-001) e o nome do item.",
      "Preencha as demais abas conforme o que você tiver em mãos (Técnico, Rede, Operação, Segurança, Resp. & Local, Suporte).",
      "Clique em salvar para finalizar o cadastro.",
    ],
    howToVerify:
      "O item aparecerá imediatamente na lista da CMDB e poderá ser aberto para adicionar relacionamentos.",
    commonIssues: [
      {
        problem: "Apareceu erro dizendo que já existe um item com esse código.",
        solution:
          "Cada código na CMDB precisa ser único dentro da organização. Escolha outro código ou atualize o item já existente.",
      },
    ],
    importantTip:
      "Use um padrão simples de código (ex: NB-001 para notebooks, SRV-001 para servidores) para facilitar a busca.",
    keywords: ["cadastrar item cmdb", "novo ci", "adicionar cmdb"],
    relatedSlugs: ["como-evitar-cadastros-duplicados-cmdb", "como-associar-um-ci-a-outro-ci"],
    sortOrder: 5,
  }),
  makeHelpArticle({
    slug: "como-cadastrar-um-computador-cmdb",
    categorySlug: "cmdb",
    title: "Como cadastrar um computador?",
    quickAnswer:
      "Na CMDB, crie um novo item escolhendo o tipo 'Computador', informe o código e o nome do equipamento e preencha fabricante, modelo, sistema operacional e responsável.",
    purpose: "Manter o registro técnico dos computadores de mesa (desktops) na CMDB.",
    whenToUse: "Quando um computador for colocado em uso ou ainda não estiver no inventário.",
    prerequisites: "Permissão de escrita na CMDB (`cmdb:write`).",
    steps: [
      "Acesse 'CMDB' no menu lateral e clique para criar um novo item.",
      "Na aba '1. Classificação', escolha o tipo 'Computador'.",
      "Na aba '2. Identificação', digite o código (ex: PC-015) e o nome (ex: Desktop Recepção).",
      "Na aba '3. Técnico', informe fabricante, modelo, número de série e sistema operacional.",
      "Na aba '4. Rede', informe endereço IP ou nome na rede, se disponível.",
      "Na aba '7. Resp. & Local', informe quem usa e onde o computador fica.",
      "Salve o cadastro.",
    ],
    howToVerify:
      "O computador aparecerá na lista da CMDB com a categoria 'Computador'.",
    commonIssues: [
      {
        problem: "Temos dezenas de computadores; preciso cadastrar um por um?",
        solution:
          "Não. Você pode instalar o Agente de Inventário nos computadores para que eles enviem os dados automaticamente.",
      },
    ],
    importantTip:
      "Se o computador também precisa de controle de nota fiscal e garantia, cadastre-o em 'Ativos' marcando a opção de criar o CI vinculado.",
    keywords: ["cadastrar computador", "adicionar computador", "desktop", "pc"],
    relatedSlugs: ["como-cadastrar-um-notebook-cmdb", "o-que-e-o-agente-de-inventario"],
    sortOrder: 6,
  }),
  makeHelpArticle({
    slug: "como-cadastrar-um-notebook-cmdb",
    categorySlug: "cmdb",
    title: "Como cadastrar um notebook?",
    quickAnswer:
      "Na CMDB, crie um novo item escolhendo o tipo 'Notebook', preencha código, nome, dados técnicos (fabricante, modelo, sistema operacional) e quem está utilizando o aparelho.",
    purpose: "Controlar os notebooks da empresa na CMDB.",
    whenToUse: "Quando um novo notebook for entregue ou inventariado.",
    prerequisites: "Permissão de escrita na CMDB.",
    steps: [
      "Abra 'CMDB' e inicie um novo cadastro.",
      "Em '1. Classificação', selecione 'Notebook'.",
      "Em '2. Identificação', informe código e nome do notebook.",
      "Em '3. Técnico', preencha fabricante, modelo, número de série e sistema operacional.",
      "Em '7. Resp. & Local', informe o responsável atual e salve.",
    ],
    howToVerify: "O notebook ficará visível e pesquisável na listagem da CMDB.",
    commonIssues: [
      {
        problem: "O notebook mudou de funcionário.",
        solution: "Edite a aba '7. Resp. & Local' (e, se estiver em Ativos, registre a movimentação por lá).",
      },
    ],
    importantTip: "Anote sempre o número de série (etiqueta embaixo do aparelho) para evitar confusão entre modelos iguais.",
    keywords: ["cadastrar notebook", "laptop", "portatil"],
    relatedSlugs: ["como-cadastrar-um-computador-cmdb", "como-atribuir-um-equipamento-a-um-usuario"],
    sortOrder: 7,
  }),
  makeHelpArticle({
    slug: "como-cadastrar-um-servidor-fisico-cmdb",
    categorySlug: "cmdb",
    title: "Como cadastrar um servidor físico?",
    quickAnswer:
      "Na CMDB, crie um novo item com o tipo 'Servidor', preencha código, nome, especificações técnicas, IP na aba '4. Rede' e localização (sala/rack) na aba '7. Resp. & Local'.",
    purpose: "Documentar servidores físicos que sustentam sistemas e arquivos da empresa.",
    whenToUse: "Ao incluir um servidor físico na infraestrutura.",
    prerequisites: "Permissão de escrita na CMDB e dados básicos do servidor.",
    steps: [
      "Acesse 'CMDB' e clique para criar um novo item.",
      "Na aba '1. Classificação', selecione 'Servidor'.",
      "Na aba '2. Identificação', informe código (ex: SRV-FIS-01) e nome.",
      "Na aba '3. Técnico', preencha fabricante, modelo, memória, processador e sistema operacional.",
      "Na aba '4. Rede', registre o endereço IP principal e nome de rede.",
      "Na aba '7. Resp. & Local', informe a sala ou rack onde o servidor está instalado e salve.",
    ],
    howToVerify:
      "O servidor aparecerá na CMDB e você já poderá relacioná-lo aos sistemas ou servidores virtuais que rodam nele.",
    commonIssues: [
      {
        problem: "Não sei todos os dados técnicos agora.",
        solution:
          "Você pode salvar com os campos principais e completar depois ou usar o Agente de Inventário no servidor.",
      },
    ],
    importantTip:
      "Depois de salvar, adicione os relacionamentos para saber quais sistemas param se esse servidor precisar de manutenção.",
    keywords: ["cadastrar servidor", "servidor fisico", "server"],
    relatedSlugs: ["como-cadastrar-um-servidor-virtual-cmdb", "como-identificar-equipamentos-relacionados-a-um-servidor"],
    sortOrder: 8,
  }),
  makeHelpArticle({
    slug: "como-cadastrar-um-servidor-virtual-cmdb",
    categorySlug: "cmdb",
    title: "Como cadastrar um servidor virtual?",
    quickAnswer:
      "Crie um novo item na CMDB selecionando o tipo 'Servidor Virtual', informe nome, IP e sistema operacional, e depois relacione-o ao servidor físico ou ambiente onde ele está hospedado.",
    purpose: "Registrar máquinas virtuais separando o que é equipamento físico do que é servidor virtual.",
    whenToUse: "Quando criar uma nova máquina virtual na empresa ou na nuvem.",
    prerequisites: "Permissão de escrita na CMDB.",
    steps: [
      "Acesse 'CMDB' e clique para criar um novo item.",
      "Em '1. Classificação', escolha 'Servidor Virtual'.",
      "Preencha identificação, sistema operacional e dados de rede (IP).",
      "Salve o registro.",
      "Edite o item na aba '9. Relacionamentos' (ou na tela de detalhes) para ligá-lo ao servidor físico onde ele roda.",
    ],
    howToVerify:
      "O servidor virtual aparecerá na CMDB ligado ao servidor físico de origem.",
    commonIssues: [
      {
        problem: "Não consigo adicionar relacionamento durante a criação.",
        solution:
          "Os relacionamentos ficam disponíveis logo após salvar o item pela primeira vez, na edição ou na página de detalhes.",
      },
    ],
    importantTip:
      "Relacionar servidores virtuais ao servidor físico ajuda a saber quantas máquinas virtuais seriam afetadas se o equipamento físico desligar.",
    keywords: ["servidor virtual", "vm", "maquina virtual"],
    relatedSlugs: ["como-cadastrar-um-servidor-fisico-cmdb", "como-associar-um-ci-a-outro-ci"],
    sortOrder: 9,
  }),
  makeHelpArticle({
    slug: "como-cadastrar-um-roteador-cmdb",
    categorySlug: "cmdb",
    title: "Como cadastrar um roteador?",
    quickAnswer:
      "Crie um novo item na CMDB com o tipo 'Roteador', informe código, nome, fabricante, modelo, IP de gerenciamento na aba '4. Rede' e o local de instalação.",
    purpose: "Manter documentados os roteadores responsáveis pela internet e conexão entre redes.",
    whenToUse: "Ao instalar ou inventariar um roteador da organização.",
    prerequisites: "Permissão de escrita na CMDB.",
    steps: [
      "Vá em 'CMDB' e inicie um novo item.",
      "Em '1. Classificação', selecione 'Roteador'.",
      "Em '2. Identificação', preencha código e nome (ex: Roteador Matriz).",
      "Em '3. Técnico' e '4. Rede', informe fabricante, modelo e endereço IP.",
      "Em '7. Resp. & Local', registre o local físico e salve.",
    ],
    howToVerify: "O roteador aparecerá listado na CMDB com tipo 'Roteador'.",
    commonIssues: [
      {
        problem: "Onde coloco a senha de acesso ao roteador?",
        solution:
          "Nunca escreva senhas em campos de texto da CMDB. Credenciais técnicas de rede ficam no cofre de conectores do módulo Discovery.",
      },
    ],
    importantTip: "Mantenha o local físico bem descrito para que qualquer técnico encontre o aparelho rápido em caso de queda de internet.",
    keywords: ["cadastrar roteador", "router", "rede"],
    relatedSlugs: ["como-cadastrar-um-firewall-cmdb", "como-cadastrar-um-switch-cmdb"],
    sortOrder: 10,
  }),
  makeHelpArticle({
    slug: "como-cadastrar-um-firewall-cmdb",
    categorySlug: "cmdb",
    title: "Como cadastrar um firewall?",
    quickAnswer:
      "Na CMDB, crie um novo item escolhendo o tipo 'Firewall', preencha identificação, fabricante, modelo, IP de rede e dados de suporte ou contrato na aba '8. Suporte'.",
    purpose: "Documentar o equipamento de segurança responsável pela proteção da rede da empresa.",
    whenToUse: "Ao cadastrar equipamentos de segurança de rede.",
    prerequisites: "Permissão de escrita na CMDB.",
    steps: [
      "Acesse 'CMDB' e clique para criar novo item.",
      "Selecione o tipo 'Firewall' na aba '1. Classificação'.",
      "Preencha identificação, dados técnicos, IP na aba '4. Rede' e criticidade na aba '6. Segurança'.",
      "Salve o cadastro.",
    ],
    howToVerify: "O firewall ficará registrado na CMDB e pronto para ser relacionado a incidentes ou mudanças.",
    commonIssues: [
      {
        problem: "Preciso registrar a validade da licença do firewall.",
        solution:
          "Use a aba '8. Suporte' ou cadastre o contrato no módulo 'Ativos' vinculando-o ao CI.",
      },
    ],
    importantTip: "Marque a criticidade adequada na aba '5. Operação' ou '6. Segurança', pois falhas em firewalls costumam afetar toda a empresa.",
    keywords: ["cadastrar firewall", "seguranca rede"],
    relatedSlugs: ["como-cadastrar-um-roteador-cmdb", "como-preencher-dados-tecnicos-equipamento"],
    sortOrder: 11,
  }),
  makeHelpArticle({
    slug: "como-cadastrar-um-switch-cmdb",
    categorySlug: "cmdb",
    title: "Como cadastrar um switch?",
    quickAnswer:
      "Crie um novo item na CMDB selecionando o tipo 'Dispositivo de Rede' (usado para switches e equipamentos de rede), informe código, nome, IP e o rack/andar onde está instalado.",
    purpose: "Registrar os switches que distribuem os cabos de rede pelos setores.",
    whenToUse: "Ao inventariar a rede interna da organização.",
    prerequisites: "Permissão de escrita na CMDB.",
    steps: [
      "Acesse 'CMDB' e clique para adicionar um item.",
      "Na aba '1. Classificação', selecione 'Dispositivo de Rede' (indicado para switches).",
      "Em '2. Identificação', informe código e nome (ex: Switch Andar 2).",
      "Em '3. Técnico' e '4. Rede', preencha fabricante, modelo e IP.",
      "Em '7. Resp. & Local', informe o rack ou sala e salve.",
    ],
    howToVerify: "O switch aparecerá na listagem da CMDB.",
    commonIssues: [
      {
        problem: "Não encontrei um tipo escrito exatamente 'Switch'.",
        solution:
          "No Pandora Enterprise, switches são cadastrados no tipo 'Dispositivo de Rede'.",
      },
    ],
    importantTip: "Relacione o switch ao roteador ou firewall principal para enxergar o caminho da rede.",
    keywords: ["cadastrar switch", "dispositivo de rede", "rack"],
    relatedSlugs: ["como-cadastrar-um-roteador-cmdb", "como-cadastrar-um-ponto-de-acesso-wifi-cmdb"],
    sortOrder: 12,
  }),
  makeHelpArticle({
    slug: "como-cadastrar-um-ponto-de-acesso-wifi-cmdb",
    categorySlug: "cmdb",
    title: "Como cadastrar um ponto de acesso Wi-Fi?",
    quickAnswer:
      "Na CMDB, crie um novo item escolhendo o tipo 'Ponto de Acesso Wi-Fi', informe identificação, fabricante, modelo, IP e a área física que ele atende.",
    purpose: "Controlar as antenas e pontos de Wi-Fi espalhados pela empresa.",
    whenToUse: "Ao instalar novos pontos de Wi-Fi ou organizar os existentes.",
    prerequisites: "Permissão de escrita na CMDB.",
    steps: [
      "Acesse 'CMDB' e inicie um novo cadastro.",
      "Em '1. Classificação', selecione 'Ponto de Acesso Wi-Fi'.",
      "Preencha código, nome (ex: Wi-Fi Sala de Reunião), dados técnicos e IP.",
      "Informe a localização exata na aba '7. Resp. & Local' e salve.",
    ],
    howToVerify: "O ponto de acesso aparecerá na lista da CMDB.",
    commonIssues: [
      {
        problem: "Existem vários aparelhos iguais no prédio.",
        solution:
          "Coloque o nome do setor ou andar no nome do item para diferenciar facilmente.",
      },
    ],
    importantTip: "Registrar o local exato facilita muito quando alguém reclama de sinal fraco em uma sala.",
    keywords: ["wifi", "wi-fi", "ponto de acesso", "access point", "antena"],
    relatedSlugs: ["como-cadastrar-um-switch-cmdb", "como-informar-a-localizacao-de-um-equipamento"],
    sortOrder: 13,
  }),
  makeHelpArticle({
    slug: "como-cadastrar-uma-impressora-cmdb",
    categorySlug: "cmdb",
    title: "Como cadastrar uma impressora?",
    quickAnswer:
      "Crie um novo item na CMDB com o tipo 'Impressora', preencha código, nome, fabricante, modelo, endereço IP (se for de rede) e setor onde está instalada.",
    purpose: "Facilitar o atendimento quando uma impressora falha ou precisa de suporte.",
    whenToUse: "Ao instalar uma impressora nova ou catalogar as da empresa.",
    prerequisites: "Permissão de escrita na CMDB.",
    steps: [
      "Acesse 'CMDB' e clique para criar novo item.",
      "Em '1. Classificação', selecione 'Impressora'.",
      "Informe código, nome (ex: Impressora Financeiro), fabricante e modelo.",
      "Se a impressora estiver ligada na rede, preencha o IP na aba '4. Rede'.",
      "Informe o setor/sala na aba '7. Resp. & Local' e salve.",
    ],
    howToVerify: "A impressora aparecerá na CMDB e poderá ser vinculada a incidentes.",
    commonIssues: [
      {
        problem: "A impressora é alugada (outsourcing).",
        solution:
          "Você pode registrá-la normalmente e anotar o fornecedor e contrato na aba '8. Suporte' ou em 'Ativos'.",
      },
    ],
    importantTip: "Informar o modelo exato ajuda na compra de toners e abertura de chamados.",
    keywords: ["cadastrar impressora", "printer", "multifuncional"],
    relatedSlugs: ["como-registrar-o-endereco-ip", "como-relacionar-um-incidente-a-um-equipamento"],
    sortOrder: 14,
  }),
  makeHelpArticle({
    slug: "como-cadastrar-um-equipamento-de-armazenamento-cmdb",
    categorySlug: "cmdb",
    title: "Como cadastrar um equipamento de armazenamento?",
    quickAnswer:
      "Na CMDB, crie um novo item escolhendo o tipo 'Armazenamento' (para NAS, SAN ou storages), preencha identificação, capacidade/dados técnicos, IP e localização.",
    purpose: "Controlar onde ficam guardados os arquivos e backups da organização.",
    whenToUse: "Ao cadastrar storages, NAS ou unidades centrais de armazenamento.",
    prerequisites: "Permissão de escrita na CMDB.",
    steps: [
      "Abra 'CMDB' e inicie um novo cadastro.",
      "Na aba '1. Classificação', escolha 'Armazenamento'.",
      "Preencha código, nome, fabricante, modelo, IP de rede e localização.",
      "Salve o item.",
    ],
    howToVerify: "O item ficará listado na CMDB sob o tipo 'Armazenamento'.",
    commonIssues: [
      {
        problem: "Devo cadastrar pendrives comuns aqui?",
        solution:
          "Não é necessário. Use 'Armazenamento' para equipamentos compartilhados de rede ou backup.",
      },
    ],
    importantTip: "Relacione o equipamento de armazenamento aos servidores que gravam backups ou dados nele.",
    keywords: ["armazenamento", "storage", "nas", "backup"],
    relatedSlugs: ["como-cadastrar-um-servidor-fisico-cmdb", "o-que-sao-relacionamentos-entre-itens"],
    sortOrder: 15,
  }),
  makeHelpArticle({
    slug: "como-cadastrar-um-dispositivo-movel-cmdb",
    categorySlug: "cmdb",
    title: "Como cadastrar um dispositivo móvel?",
    quickAnswer:
      "Crie um novo item na CMDB escolhendo o tipo 'Dispositivo Móvel' (para celulares e tablets corporativos), preencha marca, modelo, sistema operacional e o colaborador responsável.",
    purpose: "Controlar celulares e tablets pertencentes à empresa.",
    whenToUse: "Quando um celular ou tablet corporativo for entregue a um colaborador.",
    prerequisites: "Permissão de escrita na CMDB.",
    steps: [
      "Acesse 'CMDB' e clique para criar um novo item.",
      "Em '1. Classificação', selecione 'Dispositivo Móvel'.",
      "Preencha código, nome, fabricante, modelo e sistema operacional (Android ou iOS).",
      "Informe o responsável na aba '7. Resp. & Local' e salve.",
    ],
    howToVerify: "O dispositivo aparecerá na lista da CMDB.",
    commonIssues: [
      {
        problem: "Preciso controlar também a nota fiscal e o valor do celular.",
        solution:
          "Cadastre também no módulo 'Ativos' para manter os dados fiscais e termos de entrega.",
      },
    ],
    importantTip: "Anote sempre o número de série ou IMEI nos detalhes técnicos para casos de perda ou troca.",
    keywords: ["dispositivo movel", "celular", "tablet", "smartphone"],
    relatedSlugs: ["como-atribuir-um-equipamento-a-um-usuario", "como-cadastrar-um-novo-ativo"],
    sortOrder: 16,
  }),
  makeHelpArticle({
    slug: "como-cadastrar-um-aplicativo-cmdb",
    categorySlug: "cmdb",
    title: "Como cadastrar um aplicativo?",
    quickAnswer:
      "Na CMDB, crie um novo item escolhendo o tipo 'Aplicativo', informe código, nome do sistema (ex: ERP Financeiro), versão, responsável e depois relacione ao servidor e ao banco de dados.",
    purpose: "Mapear os sistemas e aplicativos que a empresa usa no dia a dia.",
    whenToUse: "Ao documentar sistemas internos, ERPs, CRMs ou aplicativos corporativos.",
    prerequisites: "Permissão de escrita na CMDB.",
    steps: [
      "Acesse 'CMDB' e clique para criar novo item.",
      "Na aba '1. Classificação', escolha 'Aplicativo' (ou 'Software').",
      "Informe código, nome e descrição na aba '2. Identificação'.",
      "Preencha versão, fornecedor/responsável e criticidade nas abas seguintes.",
      "Salve e adicione relacionamentos com o servidor e o banco de dados que o aplicativo usa.",
    ],
    howToVerify:
      "O aplicativo ficará visível na CMDB e conectado à infraestrutura onde ele roda.",
    commonIssues: [
      {
        problem: "Qual a diferença entre cadastrar aqui e em 'Softwares (SAM)'?",
        solution:
          "Em 'Softwares (SAM)' você controla licenças compradas e instalações em massa. Na CMDB, você mapeia o sistema e suas dependências técnicas.",
      },
    ],
    importantTip: "Sempre ligue o aplicativo ao Serviço de TI correspondente para facilitar análises de impacto.",
    keywords: ["cadastrar aplicativo", "sistema", "erp", "crm"],
    relatedSlugs: ["como-cadastrar-um-banco-de-dados-cmdb", "como-cadastrar-um-servico-de-ti-cmdb"],
    sortOrder: 17,
  }),
  makeHelpArticle({
    slug: "como-cadastrar-um-banco-de-dados-cmdb",
    categorySlug: "cmdb",
    title: "Como cadastrar um banco de dados?",
    quickAnswer:
      "Crie um novo item na CMDB selecionando o tipo 'Banco de Dados', informe código, nome, tecnologia/versão e relacione-o ao servidor onde está hospedado e aos aplicativos que o utilizam.",
    purpose: "Documentar onde os dados críticos dos sistemas ficam armazenados.",
    whenToUse: "Ao mapear sistemas corporativos na CMDB.",
    prerequisites: "Permissão de escrita na CMDB.",
    steps: [
      "Vá em 'CMDB' e crie um novo item.",
      "Em '1. Classificação', selecione 'Banco de Dados'.",
      "Preencha código, nome (ex: BD Principal Vendas) e informações técnicas.",
      "Salve e, em seguida, crie os relacionamentos com o servidor e o aplicativo.",
    ],
    howToVerify: "O banco de dados aparecerá na CMDB com seus vínculos configurados.",
    commonIssues: [
      {
        problem: "Não sei o nome técnico do banco.",
        solution:
          "Use o nome pelo qual o sistema é conhecido na empresa e peça apoio à equipe de TI para completar os dados técnicos se necessário.",
      },
    ],
    importantTip: "Nunca coloque senhas de banco de dados na descrição do item.",
    keywords: ["banco de dados", "database", "bd"],
    relatedSlugs: ["como-cadastrar-um-aplicativo-cmdb", "o-que-sao-relacionamentos-entre-itens"],
    sortOrder: 18,
  }),
  makeHelpArticle({
    slug: "como-cadastrar-um-servico-de-ti-cmdb",
    categorySlug: "cmdb",
    title: "Como cadastrar um serviço de TI?",
    quickAnswer:
      "Na CMDB, crie um novo item escolhendo o tipo 'Serviço de TI', informe código, nome do serviço (ex: E-mail Corporativo ou Folha de Pagamento) e relacione aos aplicativos e servidores que o sustentam.",
    purpose: "Representar o serviço entregue aos usuários e ligá-lo aos equipamentos técnicos.",
    whenToUse: "Para conectar a visão de negócio (o serviço que o usuário usa) à infraestrutura técnica.",
    prerequisites: "Permissão de escrita na CMDB.",
    steps: [
      "Abra 'CMDB' e clique para criar um novo item.",
      "Em '1. Classificação', escolha 'Serviço de TI'.",
      "Informe código, nome e o responsável pelo serviço.",
      "Salve e relacione o serviço aos aplicativos, bancos de dados e servidores correspondentes.",
    ],
    howToVerify: "O serviço aparecerá na CMDB e poderá ser vinculado a incidentes e ao Catálogo de Serviços.",
    commonIssues: [
      {
        problem: "Qual a diferença entre 'Serviço de TI' na CMDB e 'Serviços' no menu lateral?",
        solution:
          "No menu 'Serviços' fica o Catálogo de Serviços para consulta geral; na CMDB, o 'Serviço de TI' serve para mapear dependências técnicas.",
      },
    ],
    importantTip: "Relacionar serviços na CMDB ajuda a responder rápido: 'Se este servidor desligar, quais serviços param?'.",
    keywords: ["servico de ti", "service ci", "cmdb servico"],
    relatedSlugs: ["o-que-e-o-catalogo-de-servicos", "o-que-sao-relacionamentos-entre-itens"],
    sortOrder: 19,
  }),
  makeHelpArticle({
    slug: "como-preencher-dados-tecnicos-equipamento",
    categorySlug: "cmdb",
    title: "Como preencher os dados técnicos de um equipamento?",
    quickAnswer:
      "Ao criar ou editar um item na CMDB, acesse a aba '3. Técnico' e preencha apenas os campos que se aplicam ao equipamento (como fabricante, modelo, número de série, sistema operacional, CPU e memória).",
    purpose: "Deixar o cadastro completo e fácil de consultar durante atendimentos.",
    whenToUse: "No cadastro inicial ou na atualização de um equipamento na CMDB.",
    prerequisites: "Ter os dados do equipamento ou coleta via agente.",
    steps: [
      "Abra o formulário de criação ou edição de um item na CMDB.",
      "Clique na aba '3. Técnico'.",
      "Preencha os campos exibidos para o tipo escolhido (o formulário adapta os campos conforme o tipo).",
      "Salve as alterações.",
    ],
    howToVerify: "Os dados técnicos ficarão visíveis na página de detalhes do item.",
    commonIssues: [
      {
        problem: "Não tenho todas as informações técnicas.",
        solution:
          "Deixe os campos desconhecidos em branco por enquanto; você pode editar o item depois quando tiver os dados.",
      },
    ],
    importantTip: "Se o Agente de Inventário estiver instalado no computador ou servidor, ele preenche os dados técnicos automaticamente.",
    keywords: ["dados tecnicos", "especificacoes", "aba tecnico", "hardware"],
    relatedSlugs: ["como-preencher-informacoes-de-fabricante-e-modelo", "como-registrar-o-sistema-operacional"],
    sortOrder: 20,
  }),
  makeHelpArticle({
    slug: "como-preencher-informacoes-de-fabricante-e-modelo",
    categorySlug: "cmdb",
    title: "Como preencher informações de fabricante e modelo?",
    quickAnswer:
      "Na aba '3. Técnico' (ou na aba '1. Identificação' em Ativos), digite a marca no campo Fabricante (ex: Dell, HP, Lenovo) e o nome do modelo no campo Modelo.",
    purpose: "Padronizar a identificação dos aparelhos para facilitar compras, garantias e suporte.",
    whenToUse: "Sempre que cadastrar ou atualizar um equipamento físico.",
    prerequisites: "Saber a marca e o modelo do equipamento (geralmente na etiqueta do aparelho).",
    steps: [
      "Abra o item na CMDB para editar.",
      "Vá até a aba '3. Técnico'.",
      "Preencha o campo 'Fabricante' com o nome padrão da marca.",
      "Preencha o campo 'Modelo' e salve.",
    ],
    howToVerify: "Fabricante e modelo aparecerão no resumo do item.",
    commonIssues: [
      {
        problem: "Cada pessoa escreve o fabricante de um jeito (ex: HP vs Hewlett-Packard).",
        solution:
          "Combine um padrão simples na equipe (por exemplo, sempre 'HP' ou sempre 'Dell') para facilitar os filtros.",
      },
    ],
    importantTip: "Padronizar nomes de fabricantes ajuda muito na hora de gerar relatórios.",
    keywords: ["fabricante", "modelo", "marca", "etiqueta"],
    relatedSlugs: ["como-preencher-dados-tecnicos-equipamento", "como-registrar-o-sistema-operacional"],
    sortOrder: 21,
  }),
  makeHelpArticle({
    slug: "como-registrar-o-endereco-ip",
    categorySlug: "cmdb",
    title: "Como registrar o endereço IP?",
    quickAnswer:
      "Abra o item na CMDB, clique na aba '4. Rede' e informe o endereço IP no campo correspondente, depois salve.",
    purpose: "Identificar como o equipamento ou servidor é localizado na rede da empresa.",
    whenToUse: "Para servidores, roteadores, switches, firewalls, impressoras de rede e computadores.",
    prerequisites: "Item de um tipo que possua rede (a aba '4. Rede' aparece automaticamente quando aplicável).",
    steps: [
      "Acesse a CMDB e abra o item para edição.",
      "Clique na aba '4. Rede'.",
      "Digite o endereço IP (ex: 192.168.1.10) e, se desejar, o hostname.",
      "Salve o cadastro.",
    ],
    howToVerify: "O IP ficará visível nos detalhes de rede do item.",
    commonIssues: [
      {
        problem: "A aba '4. Rede' não aparece.",
        solution:
          "Alguns tipos, como Serviços de TI, não usam endereço IP direto, por isso a aba fica oculta.",
      },
    ],
    importantTip: "Confira se dois equipamentos não estão com o mesmo IP fixo cadastrado por engano.",
    keywords: ["endereco ip", "ip", "aba rede", "hostname"],
    relatedSlugs: ["como-preencher-dados-tecnicos-equipamento", "o-que-e-um-intervalo-de-enderecos-ip"],
    sortOrder: 22,
  }),
  makeHelpArticle({
    slug: "como-registrar-o-sistema-operacional",
    categorySlug: "cmdb",
    title: "Como registrar o sistema operacional?",
    quickAnswer:
      "Na aba '3. Técnico' do item na CMDB, informe o sistema operacional (por exemplo: Windows 11 Pro, Ubuntu 24.04 ou macOS) e salve.",
    purpose: "Saber quais versões de sistemas estão em uso na empresa para suporte e atualizações.",
    whenToUse: "Ao cadastrar computadores, notebooks, servidores ou dispositivos móveis.",
    prerequisites: "Permissão de escrita na CMDB.",
    steps: [
      "Edite o item na CMDB.",
      "Acesse a aba '3. Técnico'.",
      "Preencha o campo de Sistema Operacional (e versão, se disponível) e salve.",
    ],
    howToVerify: "O sistema operacional aparecerá na ficha técnica do item.",
    commonIssues: [
      {
        problem: "O computador foi atualizado de versão.",
        solution:
          "Se usar o Agente de Inventário, ele atualiza automaticamente; caso contrário, edite o campo manualmente.",
      },
    ],
    importantTip: "Saber quais máquinas têm sistemas antigos ajuda a planejar atualizações de segurança.",
    keywords: ["sistema operacional", "windows", "linux", "macos"],
    relatedSlugs: ["como-preencher-dados-tecnicos-equipamento", "o-que-e-o-agente-de-inventario"],
    sortOrder: 23,
  }),
  makeHelpArticle({
    slug: "como-informar-a-localizacao-de-um-equipamento",
    categorySlug: "cmdb",
    title: "Como informar a localização de um equipamento?",
    quickAnswer:
      "Abra o item na CMDB, clique na aba '7. Resp. & Local' e preencha o local físico (unidade, andar, sala ou rack) e o responsável.",
    purpose: "Encontrar rapidamente onde um equipamento está guardado ou instalado.",
    whenToUse: "No cadastro inicial ou sempre que o equipamento mudar de sala ou filial.",
    prerequisites: "Permissão de escrita na CMDB.",
    steps: [
      "Acesse a CMDB e abra o item para edição.",
      "Clique na aba '7. Resp. & Local'.",
      "Preencha os campos de localização e responsável.",
      "Clique em salvar.",
    ],
    howToVerify: "A nova localização será exibida na ficha do item e registrada no histórico.",
    commonIssues: [
      {
        problem: "O equipamento é de uso remoto (home office).",
        solution:
          "Informe 'Home Office' ou o nome do colaborador responsável para manter o controle.",
      },
    ],
    importantTip: "Atualize a localização no mesmo dia em que o aparelho mudar de lugar.",
    keywords: ["localizacao", "onde fica", "sala", "rack", "responsavel"],
    relatedSlugs: ["o-que-fazer-quando-um-equipamento-muda-de-localizacao", "como-atualizar-informacoes-de-um-ci"],
    sortOrder: 24,
  }),
  makeHelpArticle({
    slug: "como-associar-um-ci-a-outro-ci",
    categorySlug: "cmdb",
    title: "Como associar um CI a outro CI?",
    quickAnswer:
      "Salve o item na CMDB, abra-o para edição (aba '9. Relacionamentos') ou acesse a página de detalhes dele, escolha o tipo de relação, selecione o outro item e confirme.",
    purpose:
      "Mostrar como os equipamentos, sistemas e serviços dependem uns dos outros.",
    whenToUse:
      "Sempre que um sistema rodar em um servidor, usar um banco de dados ou depender de outro equipamento.",
    prerequisites: "Ambos os itens já devem estar cadastrados na CMDB.",
    steps: [
      "Acesse 'CMDB' e clique no item desejado para abrir seus detalhes (ou edite e vá à aba '9. Relacionamentos').",
      "Escolha o tipo de relacionamento (por exemplo: 'Hospedado em', 'Depende de' ou 'Executa em').",
      "Pesquise e selecione o item relacionado.",
      "Confirme para salvar a ligação.",
    ],
    howToVerify:
      "O relacionamento aparecerá listado na ficha dos dois itens (com a leitura correta nos dois sentidos).",
    commonIssues: [
      {
        problem: "Não encontro o outro item na busca.",
        solution:
          "Confirme se o outro item já foi cadastrado na CMDB desta mesma organização.",
      },
    ],
    importantTip:
      "Exemplo: se o 'Sistema de Vendas' usa o 'Banco de Dados Principal', relacione os dois para que todos vejam a dependência.",
    keywords: ["associar ci", "relacionar ci", "dependencia", "ligar itens"],
    relatedSlugs: ["o-que-sao-relacionamentos-entre-itens", "como-identificar-equipamentos-relacionados-a-um-servidor"],
    sortOrder: 25,
  }),
  makeHelpArticle({
    slug: "o-que-sao-relacionamentos-entre-itens",
    categorySlug: "cmdb",
    title: "O que são relacionamentos entre itens?",
    quickAnswer:
      "Relacionamentos são ligações que mostram como um item da CMDB se conecta a outro — por exemplo, um servidor hospeda um sistema, que por sua vez usa um banco de dados.",
    purpose:
      "Ajudar qualquer pessoa a entender o impacto de uma falha ou manutenção antes de agir.",
    whenToUse: "Ao mapear a infraestrutura ou analisar incidentes e mudanças.",
    prerequisites: "Nenhum.",
    steps: [
      "Pense em um exemplo simples: um servidor hospeda um sistema, e esse sistema utiliza um banco de dados.",
      "Na CMDB, você cadastra os três itens e cria a ligação entre eles.",
      "Assim, se o servidor precisar ser reiniciado, você já sabe exatamente qual sistema e qual banco de dados serão afetados.",
    ],
    howToVerify:
      "Na página de detalhes de qualquer item, a seção de relacionamentos mostra tudo que está conectado a ele.",
    commonIssues: [
      {
        problem: "Fiquei na dúvida sobre qual dos 18 tipos de relação usar.",
        solution:
          "Escolha a frase que faz mais sentido em português simples, como 'Depende de', 'Hospedado em' ou 'Conectado a'.",
      },
    ],
    importantTip:
      "Comece ligando apenas os sistemas mais importantes aos seus servidores; você não precisa mapear tudo no primeiro dia.",
    keywords: ["relacionamentos", "dependencias", "mapa", "impacto"],
    relatedSlugs: ["como-associar-um-ci-a-outro-ci", "como-identificar-equipamentos-relacionados-a-um-servidor"],
    sortOrder: 26,
  }),
  makeHelpArticle({
    slug: "como-identificar-equipamentos-relacionados-a-um-servidor",
    categorySlug: "cmdb",
    title: "Como identificar equipamentos relacionados a um servidor?",
    quickAnswer:
      "Acesse 'CMDB', clique no nome do servidor para abrir sua página de detalhes e consulte a seção de Relacionamentos para ver tudo o que roda ou depende dele.",
    purpose: "Evitar desligar ou alterar um servidor sem saber o que vai parar junto.",
    whenToUse: "Antes de fazer manutenção, reinicialização ou mudança em um servidor.",
    prerequisites: "Permissão de leitura na CMDB (`cmdb:read`).",
    steps: [
      "Clique em 'CMDB' no menu lateral.",
      "Pesquise pelo nome ou código do servidor.",
      "Clique no servidor para abrir a página de detalhes.",
      "Veja na lista de relacionamentos todos os sistemas, bancos de dados, servidores virtuais ou serviços ligados a ele.",
    ],
    howToVerify:
      "Todos os itens ligados ao servidor aparecerão com o tipo de relação e link direto para consulta.",
    commonIssues: [
      {
        problem: "A lista de relacionamentos do servidor está vazia.",
        solution:
          "Isso indica que ninguém vinculou os sistemas a esse servidor ainda. Aproveite para cadastrar os vínculos conhecidos.",
      },
    ],
    importantTip:
      "Sempre cheque os relacionamentos antes de aprovar uma mudança em servidores críticos.",
    keywords: ["relacionados a um servidor", "dependencias servidor", "impacto servidor"],
    relatedSlugs: ["o-que-sao-relacionamentos-entre-itens", "como-avaliar-o-impacto-de-uma-mudanca"],
    sortOrder: 27,
  }),
  makeHelpArticle({
    slug: "como-atualizar-informacoes-de-um-ci",
    categorySlug: "cmdb",
    title: "Como atualizar informações de um CI?",
    quickAnswer:
      "Localize o item na CMDB, abra seus detalhes ou clique em editar, altere os campos necessários nas abas e salve. Toda alteração fica registrada no histórico.",
    purpose: "Manter o cadastro fiel à realidade quando houver trocas de peça, IP, responsável ou situação.",
    whenToUse: "Sempre que algo mudar em um equipamento ou sistema.",
    prerequisites: "Permissão de escrita na CMDB (`cmdb:write`).",
    steps: [
      "Acesse 'CMDB' no menu lateral.",
      "Encontre o item pela pesquisa ou filtros.",
      "Abra a opção de edição do item.",
      "Navegue até a aba correspondente, faça a correção e clique em salvar.",
    ],
    howToVerify:
      "As novas informações aparecem imediatamente e uma linha nova é gravada no 'Histórico de Alterações (Auditoria)'.",
    commonIssues: [
      {
        problem: "Não consigo editar o código do item.",
        solution:
          "O código identifica o registro de forma única; caso precise corrigir dados, edite os demais campos.",
      },
    ],
    importantTip: "Mantenha a situação operacional ('Operacional', 'Degradado', 'Em manutenção', 'Indisponível') sempre em dia.",
    keywords: ["atualizar ci", "editar cmdb", "alterar item"],
    relatedSlugs: ["como-consultar-o-historico-de-um-item-cmdb", "como-localizar-um-equipamento-ja-cadastrado"],
    sortOrder: 28,
  }),
  makeHelpArticle({
    slug: "como-localizar-um-equipamento-ja-cadastrado",
    categorySlug: "cmdb",
    title: "Como localizar um equipamento já cadastrado?",
    quickAnswer:
      "Na tela 'CMDB', digite o nome ou o código do equipamento na barra de pesquisa, ou use os filtros de Tipo, Situação Operacional e Ciclo de Vida.",
    purpose: "Encontrar qualquer item em segundos mesmo quando há muitos cadastros.",
    whenToUse: "Antes de cadastrar um item novo (para evitar duplicidade) ou para consultar dados.",
    prerequisites: "Permissão de leitura na CMDB.",
    steps: [
      "Clique em 'CMDB' no menu lateral.",
      "Digite o nome ou código do equipamento no campo de pesquisa.",
      "Se precisar refinar, selecione o Tipo (ex: Notebook, Servidor) ou a situação nos filtros.",
      "Clique no item encontrado para abrir a ficha completa.",
    ],
    howToVerify: "A tabela exibirá apenas os itens que correspondem à sua busca.",
    commonIssues: [
      {
        problem: "Não encontrei o equipamento na busca.",
        solution:
          "Limpe os filtros (especialmente o filtro de Ciclo de Vida, caso o item esteja 'Inativo' ou 'Arquivado') e tente buscar por parte do nome.",
      },
    ],
    importantTip: "Sempre pesquise na CMDB antes de criar um novo cadastro.",
    keywords: ["localizar equipamento", "buscar ci", "pesquisar cmdb", "filtrar"],
    relatedSlugs: ["como-evitar-cadastros-duplicados-cmdb", "como-atualizar-informacoes-de-um-ci"],
    sortOrder: 29,
  }),
  makeHelpArticle({
    slug: "como-evitar-cadastros-duplicados-cmdb",
    categorySlug: "cmdb",
    title: "Como evitar cadastros duplicados?",
    quickAnswer:
      "O sistema já bloqueia códigos repetidos na mesma organização. Além disso, sempre pesquise por nome ou número de série antes de criar um novo item e revise os achados do Discovery antes de aprovar.",
    purpose: "Garantir que cada equipamento apareça apenas uma vez na CMDB.",
    whenToUse: "Sempre antes de cadastrar manualmente ou aprovar uma descoberta.",
    prerequisites: "Nenhum.",
    steps: [
      "Pesquise o nome, código ou número de série do equipamento na CMDB antes de clicar em 'Novo item'.",
      "Use um padrão único de código para toda a empresa.",
      "Ao revisar resultados do Discovery ou do Agente de Inventário, associe ao item existente em vez de criar um novo se for o mesmo equipamento.",
    ],
    howToVerify:
      "Se você tentar usar um código já existente, o sistema exibirá um aviso impedindo a duplicação.",
    commonIssues: [
      {
        problem: "Alguém cadastrou o mesmo computador com dois códigos diferentes.",
        solution:
          "Mantenha o registro mais completo (ou o vinculado ao Agente/Ativo) e marque o excedente como 'Arquivado' ou 'Descontinuado'.",
      },
    ],
    importantTip: "Confira se o equipamento encontrado pelo sistema corresponde a um computador que já está cadastrado antes de aprovar novos itens.",
    keywords: ["evitar duplicados", "duplicidade cmdb", "codigo unico"],
    relatedSlugs: ["como-localizar-um-equipamento-ja-cadastrado", "como-evitar-registros-duplicados-discovery"],
    sortOrder: 30,
  }),
  makeHelpArticle({
    slug: "como-identificar-equipamento-sem-informacoes-completas",
    categorySlug: "cmdb",
    title: "Como identificar um equipamento sem informações completas?",
    quickAnswer:
      "Na lista da CMDB ou nos detalhes de cada item, verifique campos vazios de responsável, localização, IP ou fabricante; você também pode usar 'Relatórios' -> 'Por Módulo' -> 'CMDB' para revisar dados cadastrais.",
    purpose: "Melhorar a qualidade dos dados para que a equipe não fique sem informações na hora de uma urgência.",
    whenToUse: "Em revisões periódicas do inventário.",
    prerequisites: "Permissão de leitura na CMDB.",
    steps: [
      "Abra 'CMDB' e observe os itens cadastrados.",
      "Consulte os itens principais verificando se possuem responsável, local e situação preenchidos.",
      "Você também pode pedir ao 'Assistente de IA' para listar itens com informações pendentes ou exportar um relatório CSV do módulo CMDB em 'Relatórios'.",
    ],
    howToVerify: "Após completar os campos faltantes, a ficha do item ficará completa.",
    commonIssues: [
      {
        problem: "Itens criados rapidamente têm só código e nome.",
        solution:
          "Reserve alguns minutos por semana para completar pelo menos o responsável, a localização e a criticidade dos itens principais.",
      },
    ],
    importantTip: "Em itens físicos, o ideal é sempre ter no mínimo: nome, tipo, responsável, localização e situação.",
    keywords: ["informacoes incompletas", "dados faltando", "revisar cmdb"],
    relatedSlugs: ["como-atualizar-informacoes-de-um-ci", "como-identificar-informacoes-incompletas-relatorios"],
    sortOrder: 31,
  }),
  makeHelpArticle({
    slug: "como-consultar-o-historico-de-um-item-cmdb",
    categorySlug: "cmdb",
    title: "Como consultar o histórico de um item?",
    quickAnswer:
      "Abra o item na CMDB para ver sua página de detalhes e role até a seção 'Histórico de Alterações (Auditoria)', onde constam todas as mudanças feitas com data e autor.",
    purpose: "Saber o que mudou, quando mudou e quem alterou um item de configuração.",
    whenToUse: "Para investigar quando um IP, status ou responsável foi alterado.",
    prerequisites: "Permissão de leitura na CMDB.",
    steps: [
      "Clique em 'CMDB' no menu lateral.",
      "Clique no nome do item desejado para abrir a tela de detalhes.",
      "Consulte a seção 'Histórico de Alterações (Auditoria)'.",
    ],
    howToVerify: "As ações registradas aparecerão em ordem cronológica.",
    commonIssues: [
      {
        problem: "O histórico mostra apenas criação.",
        solution:
          "Isso significa que o item ainda não sofreu edições após o cadastro inicial.",
      },
    ],
    importantTip: "O histórico de auditoria é preservado para segurança e rastreabilidade.",
    keywords: ["historico cmdb", "auditoria item", "alteracoes ci"],
    relatedSlugs: ["como-atualizar-informacoes-de-um-ci", "como-consultar-atividades-realizadas"],
    sortOrder: 32,
  }),
  makeHelpArticle({
    slug: "o-que-fazer-quando-um-equipamento-muda-de-localizacao",
    categorySlug: "cmdb",
    title: "O que fazer quando um equipamento muda de localização?",
    quickAnswer:
      "Abra o item na CMDB, vá à aba '7. Resp. & Local', atualize o novo local e salve. Se ele também estiver em 'Ativos', registre a movimentação lá.",
    purpose: "Manter o rastreamento físico correto quando um aparelho muda de sala, andar ou filial.",
    whenToUse: "Sempre que um computador, impressora ou servidor for movido de lugar.",
    prerequisites: "Permissão de escrita na CMDB (e em Ativos, se aplicável).",
    steps: [
      "Localize o item na CMDB e clique para editar.",
      "Acesse a aba '7. Resp. & Local'.",
      "Atualize o endereço/sala/rack e o responsável, se também tiver mudado.",
      "Salve a alteração.",
      "Se o equipamento possuir registro no módulo 'Ativos', acesse-o e registre a transferência na aba de movimentações.",
    ],
    howToVerify: "A nova localização ficará visível imediatamente nos detalhes do item.",
    commonIssues: [
      {
        problem: "Atualizei só na CMDB e esqueci em Ativos.",
        solution:
          "Sempre que um bem físico mudar de lugar ou de dono, confira se ele também existe no módulo Ativos para manter os dois sincronizados.",
      },
    ],
    importantTip: "Registrar movimentações evita perda de patrimônio durante inventários físicos.",
    keywords: ["mudou de localizacao", "mudar sala", "transferir equipamento"],
    relatedSlugs: ["como-informar-a-localizacao-de-um-equipamento", "como-transferir-um-ativo-para-outra-localizacao"],
    sortOrder: 33,
  }),
  makeHelpArticle({
    slug: "o-que-fazer-quando-um-equipamento-deixa-de-ser-utilizado",
    categorySlug: "cmdb",
    title: "O que fazer quando um equipamento deixa de ser utilizado?",
    quickAnswer:
      "Não apague o histórico: edite o item na CMDB e mude o Ciclo de Vida para 'Descontinuado' ou 'Arquivado' (e a Situação Operacional para 'Indisponível'). Se estiver em Ativos, altere também o status por lá.",
    purpose: "Preservar o histórico de incidentes e mudanças antigos sem misturar equipamentos fora de uso com os ativos em operação.",
    whenToUse: "Quando um equipamento quebrar sem conserto, for vendido, doado ou desligado em definitivo.",
    prerequisites: "Permissão de escrita na CMDB.",
    steps: [
      "Abra o item na CMDB para editar.",
      "Altere a 'Situação Operacional' para 'Indisponível' e o 'Ciclo de Vida' para 'Descontinuado' ou 'Arquivado'.",
      "Salve as alterações.",
      "Se houver vínculo no módulo 'Ativos', altere também a situação do ativo para desativado/baixado.",
    ],
    howToVerify:
      "O item continuará no histórico para consulta, mas aparecerá claramente marcado como descontinuado/arquivado.",
    commonIssues: [
      {
        problem: "O computador tinha o Agente de Inventário instalado.",
        solution:
          "Revogue ou desinstale o agente no equipamento antes de descartá-lo.",
      },
    ],
    importantTip: "Nunca descarte um computador ou servidor sem antes apagar os dados da empresa com segurança.",
    keywords: ["desativar equipamento", "arquivar ci", "descontinuado", "descarte"],
    relatedSlugs: ["como-desativar-um-equipamento-ativo", "como-remover-o-agente"],
    sortOrder: 34,
  }),

  // =========================================================================
  // 5.5 IT ASSET MANAGEMENT — GESTÃO DE ATIVOS (24 artigos)
  // =========================================================================
  makeHelpArticle({
    slug: "o-que-e-gestao-de-ativos",
    categorySlug: "ativos",
    title: "O que é Gestão de Ativos?",
    quickAnswer:
      "Este módulo ajuda a organização a controlar os equipamentos e bens de tecnologia, desde a compra até a substituição ou desativação.",
    purpose:
      "Saber exatamente o que a empresa comprou, quanto custou, onde está a nota fiscal, até quando vai a garantia e com quem está cada equipamento.",
    whenToUse:
      "Para cadastrar compras novas, controlar garantias e contratos, entregar equipamentos a funcionários e registrar manutenções.",
    prerequisites: "Permissão de leitura ou escrita em Ativos (`assets:read` / `assets:write`).",
    steps: [
      "No menu lateral esquerdo, clique em 'Ativos'.",
      "Veja o painel de resumo no topo com totais por situação.",
      "Consulte a lista de ativos abaixo ou use os botões 'Novo ativo', 'Fornecedores', 'Importar CSV' e 'Exportar CSV'.",
    ],
    howToVerify: "A tela 'Inventário de Ativos' exibirá os bens cadastrados na sua organização.",
    commonIssues: [
      {
        problem: "Não consigo clicar em 'Novo ativo'.",
        solution:
          "Para criar ou editar ativos é necessário ter permissão de escrita (perfil Técnico, Gerente, Administrador ou Proprietário).",
      },
    ],
    importantTip:
      "O módulo de Ativos trabalha em conjunto com a CMDB: você pode ligar cada ativo patrimonial ao seu item técnico na CMDB.",
    keywords: ["gestao de ativos", "itam", "o que e", "patrimonio"],
    relatedSlugs: ["qual-a-diferenca-entre-cmdb-e-gestao-de-ativos", "como-cadastrar-um-novo-ativo"],
    sortOrder: 1,
  }),
  makeHelpArticle({
    slug: "qual-a-diferenca-entre-cmdb-e-gestao-de-ativos",
    categorySlug: "ativos",
    title: "Qual a diferença entre CMDB e Gestão de Ativos?",
    quickAnswer:
      "A Gestão de Ativos (ITAM) cuida da vida financeira e patrimonial do equipamento (compra, nota fiscal, garantia, contrato, dono e manutenção). A CMDB cuida do lado técnico (IP, sistema, e de quais outros sistemas ele depende).",
    purpose: "Ajudar você a usar o módulo certo para cada necessidade.",
    whenToUse: "Ao iniciar o controle de equipamentos na empresa.",
    prerequisites: "Nenhum.",
    steps: [
      "Use 'Ativos' para: nota fiscal, valor de compra, fornecedor, garantia, contrato, centro de custo, empréstimo ao usuário e manutenções.",
      "Use 'CMDB' para: dependências técnicas entre servidores, redes, bancos de dados e aplicativos.",
    ],
    howToVerify: "Você pode vincular um ativo a um CI da CMDB diretamente no cadastro do ativo.",
    commonIssues: [
      {
        problem: "Preciso dos dois controles para um servidor.",
        solution:
          "Cadastre o servidor em 'Ativos' com a opção de criar o CI vinculado marcada; assim você preenche os dois sem duplicar trabalho.",
      },
    ],
    importantTip: "Ativos respondem 'Quanto custou e com quem está?'. CMDB responde 'Como funciona e o que depende dele?'.",
    keywords: ["diferenca cmdb e ativos", "itam vs cmdb"],
    relatedSlugs: ["qual-a-diferenca-entre-ci-e-ativo", "como-relacionar-um-ativo-a-um-ci-da-cmdb"],
    sortOrder: 2,
  }),
  makeHelpArticle({
    slug: "como-cadastrar-um-novo-ativo",
    categorySlug: "ativos",
    title: "Como cadastrar um novo ativo?",
    quickAnswer:
      "Acesse 'Ativos' no menu lateral, clique em 'Novo ativo', preencha as abas do formulário (Identificação, Aquisição, Financeiro, Garantia & Contratos, Resp. & Localização, Ciclo & Vínculo CI) e salve.",
    purpose: "Registrar oficialmente um novo equipamento no patrimônio de TI da empresa.",
    whenToUse: "Sempre que a empresa comprar ou receber um novo equipamento.",
    prerequisites: "Permissão de escrita em Ativos (`assets:write`).",
    steps: [
      "Clique em 'Ativos' no menu lateral.",
      "Clique no botão 'Novo ativo'.",
      "Na aba '1. Identificação', informe código patrimonial/tag, nome, tipo, fabricante, modelo e número de série.",
      "Preencha as abas '2. Aquisição', '3. Financeiro', '4. Garantia & Contratos', '5. Resp. & Localização' e '6. Ciclo & Vínculo CI' conforme os dados que você tiver.",
      "Clique em salvar.",
    ],
    howToVerify: "O novo ativo aparecerá na lista de ativos e nos indicadores do módulo.",
    commonIssues: [
      {
        problem: "Ainda não tenho o número da nota fiscal em mãos.",
        solution: "Você pode salvar o ativo apenas com os dados básicos e preencher a nota fiscal depois.",
      },
    ],
    importantTip: "Se você tiver muitos equipamentos em planilha, use o botão 'Importar CSV' em vez de digitar um por um.",
    keywords: ["cadastrar ativo", "novo ativo", "adicionar equipamento"],
    relatedSlugs: ["como-registrar-um-computador-adquirido", "como-importar-ativos"],
    sortOrder: 3,
  }),
  makeHelpArticle({
    slug: "como-registrar-um-computador-adquirido",
    categorySlug: "ativos",
    title: "Como registrar um computador adquirido?",
    quickAnswer:
      "Clique em 'Ativos' -> 'Novo ativo', identifique o computador na aba 1, registre fornecedor, nota fiscal e valor na aba 2, informe a garantia na aba 4 e atribua o responsável na aba 5.",
    purpose: "Fazer o registro completo de um computador recém-comprado desde a chegada na empresa.",
    whenToUse: "Quando um computador ou notebook comprado chegar ao setor.",
    prerequisites: "Dados da nota fiscal, número de série e permissão de escrita em Ativos.",
    steps: [
      "Acesse 'Ativos' e clique em 'Novo ativo'.",
      "Na aba '1. Identificação', preencha código, nome, tipo (Computador ou Notebook), marca, modelo e número de série.",
      "Na aba '2. Aquisição', informe fornecedor, data de compra, data de recebimento, pedido de compra, número da nota fiscal e valor.",
      "Na aba '4. Garantia & Contratos', preencha o início e fim da garantia.",
      "Na aba '5. Resp. & Localização', defina o departamento, centro de custo e usuário (ou deixe em estoque).",
      "Na aba '6. Ciclo & Vínculo CI', escolha se deseja criar um CI vinculado na CMDB e salve.",
    ],
    howToVerify: "O computador constará na listagem de ativos com nota fiscal, garantia e situação.",
    commonIssues: [
      {
        problem: "O fornecedor ainda não está cadastrado.",
        solution: "Use o botão 'Fornecedores' na tela principal de Ativos para cadastrar o fornecedor antes ou depois.",
      },
    ],
    importantTip: "Confira o número de série na caixa e no aparelho antes de salvar.",
    keywords: ["registrar computador adquirido", "compra computador", "novo notebook"],
    relatedSlugs: ["como-cadastrar-informacoes-de-compra", "como-cadastrar-a-garantia"],
    sortOrder: 4,
  }),
  makeHelpArticle({
    slug: "como-cadastrar-informacoes-de-compra",
    categorySlug: "ativos",
    title: "Como cadastrar informações de compra?",
    quickAnswer:
      "Ao criar ou editar um ativo, abra a aba '2. Aquisição' e preencha fornecedor, data de aquisição, data de recebimento, pedido de compra, número da nota fiscal, valor e moeda.",
    purpose: "Guardar o histórico de compra para auditoria, contabilidade e acionamento de garantia.",
    whenToUse: "No cadastro inicial de um ativo comprado ou ao completar dados fiscais.",
    prerequisites: "Ter a nota fiscal ou pedido de compra em mãos.",
    steps: [
      "Abra o ativo para edição (ou crie um novo).",
      "Clique na aba '2. Aquisição'.",
      "Selecione o fornecedor e preencha as datas, número do pedido, nota fiscal, valor de aquisição e área solicitante.",
      "Salve o formulário.",
    ],
    howToVerify: "Os dados de compra ficam visíveis na página de detalhes do ativo.",
    commonIssues: [
      {
        problem: "Os campos financeiros estão vazios na consulta.",
        solution: "Verifique se você salvou o formulário após preencher a aba '2. Aquisição'.",
      },
    ],
    importantTip: "Registrar a data de recebimento ajuda a contar corretamente o prazo real da garantia.",
    keywords: ["informacoes de compra", "aquisicao", "aba aquisicao"],
    relatedSlugs: ["como-registrar-o-fornecedor", "como-informar-numero-da-nota-fiscal"],
    sortOrder: 5,
  }),
  makeHelpArticle({
    slug: "como-registrar-o-fornecedor",
    categorySlug: "ativos",
    title: "Como registrar o fornecedor?",
    quickAnswer:
      "Na tela 'Ativos', clique no botão 'Fornecedores' no topo da página, preencha os dados da empresa fornecedora e salve para poder selecioná-la nos ativos e manutenções.",
    purpose: "Manter uma lista organizada de fornecedores e assistências técnicas.",
    whenToUse: "Antes de vincular um ativo ou manutenção a uma empresa nova.",
    prerequisites: "Permissão de escrita em Ativos.",
    steps: [
      "Acesse 'Ativos' no menu lateral.",
      "Clique no botão 'Fornecedores' na barra superior da área de ativos.",
      "Preencha o nome do fornecedor e demais informações de contato.",
      "Salve para incluí-lo na lista da organização.",
    ],
    howToVerify: "O contador ao lado de 'Fornecedores (N)' aumentará e o nome aparecerá nos formulários de ativos.",
    commonIssues: [
      {
        problem: "O fornecedor não aparece na lista ao cadastrar o ativo.",
        solution: "Cadastre-o primeiro pelo botão 'Fornecedores' e depois selecione-o na aba '2. Aquisição'.",
      },
    ],
    importantTip: "Cadastre tanto os fornecedores de compra quanto as empresas de manutenção.",
    keywords: ["fornecedor", "cadastrar fornecedor", "suppliers"],
    relatedSlugs: ["como-cadastrar-informacoes-de-compra", "como-registrar-uma-manutencao"],
    sortOrder: 6,
  }),
  makeHelpArticle({
    slug: "como-informar-numero-da-nota-fiscal",
    categorySlug: "ativos",
    title: "Como informar o número da nota fiscal?",
    quickAnswer:
      "Abra o ativo, vá até a aba '2. Aquisição', preencha o campo 'Número da Nota Fiscal' e salve.",
    purpose: "Facilitar a localização da nota fiscal em auditorias patrimoniais e acionamentos de garantia.",
    whenToUse: "Sempre que cadastrar ou atualizar um bem adquirido com nota fiscal.",
    prerequisites: "Número da nota fiscal e permissão de escrita em Ativos.",
    steps: [
      "Em 'Ativos', abra o equipamento desejado para editar.",
      "Clique na aba '2. Aquisição'.",
      "Digite o número no campo de Nota Fiscal e salve.",
    ],
    howToVerify: "O número da nota fiscal aparecerá na ficha de detalhes do ativo.",
    commonIssues: [
      {
        problem: "Vários computadores vieram na mesma nota fiscal.",
        solution: "Você pode informar o mesmo número de nota fiscal em cada um dos computadores daquele lote.",
      },
    ],
    importantTip: "Para lotes grandes na mesma nota, a importação via CSV economiza bastante tempo.",
    keywords: ["nota fiscal", "nf", "numero nota"],
    relatedSlugs: ["como-cadastrar-informacoes-de-compra", "como-registrar-valor-de-aquisicao"],
    sortOrder: 7,
  }),
  makeHelpArticle({
    slug: "como-registrar-valor-de-aquisicao",
    categorySlug: "ativos",
    title: "Como registrar o valor de aquisição?",
    quickAnswer:
      "Na aba '2. Aquisição' do ativo, informe o valor pago no campo de Valor de Aquisição e selecione a moeda (ex: BRL). Dados complementares de depreciação ficam na aba '3. Financeiro'.",
    purpose: "Permitir o controle de custos, patrimônio e depreciação dos equipamentos.",
    whenToUse: "Ao cadastrar compras ou atualizar informações contábeis do ativo.",
    prerequisites: "Permissão de escrita em Ativos.",
    steps: [
      "Abra o ativo para edição.",
      "Na aba '2. Aquisição', preencha o valor unitário do equipamento e a moeda.",
      "Se necessário, abra a aba '3. Financeiro' para registrar depreciação e valor residual.",
      "Salve as alterações.",
    ],
    howToVerify: "O valor ficará visível nos detalhes do ativo e nos relatórios financeiros.",
    commonIssues: [
      {
        problem: "A nota tem vários itens somados.",
        solution: "Informe sempre o valor unitário de cada equipamento individual.",
      },
    ],
    importantTip: "Manter o valor correto ajuda a decidir quando vale mais a pena trocar um aparelho do que consertá-lo.",
    keywords: ["valor aquisicao", "preco", "custo ativo", "financeiro"],
    relatedSlugs: ["como-cadastrar-informacoes-de-compra", "como-informar-o-centro-de-custo"],
    sortOrder: 8,
  }),
  makeHelpArticle({
    slug: "como-cadastrar-a-garantia",
    categorySlug: "ativos",
    title: "Como cadastrar a garantia?",
    quickAnswer:
      "Abra o ativo, acesse a aba '4. Garantia & Contratos' e preencha a data de início, data de término e o provedor da garantia.",
    purpose: "Saber até quando o fabricante ou loja cobre defeitos sem custo adicional.",
    whenToUse: "Logo após receber um equipamento novo ou ao revisar garantias existentes.",
    prerequisites: "Datas da garantia e permissão de escrita em Ativos.",
    steps: [
      "Acesse 'Ativos' e edite o ativo desejado.",
      "Clique na aba '4. Garantia & Contratos'.",
      "Preencha os campos de data de início, data de fim e provedor da garantia.",
      "Salve o formulário.",
    ],
    howToVerify: "A garantia passará a ser exibida na ficha do ativo e acompanhada nos indicadores de vencimento.",
    commonIssues: [
      {
        problem: "Não sei a data exata do fim da garantia.",
        solution: "Consulte a nota fiscal (normalmente 12 meses após a emissão) ou o site do fabricante usando o número de série.",
      },
    ],
    importantTip: "Acompanhar garantias evita pagar por consertos que o fabricante ainda cobre gratuitamente.",
    keywords: ["cadastrar garantia", "validade garantia", "cobertura"],
    relatedSlugs: ["como-acompanhar-a-garantia", "como-cadastrar-um-contrato"],
    sortOrder: 9,
  }),
  makeHelpArticle({
    slug: "como-cadastrar-um-contrato",
    categorySlug: "ativos",
    title: "Como cadastrar um contrato?",
    quickAnswer:
      "Na aba '4. Garantia & Contratos' do ativo, informe o nome do contrato, número, datas de vigência, valor, cobertura e SLA contratado.",
    purpose: "Controlar contratos de suporte, locação ou manutenção vinculados ao equipamento.",
    whenToUse: "Quando o ativo for alugado ou possuir contrato de suporte estendido.",
    prerequisites: "Dados do contrato e permissão de escrita em Ativos.",
    steps: [
      "Edite o ativo na tela 'Ativos'.",
      "Clique na aba '4. Garantia & Contratos'.",
      "Preencha os dados do contrato (nome, número, início, término, valor e cobertura/SLA) e salve.",
    ],
    howToVerify: "As informações contratuais aparecerão na página de detalhes do ativo.",
    commonIssues: [
      {
        problem: "O contrato foi renovado.",
        solution: "Edite o ativo na mesma aba e atualize as datas e o novo número/aditivo.",
      },
    ],
    importantTip: "Anote o SLA do contrato para saber em quantas horas o fornecedor deve atender em caso de defeito.",
    keywords: ["cadastrar contrato", "locacao", "suporte estendido"],
    relatedSlugs: ["como-acompanhar-contratos", "como-cadastrar-a-garantia"],
    sortOrder: 10,
  }),
  makeHelpArticle({
    slug: "como-informar-o-centro-de-custo",
    categorySlug: "ativos",
    title: "Como informar o centro de custo?",
    quickAnswer:
      "Abra o ativo, clique na aba '5. Resp. & Localização', preencha o campo Centro de Custo (e o departamento) e salve.",
    purpose: "Saber qual área da empresa é responsável pelo orçamento daquele equipamento.",
    whenToUse: "No cadastro de novos bens ou quando um equipamento mudar de setor.",
    prerequisites: "Saber o código ou nome do centro de custo da área.",
    steps: [
      "Acesse 'Ativos' e edite o item.",
      "Vá até a aba '5. Resp. & Localização'.",
      "Informe o Departamento e o Centro de Custo.",
      "Salve as alterações.",
    ],
    howToVerify: "O centro de custo ficará visível nos detalhes do ativo e nas exportações CSV.",
    commonIssues: [
      {
        problem: "Não sei qual centro de custo usar.",
        solution: "Consulte o setor financeiro ou o gestor da área que solicitou o equipamento.",
      },
    ],
    importantTip: "Preencher o centro de custo facilita muito o rateio de custos em relatórios.",
    keywords: ["centro de custo", "departamento", "orcamento"],
    relatedSlugs: ["como-atribuir-um-equipamento-a-um-usuario", "como-exportar-informacoes-ativos"],
    sortOrder: 11,
  }),
  makeHelpArticle({
    slug: "como-atribuir-um-equipamento-a-um-usuario",
    categorySlug: "ativos",
    title: "Como atribuir um equipamento a um usuário?",
    quickAnswer:
      "Você pode definir o responsável na aba '5. Resp. & Localização' ao cadastrar/editar, ou abrir o ativo e registrar uma movimentação de atribuição na aba de Movimentações.",
    purpose: "Registrar oficialmente quem está com a posse de cada notebook, celular ou computador.",
    whenToUse: "Ao entregar um equipamento para um colaborador.",
    prerequisites: "Ativo cadastrado e permissão de escrita em Ativos.",
    steps: [
      "Abra 'Ativos' e clique no equipamento para ver os detalhes.",
      "Acesse a aba de Movimentações (ou edite a aba '5. Resp. & Localização').",
      "Informe o usuário que está recebendo o equipamento e a data da entrega.",
      "Confirme para registrar.",
    ],
    howToVerify: "O nome do responsável atual aparecerá na ficha do ativo e no histórico de movimentações.",
    commonIssues: [
      {
        problem: "O usuário ainda não está cadastrado na organização.",
        solution: "Convide o usuário primeiro ou informe o nome no campo de observação até ele aceitar o convite.",
      },
    ],
    importantTip: "Registrar pela aba de Movimentações cria um histórico completo de quem usou o aparelho ao longo do tempo.",
    keywords: ["atribuir equipamento", "entregar notebook", "responsavel ativo"],
    relatedSlugs: ["como-transferir-equipamento-para-outra-pessoa", "como-consultar-historico-de-movimentacoes"],
    sortOrder: 12,
  }),
  makeHelpArticle({
    slug: "como-transferir-equipamento-para-outra-pessoa",
    categorySlug: "ativos",
    title: "Como transferir um equipamento para outra pessoa?",
    quickAnswer:
      "Abra a página de detalhes do ativo, acesse a aba de Movimentações e registre uma nova movimentação de transferência informando o novo usuário.",
    purpose: "Manter o histórico de posse atualizado quando um equipamento troca de dono.",
    whenToUse: "Quando um colaborador devolve o notebook e outro passa a usá-lo.",
    prerequisites: "Permissão de escrita em Ativos.",
    steps: [
      "Em 'Ativos', clique sobre o equipamento para abrir seus detalhes.",
      "Abra a aba de Movimentações.",
      "Registre uma movimentação de transferência ou devolução seguida de nova entrega, informando o novo responsável.",
      "Salve o registro.",
    ],
    howToVerify: "O histórico mostrará o antigo e o novo responsável com as respectivas datas.",
    commonIssues: [
      {
        problem: "Editei direto o nome sem registrar movimentação.",
        solution: "Use sempre a aba de Movimentações para preservar a trilha de quem esteve com o equipamento antes.",
      },
    ],
    importantTip: "Aproveite a transferência para conferir se o equipamento precisa de limpeza ou manutenção.",
    keywords: ["transferir equipamento", "trocar responsavel", "movimentacao"],
    relatedSlugs: ["como-atribuir-um-equipamento-a-um-usuario", "como-consultar-historico-de-movimentacoes"],
    sortOrder: 13,
  }),
  makeHelpArticle({
    slug: "como-transferir-um-ativo-para-outra-localizacao",
    categorySlug: "ativos",
    title: "Como transferir um ativo para outra localização?",
    quickAnswer:
      "Acesse os detalhes do ativo, registre uma movimentação informando o novo local (unidade, sala ou rack) ou atualize a aba '5. Resp. & Localização'.",
    purpose: "Saber onde cada bem físico está guardado ou instalado após mudanças de sala ou filial.",
    whenToUse: "Quando um equipamento for movido para outro setor, depósito ou filial.",
    prerequisites: "Permissão de escrita em Ativos.",
    steps: [
      "Clique no ativo na tela 'Ativos' para abrir os detalhes.",
      "Na aba de Movimentações, registre a mudança de localização (ou edite os campos de endereço/sala/rack na aba 5).",
      "Salve e confirme.",
    ],
    howToVerify: "A nova localização ficará visível nos detalhes e no histórico do ativo.",
    commonIssues: [
      {
        problem: "O ativo voltou para o depósito de TI.",
        solution: "Registre a devolução para o estoque e atualize a situação do ativo para 'Em estoque'.",
      },
    ],
    importantTip: "Se o ativo estiver ligado a um CI da CMDB, atualize também o local na CMDB.",
    keywords: ["transferir localizacao", "mudar local ativo", "filial"],
    relatedSlugs: ["o-que-fazer-quando-um-equipamento-muda-de-localizacao", "como-consultar-historico-de-movimentacoes"],
    sortOrder: 14,
  }),
  makeHelpArticle({
    slug: "como-registrar-uma-manutencao",
    categorySlug: "ativos",
    title: "Como registrar uma manutenção?",
    quickAnswer:
      "Abra os detalhes do ativo na tela 'Ativos', acesse a aba de Manutenções, informe o tipo (preventiva ou corretiva), fornecedor, custo, descrição e salve.",
    purpose: "Controlar quanto cada equipamento custa em reparos e quando passou por revisão.",
    whenToUse: "Sempre que enviar um equipamento para conserto ou fizer revisão preventiva.",
    prerequisites: "Ativo cadastrado e permissão de escrita em Ativos.",
    steps: [
      "Acesse 'Ativos' e clique no equipamento desejado.",
      "Clique na aba de Manutenções.",
      "Preencha o formulário de nova manutenção: tipo (Preventiva ou Corretiva), fornecedor, datas, custo e descrição do serviço.",
      "Salve o registro (e, se o equipamento ficar fora de uso durante o reparo, altere o status do ativo para 'Em manutenção').",
    ],
    howToVerify: "A manutenção aparecerá listada na aba de Manutenções do ativo.",
    commonIssues: [
      {
        problem: "O equipamento voltou do conserto.",
        solution: "Atualize o status da manutenção para concluída e volte o status do ativo para 'Em uso' ou 'Em estoque'.",
      },
    ],
    importantTip: "Se um equipamento tiver muitas manutenções caras seguidas, vale avaliar a substituição.",
    keywords: ["manutencao", "conserto", "preventiva", "corretiva"],
    relatedSlugs: ["como-alterar-a-situacao-de-um-ativo", "como-registrar-o-fornecedor"],
    sortOrder: 15,
  }),
  makeHelpArticle({
    slug: "como-acompanhar-a-garantia",
    categorySlug: "ativos",
    title: "Como acompanhar a garantia?",
    quickAnswer:
      "Veja o painel de resumo no topo de 'Ativos', consulte a aba '4. Garantia & Contratos' de cada item ou gere um relatório de Ativos em 'Relatórios' para filtrar vencimentos.",
    purpose: "Evitar perder prazos de garantia antes que um problema apareça.",
    whenToUse: "Periodicamente ou antes de autorizar um conserto pago.",
    prerequisites: "Garantias cadastradas nos ativos.",
    steps: [
      "Acesse 'Ativos' no menu lateral.",
      "Confira os indicadores no topo da tela e as colunas/detalhes de garantia.",
      "Para listas completas, acesse 'Relatórios' -> 'Por Módulo' -> 'Ativos' e exporte em CSV.",
    ],
    howToVerify: "Você verá as datas de vencimento de cada equipamento.",
    commonIssues: [
      {
        problem: "A garantia aparece em branco.",
        solution: "Edite o ativo na aba '4. Garantia & Contratos' para preencher as datas.",
      },
    ],
    importantTip: "Antes de pagar por qualquer peça, confira sempre a data final de garantia na ficha do ativo.",
    keywords: ["acompanhar garantia", "vencimento garantia"],
    relatedSlugs: ["como-cadastrar-a-garantia", "como-consultar-dados-de-ativos"],
    sortOrder: 16,
  }),
  makeHelpArticle({
    slug: "como-acompanhar-contratos",
    categorySlug: "ativos",
    title: "Como acompanhar contratos?",
    quickAnswer:
      "Consulte a aba '4. Garantia & Contratos' dentro dos detalhes de cada ativo ou exporte os dados de Ativos em 'Relatórios' para acompanhar vigências e valores.",
    purpose: "Controlar vencimentos de contratos de locação e suporte sem surpresas.",
    whenToUse: "Em revisões mensais de contratos ou antes de renovações.",
    prerequisites: "Contratos preenchidos nos ativos.",
    steps: [
      "Acesse 'Ativos' e abra o item desejado.",
      "Consulte os campos de contrato na ficha de detalhes.",
      "Use 'Relatórios' -> 'Por Módulo' -> 'Ativos' para consolidar a lista em CSV.",
    ],
    howToVerify: "As datas de início, término e valor ficam disponíveis para conferência.",
    commonIssues: [
      {
        problem: "Temos contratos de software também.",
        solution: "Contratos de licenças e assinaturas de software ficam no módulo 'Softwares (SAM)'.",
      },
    ],
    importantTip: "Comece a negociar renovações com pelo menos 30 dias de antecedência do vencimento.",
    keywords: ["acompanhar contratos", "vigencia contrato"],
    relatedSlugs: ["como-cadastrar-um-contrato", "como-registrar-contratos-de-software"],
    sortOrder: 17,
  }),
  makeHelpArticle({
    slug: "como-consultar-historico-de-movimentacoes",
    categorySlug: "ativos",
    title: "Como consultar o histórico de movimentações?",
    quickAnswer:
      "Na tela 'Ativos', clique sobre o equipamento desejado e acesse a aba de Movimentações para ver todas as entregas, transferências e devoluções registradas.",
    purpose: "Rastrear por quais pessoas e locais o equipamento já passou.",
    whenToUse: "Em auditorias, desligamentos de funcionários ou investigação de perda.",
    prerequisites: "Permissão de leitura em Ativos.",
    steps: [
      "Abra 'Ativos' no menu lateral.",
      "Clique no nome do ativo para abrir a página de detalhes.",
      "Selecione a aba de Movimentações.",
    ],
    howToVerify: "Todas as movimentações aparecerão com data, tipo e envolvidos.",
    commonIssues: [
      {
        problem: "Não há movimentações registradas.",
        solution: "Isso ocorre quando o responsável foi preenchido apenas no cadastro inicial sem registrar entregas na aba de Movimentações.",
      },
    ],
    importantTip: "Use sempre a aba de Movimentações para entregas e devoluções.",
    keywords: ["historico movimentacoes", "rastreamento ativo", "quem usou"],
    relatedSlugs: ["como-atribuir-um-equipamento-a-um-usuario", "como-transferir-equipamento-para-outra-pessoa"],
    sortOrder: 18,
  }),
  makeHelpArticle({
    slug: "como-alterar-a-situacao-de-um-ativo",
    categorySlug: "ativos",
    title: "Como alterar a situação de um ativo?",
    quickAnswer:
      "Abra o ativo na tela 'Ativos', acesse a aba '6. Ciclo & Vínculo CI' (ou o controle de status nos detalhes), escolha a nova situação permitida e salve.",
    purpose: "Refletir se o equipamento está em estoque, em uso, em manutenção, reservado ou desativado.",
    whenToUse: "Sempre que o estado de uso do equipamento mudar.",
    prerequisites: "Permissão de escrita em Ativos.",
    steps: [
      "Abra o ativo para editar.",
      "Vá até a aba '6. Ciclo & Vínculo CI'.",
      "Selecione a nova situação no campo de ciclo de vida (o sistema mostra as transições válidas).",
      "Salve a alteração.",
    ],
    howToVerify: "O selo de status do ativo será atualizado na listagem.",
    commonIssues: [
      {
        problem: "Uma situação específica não aparece disponível para troca.",
        solution:
          "O sistema segue regras de transição de ciclo de vida (por exemplo, um ativo já baixado não volta diretamente para em uso sem passar pelos estados intermediários permitidos).",
      },
    ],
    importantTip: "Mantenha o status 'Em estoque' atualizado para saber rapidamente quais notebooks estão prontos para novos funcionários.",
    keywords: ["situacao ativo", "mudar status ativo", "ciclo de vida"],
    relatedSlugs: ["como-desativar-um-equipamento-ativo", "como-registrar-uma-manutencao"],
    sortOrder: 19,
  }),
  makeHelpArticle({
    slug: "como-desativar-um-equipamento-ativo",
    categorySlug: "ativos",
    title: "Como desativar um equipamento?",
    quickAnswer:
      "Edite o ativo e altere sua situação na aba '6. Ciclo & Vínculo CI' para o estado de desativação/baixa adequado, preservando todo o histórico fiscal e de movimentações.",
    purpose: "Retirar de circulação bens quebrados, obsoletos ou vendidos sem apagar o histórico.",
    whenToUse: "Quando o equipamento chegar ao fim da vida útil.",
    prerequisites: "Permissão de escrita em Ativos.",
    steps: [
      "Abra o ativo desejado.",
      "Acesse a aba '6. Ciclo & Vínculo CI'.",
      "Altere a situação para desativado / baixado / descartado (conforme a opção disponível para o estado atual).",
      "Salve e registre o motivo nas observações, se necessário.",
    ],
    howToVerify: "O ativo deixará de contar como equipamento em uso.",
    commonIssues: [
      {
        problem: "O ativo está ligado a um CI da CMDB.",
        solution: "Lembre-se de também marcar o CI correspondente na CMDB como 'Descontinuado' ou 'Arquivado'.",
      },
    ],
    importantTip: "Nunca exclua ativos com nota fiscal; apenas desative para manter o histórico contábil.",
    keywords: ["desativar ativo", "baixa patrimonial", "descartar equipamento"],
    relatedSlugs: ["o-que-fazer-quando-um-equipamento-deixa-de-ser-utilizado", "como-alterar-a-situacao-de-um-ativo"],
    sortOrder: 20,
  }),
  makeHelpArticle({
    slug: "como-relacionar-um-ativo-a-um-ci-da-cmdb",
    categorySlug: "ativos",
    title: "Como relacionar um ativo a um CI da CMDB?",
    quickAnswer:
      "Ao criar ou editar um ativo, abra a aba '6. Ciclo & Vínculo CI' e selecione um CI existente na CMDB (ou marque para criar um CI vinculado automaticamente).",
    purpose: "Integrar os dados financeiros/patrimoniais do ativo com os dados técnicos da CMDB.",
    whenToUse: "No cadastro de equipamentos importantes ou ao organizar ativos existentes.",
    prerequisites: "Permissão de escrita em Ativos.",
    steps: [
      "Abra o ativo para editar (ou clique em 'Novo ativo').",
      "Vá até a aba '6. Ciclo & Vínculo CI'.",
      "Escolha um CI já cadastrado na CMDB ou marque a opção de criar CI vinculado.",
      "Salve o formulário.",
    ],
    howToVerify: "O link para o CI aparecerá na ficha do ativo.",
    commonIssues: [
      {
        problem: "O CI que eu quero vincular não aparece.",
        solution: "Confirme se o CI pertence à mesma organização ativa.",
      },
    ],
    importantTip: "Vincular Ativo e CI evita que a equipe precise procurar informações em duas telas separadas.",
    keywords: ["relacionar ativo ci", "vincular cmdb", "aba 6"],
    relatedSlugs: ["qual-a-diferenca-entre-cmdb-e-gestao-de-ativos", "como-cadastrar-um-novo-ativo"],
    sortOrder: 21,
  }),
  makeHelpArticle({
    slug: "como-importar-ativos",
    categorySlug: "ativos",
    title: "Como importar ativos?",
    quickAnswer:
      "Na tela 'Ativos', clique em 'Importar CSV', siga o modelo de colunas indicado no modal, envie o arquivo CSV da sua planilha e confirme a importação.",
    purpose: "Cadastrar dezenas ou centenas de equipamentos de uma só vez sem digitação manual.",
    whenToUse: "Na implantação inicial ou ao receber um grande lote de equipamentos.",
    prerequisites: "Arquivo no formato CSV e permissão de escrita em Ativos.",
    steps: [
      "Acesse 'Ativos' no menu lateral.",
      "Clique no botão 'Importar CSV'.",
      "Confira as colunas esperadas e selecione ou cole seu arquivo CSV.",
      "Revise a pré-visualização e confirme a importação.",
    ],
    howToVerify: "Os novos ativos aparecerão na lista logo após a conclusão da importação.",
    commonIssues: [
      {
        problem: "Minha planilha está em Excel (.xlsx).",
        solution: "No Excel ou Google Planilhas, use 'Salvar como' -> 'CSV (separado por vírgulas)' antes de importar.",
      },
    ],
    importantTip: "Faça primeiro um teste com 2 ou 3 linhas para confirmar se as colunas ficaram certas.",
    keywords: ["importar ativos", "csv ativos", "planilha equipamentos"],
    relatedSlugs: ["como-exportar-informacoes-ativos", "como-evitar-duplicidade-de-ativos"],
    sortOrder: 22,
  }),
  makeHelpArticle({
    slug: "como-exportar-informacoes-ativos",
    categorySlug: "ativos",
    title: "Como exportar informações?",
    quickAnswer:
      "Na tela 'Ativos', clique no botão 'Exportar CSV' no topo da página para baixar a lista de ativos em formato de planilha (.csv).",
    purpose: "Gerar planilhas para conferência, inventário físico ou envio ao setor financeiro.",
    whenToUse: "Sempre que precisar trabalhar os dados dos ativos no Excel ou compartilhar uma lista.",
    prerequisites: "Permissão de leitura em Ativos.",
    steps: [
      "Acesse 'Ativos' no menu lateral.",
      "Clique no botão 'Exportar CSV'.",
      "Salve o arquivo baixado pelo navegador.",
    ],
    howToVerify: "O download do arquivo `.csv` começará imediatamente.",
    commonIssues: [
      {
        problem: "Os acentos apareceram estranhos ao abrir no Excel.",
        solution: "No Excel, importe o arquivo usando 'Dados' -> 'De Texto/CSV' escolhendo codificação UTF-8.",
      },
    ],
    importantTip: "Você também pode gerar relatórios filtrados de Ativos no módulo 'Relatórios'.",
    keywords: ["exportar ativos", "baixar csv", "planilha ativos"],
    relatedSlugs: ["como-importar-ativos", "como-exportar-informacoes-relatorios"],
    sortOrder: 23,
  }),
  makeHelpArticle({
    slug: "como-evitar-duplicidade-de-ativos",
    categorySlug: "ativos",
    title: "Como evitar duplicidade de ativos?",
    quickAnswer:
      "Pesquise sempre pelo código patrimonial ou número de série na tela 'Ativos' antes de cadastrar um novo bem, e use códigos únicos na organização.",
    purpose: "Evitar contar o mesmo equipamento duas vezes no patrimônio.",
    whenToUse: "Antes de cadastrar manualmente, importar CSV ou aprovar resultados do Discovery.",
    prerequisites: "Nenhum.",
    steps: [
      "Na tela 'Ativos', use a caixa de busca para procurar pelo número de série ou código do equipamento.",
      "Se já existir, apenas atualize o registro existente.",
      "Ao usar 'Discovery' -> aba 'ITAM', confira se os equipamentos encontrados já correspondem a ativos cadastrados antes de criar novos.",
    ],
    howToVerify: "Cada equipamento físico terá apenas um registro ativo na listagem.",
    commonIssues: [
      {
        problem: "Importei um CSV e fiquei na dúvida se duplicou.",
        solution: "Ordene a lista por nome ou número de série para conferir rapidamente.",
      },
    ],
    importantTip: "O número de série do fabricante é a melhor forma de identificar se dois registros são o mesmo equipamento.",
    keywords: ["duplicidade ativos", "evitar duplicados", "numero de serie"],
    relatedSlugs: ["como-evitar-cadastros-duplicados-cmdb", "como-importar-ativos"],
    sortOrder: 24,
  }),

  // =========================================================================
  // 5.6 SOFTWARE ASSET MANAGEMENT — SAM (20 artigos)
  // =========================================================================
  makeHelpArticle({
    slug: "o-que-e-sam",
    categorySlug: "software",
    title: "O que é SAM?",
    quickAnswer:
      "O SAM é a área responsável por controlar os programas utilizados pela organização, incluindo instalações, versões, licenças e contratos.",
    purpose: "Organizar todos os programas pagos, gratuitos e assinaturas em nuvem (SaaS) da empresa.",
    whenToUse: "Para saber quais programas existem na empresa, quantas licenças foram compradas e se há falta ou sobra de licenças.",
    prerequisites: "Permissão de leitura em SAM (`sam:read`).",
    steps: [
      "No menu lateral esquerdo, clique em 'Softwares (SAM)'.",
      "Explore as 6 abas do módulo: Catálogo, Instalações, Licenças, Atribuições, SaaS e Reconciliação.",
    ],
    howToVerify: "A tela 'Software Asset Management (SAM)' abrirá com os indicadores e abas.",
    commonIssues: [
      {
        problem: "Não vejo nenhum software listado.",
        solution: "Cadastre os softwares na aba Catálogo, importe via CSV ou ative o Agente de Inventário nos computadores.",
      },
    ],
    importantTip: "Controlar licenças evita multas em auditorias e economiza dinheiro com assinaturas que ninguém usa.",
    keywords: ["sam", "o que e sam", "gestao de software", "programas"],
    relatedSlugs: ["para-que-serve-a-gestao-de-software", "como-cadastrar-um-software"],
    sortOrder: 1,
  }),
  makeHelpArticle({
    slug: "para-que-serve-a-gestao-de-software",
    categorySlug: "software",
    title: "Para que serve a Gestão de Software?",
    quickAnswer:
      "Serve para garantir que a empresa tenha licenças suficientes para todos os programas instalados, acompanhar vencimentos de contratos e cortar gastos com licenças paradas.",
    purpose: "Dar transparência financeira e segurança jurídica sobre o uso de programas na empresa.",
    whenToUse: "Ao comprar novas licenças, renovar assinaturas ou conferir o que está instalado nos computadores.",
    prerequisites: "Acesso ao módulo 'Softwares (SAM)'.",
    steps: [
      "Cadastre os softwares no Catálogo.",
      "Registre as licenças compradas e contratos na aba Licenças.",
      "Acompanhe as instalações vindas do Agente de Inventário ou cadastradas manualmente.",
      "Compare instalados x comprados na aba Reconciliação.",
    ],
    howToVerify: "A aba Reconciliação mostrará se o licenciamento está dentro da estimativa ou com possível excedente.",
    commonIssues: [
      {
        problem: "Temos muitos programas gratuitos no inventário.",
        solution: "Você pode focar o controle de licenças nos programas pagos ou corporativos.",
      },
    ],
    importantTip: "Revise as licenças antes de comprar novas: muitas vezes já existe licença ociosa disponível.",
    keywords: ["para que serve sam", "licenciamento", "economia software"],
    relatedSlugs: ["o-que-e-sam", "o-que-significa-conformidade-de-licenciamento"],
    sortOrder: 2,
  }),
  makeHelpArticle({
    slug: "como-cadastrar-um-software",
    categorySlug: "software",
    title: "Como cadastrar um software?",
    quickAnswer:
      "Acesse 'Softwares (SAM)', vá à aba 'Catálogo', clique para adicionar um novo produto de software, informe nome, fabricante, versão e salve.",
    purpose: "Incluir um programa no catálogo oficial da organização.",
    whenToUse: "Quando um novo programa passar a ser utilizado ou precisar de controle.",
    prerequisites: "Permissão de escrita em SAM (`sam:write`).",
    steps: [
      "Clique em 'Softwares (SAM)' no menu lateral.",
      "Na aba de Catálogo, clique no botão para cadastrar novo software.",
      "Preencha nome do software, fabricante, versão e categoria.",
      "Salve o cadastro.",
    ],
    howToVerify: "O programa aparecerá na tabela do catálogo de softwares.",
    commonIssues: [
      {
        problem: "O software já apareceu sozinho pelo Agente de Inventário.",
        solution: "Nesse caso, não precisa cadastrar de novo: apenas complete as informações de licença se for um software pago.",
      },
    ],
    importantTip: "Você também pode importar uma lista de softwares via CSV pelo modal de importação do módulo.",
    keywords: ["cadastrar software", "novo programa", "catalogo sam"],
    relatedSlugs: ["como-cadastrar-fabricante-e-versao", "como-registrar-uma-licenca"],
    sortOrder: 3,
  }),
  makeHelpArticle({
    slug: "como-cadastrar-fabricante-e-versao",
    categorySlug: "software",
    title: "Como cadastrar fabricante e versão?",
    quickAnswer:
      "Ao criar ou editar um produto de software na aba 'Catálogo' de 'Softwares (SAM)', preencha os campos de Fabricante (ex: Microsoft, Adobe) e Versão.",
    purpose: "Diferenciar versões antigas e novas do mesmo programa.",
    whenToUse: "No cadastro ou atualização de qualquer software no SAM.",
    prerequisites: "Permissão de escrita em SAM.",
    steps: [
      "Em 'Softwares (SAM)', abra o cadastro ou edição do software.",
      "Informe o Fabricante e a Versão nos campos correspondentes.",
      "Salve as alterações.",
    ],
    howToVerify: "Fabricante e versão aparecerão listados na linha do software.",
    commonIssues: [
      {
        problem: "Temos várias versões diferentes do mesmo programa.",
        solution: "Cadastre ou mantenha os registros separados por versão quando o licenciamento for diferente para cada uma.",
      },
    ],
    importantTip: "Saber a versão ajuda a identificar programas desatualizados que precisam de atualização.",
    keywords: ["fabricante software", "versao software", "adobe", "microsoft"],
    relatedSlugs: ["como-cadastrar-um-software", "como-registrar-uma-licenca"],
    sortOrder: 4,
  }),
  makeHelpArticle({
    slug: "como-registrar-uma-licenca",
    categorySlug: "software",
    title: "Como registrar uma licença?",
    quickAnswer:
      "Acesse 'Softwares (SAM)', clique na aba 'Licenças', clique para adicionar uma nova licença, selecione o software, informe a quantidade adquirida, validade e salve.",
    purpose: "Registrar o direito de uso que a empresa comprou.",
    whenToUse: "Sempre que a empresa comprar ou renovar licenças de software.",
    prerequisites: "Software cadastrado no catálogo e permissão de escrita em SAM.",
    steps: [
      "Acesse 'Softwares (SAM)' no menu lateral.",
      "Clique na aba 'Licenças'.",
      "Clique para criar uma nova licença.",
      "Selecione o software correspondente, informe o tipo de licença, a quantidade adquirida, data de validade e dados de contrato/compra.",
      "Salve.",
    ],
    howToVerify: "A licença aparecerá na aba 'Licenças' e passará a contar na aba 'Reconciliação'.",
    commonIssues: [
      {
        problem: "A licença é por assinatura anual.",
        solution: "Informe a data de término na validade para acompanhar quando será necessário renovar.",
      },
    ],
    importantTip: "Nunca cole chaves de ativação confidenciais em campos públicos se não for necessário; controle a quantidade e o contrato.",
    keywords: ["registrar licenca", "criar licenca", "nova licenca"],
    relatedSlugs: ["o-que-e-uma-licenca-de-software", "como-cadastrar-quantidade-de-licencas-adquiridas"],
    sortOrder: 5,
  }),
  makeHelpArticle({
    slug: "o-que-e-uma-licenca-de-software",
    categorySlug: "software",
    title: "O que é uma licença de software?",
    quickAnswer:
      "É a autorização oficial (comprada ou gratuita) que permite à empresa instalar e usar um programa dentro de certas regras, como quantidade de computadores ou prazo de validade.",
    purpose: "Explicar o conceito de licenciamento sem termos jurídicos complicados.",
    whenToUse: "Ao organizar os programas da empresa no SAM.",
    prerequisites: "Nenhum.",
    steps: [
      "Pense na licença como o 'ingresso' ou 'contrato' que dá direito de usar o programa.",
      "Algumas licenças valem para sempre (perpétuas) e outras precisam de renovação mensal ou anual (assinaturas).",
    ],
    howToVerify: "No SAM, você enxerga as licenças separadas das instalações para poder comparar os dois números.",
    commonIssues: [
      {
        problem: "Posso instalar um programa pago em 10 PCs tendo só 5 licenças?",
        solution:
          "Não. Isso gera falta de conformidade (excedente de uso). O ideal é comprar mais licenças ou remover das máquinas que não usam.",
      },
    ],
    importantTip: "Ter o controle das licenças protege a empresa contra multas e gastos duplicados.",
    keywords: ["o que e licenca", "licenca de software", "direito de uso"],
    relatedSlugs: ["qual-a-diferenca-entre-software-instalado-e-licenciado", "o-que-significa-conformidade-de-licenciamento"],
    sortOrder: 6,
  }),
  makeHelpArticle({
    slug: "qual-a-diferenca-entre-software-instalado-e-licenciado",
    categorySlug: "software",
    title: "Qual a diferença entre software instalado e software licenciado?",
    quickAnswer:
      "Software instalado é o programa que realmente está nos computadores da empresa. Software licenciado é a quantidade de autorizações que a empresa comprou e tem direito de usar.",
    purpose: "Explicar por que o SAM compara esses dois números na reconciliação.",
    whenToUse: "Ao analisar a aba 'Reconciliação' do módulo Softwares (SAM).",
    prerequisites: "Nenhum.",
    steps: [
      "Veja na aba 'Instalações' onde o programa está instalado de fato.",
      "Veja na aba 'Licenças' quantos direitos de uso a empresa possui.",
      "Compare os dois na aba 'Reconciliação': o ideal é que as instalações não ultrapassem as licenças.",
    ],
    howToVerify: "A aba Reconciliação mostra o saldo entre instalados e licenciados.",
    commonIssues: [
      {
        problem: "Há mais instalações do que licenças.",
        solution: "Revise os computadores que realmente precisam do programa e desinstale dos demais, ou adquira mais licenças.",
      },
    ],
    importantTip: "Instalar sem licença pode gerar problemas legais; comprar licenças demais gera desperdício.",
    keywords: ["instalado vs licenciado", "diferenca", "reconciliacao"],
    relatedSlugs: ["como-verificar-mais-instalacoes-que-licencas", "o-que-significa-conformidade-de-licenciamento"],
    sortOrder: 7,
  }),
  makeHelpArticle({
    slug: "como-cadastrar-quantidade-de-licencas-adquiridas",
    categorySlug: "software",
    title: "Como cadastrar a quantidade de licenças adquiridas?",
    quickAnswer:
      "Na aba 'Licenças' de 'Softwares (SAM)', ao criar ou editar uma licença, informe o número total de assentos/unidades compradas no campo de quantidade.",
    purpose: "Definir o limite correto de uso para aquele programa.",
    whenToUse: "Ao registrar uma compra ou quando a empresa comprar licenças extras.",
    prerequisites: "Permissão de escrita em SAM.",
    steps: [
      "Acesse 'Softwares (SAM)' -> aba 'Licenças'.",
      "Crie uma nova licença ou edite a existente.",
      "Informe a quantidade total adquirida e salve.",
    ],
    howToVerify: "A quantidade atualizada aparecerá na tabela de licenças e na reconciliação.",
    commonIssues: [
      {
        problem: "Compramos mais 5 licenças do mesmo software.",
        solution: "Você pode cadastrar um novo registro de licença (para manter o histórico de cada nota/contrato) ou atualizar a quantidade, conforme o padrão da empresa.",
      },
    ],
    importantTip: "Mantenha o comprovante ou número do contrato anotado no registro da licença.",
    keywords: ["quantidade licencas", "assentos", "comprar licenca"],
    relatedSlugs: ["como-registrar-uma-licenca", "como-atualizar-informacoes-de-uma-licenca"],
    sortOrder: 8,
  }),
  makeHelpArticle({
    slug: "como-registrar-contratos-de-software",
    categorySlug: "software",
    title: "Como registrar contratos de software?",
    quickAnswer:
      "Ao cadastrar ou editar uma licença na aba 'Licenças' (ou uma assinatura na aba 'SaaS'), preencha os campos de contrato, fornecedor, valor e vigência.",
    purpose: "Centralizar as informações comerciais dos programas pagos.",
    whenToUse: "Ao fechar contratos de licenciamento ou assinaturas mensais/anuais.",
    prerequisites: "Permissão de escrita em SAM.",
    steps: [
      "Vá em 'Softwares (SAM)'.",
      "Para softwares tradicionais, use a aba 'Licenças'; para serviços em nuvem por assinatura, use a aba 'SaaS'.",
      "Preencha os dados do contrato, datas de início/término e valor, e salve.",
    ],
    howToVerify: "Os dados contratuais ficarão visíveis na listagem correspondente.",
    commonIssues: [
      {
        problem: "Não sei se cadastro em Licenças ou SaaS.",
        solution: "Se for programa instalado no PC (ex: pacote Office local), use Licenças; se for serviço online por usuário/mês (ex: ferramenta web), use SaaS.",
      },
    ],
    importantTip: "Revise os contratos próximos do vencimento para evitar renovação automática indesejada.",
    keywords: ["contrato software", "licenca contrato", "saas"],
    relatedSlugs: ["como-acompanhar-softwares-saas", "como-acompanhar-a-validade-de-uma-licenca"],
    sortOrder: 9,
  }),
  makeHelpArticle({
    slug: "como-acompanhar-a-validade-de-uma-licenca",
    categorySlug: "software",
    title: "Como acompanhar a validade de uma licença?",
    quickAnswer:
      "Consulte a aba 'Licenças' ou 'SaaS' em 'Softwares (SAM)' para ver as datas de vencimento, ou exporte o relatório CSV do módulo.",
    purpose: "Evitar que programas essenciais parem de funcionar por licença vencida.",
    whenToUse: "Mensalmente ou antes de planejar o orçamento.",
    prerequisites: "Datas de validade preenchidas nas licenças.",
    steps: [
      "Acesse 'Softwares (SAM)' no menu lateral.",
      "Abra a aba 'Licenças' (ou 'SaaS') e verifique as datas de expiração exibidas.",
      "Para compartilhar com compras, clique para exportar o relatório CSV.",
    ],
    howToVerify: "As datas de término aparecem claramente em cada registro.",
    commonIssues: [
      {
        problem: "A licença é perpétua (não vence).",
        solution: "Deixe a data de expiração em branco e marque o tipo como perpétua.",
      },
    ],
    importantTip: "Anote o prazo de aviso prévio para cancelamento caso não queira renovar alguma assinatura.",
    keywords: ["validade licenca", "expiracao", "vencimento software"],
    relatedSlugs: ["como-registrar-contratos-de-software", "como-atualizar-informacoes-de-uma-licenca"],
    sortOrder: 10,
  }),
  makeHelpArticle({
    slug: "como-identificar-softwares-instalados-nos-equipamentos",
    categorySlug: "software",
    title: "Como identificar softwares instalados nos equipamentos?",
    quickAnswer:
      "Acesse 'Softwares (SAM)' e clique na aba 'Instalações'. Ali ficam listados os programas detectados pelo Agente de Inventário ou cadastrados manualmente.",
    purpose: "Enxergar quais programas estão instalados na empresa sem precisar olhar computador por computador.",
    whenToUse: "Para auditar programas instalados, buscar softwares não autorizados ou conferir versões.",
    prerequisites: "Agente de Inventário ativo nos computadores ou instalações registradas.",
    steps: [
      "Clique em 'Softwares (SAM)' no menu lateral.",
      "Selecione a aba 'Instalações'.",
      "Use a busca ou filtros para encontrar um programa ou computador específico.",
    ],
    howToVerify: "A lista exibirá o nome do programa, versão e em qual equipamento está instalado.",
    commonIssues: [
      {
        problem: "Um computador não aparece na lista de instalações.",
        solution: "Verifique se o Agente de Inventário está instalado e ativo nesse computador na tela 'Agente de Inventário'.",
      },
    ],
    importantTip: "O Agente de Inventário atualiza automaticamente a lista de programas instalados.",
    keywords: ["softwares instalados", "aba instalacoes", "programas no pc"],
    relatedSlugs: ["como-consultar-quais-computadores-possuem-software", "como-os-softwares-chegam-ao-sam"],
    sortOrder: 11,
  }),
  makeHelpArticle({
    slug: "como-consultar-quais-computadores-possuem-software",
    categorySlug: "software",
    title: "Como consultar quais computadores possuem determinado software?",
    quickAnswer:
      "Em 'Softwares (SAM)' -> aba 'Instalações', digite o nome do programa na pesquisa para filtrar e ver todos os equipamentos onde ele está instalado.",
    purpose: "Localizar rapidamente quem usa um programa específico (para atualização, suporte ou retirada de licença).",
    whenToUse: "Quando precisar atualizar um programa ou liberar licenças de quem não usa mais.",
    prerequisites: "Permissão de leitura em SAM.",
    steps: [
      "Acesse 'Softwares (SAM)' no menu lateral.",
      "Clique na aba 'Instalações'.",
      "Digite o nome do software no campo de busca.",
      "Veja na coluna de equipamento/CI todos os computadores encontrados.",
    ],
    howToVerify: "A tabela filtrará mostrando apenas as instalações daquele programa.",
    commonIssues: [
      {
        problem: "O programa aparece com nomes ligeiramente diferentes.",
        solution: "Pesquise por uma palavra curta do nome (ex: 'Chrome' ou 'Adobe').",
      },
    ],
    importantTip: "Você também pode perguntar ao Assistente de IA quais equipamentos possuem um software instalado.",
    keywords: ["quais computadores", "onde esta instalado", "filtrar software"],
    relatedSlugs: ["como-identificar-softwares-instalados-nos-equipamentos", "como-associar-uma-instalacao-a-um-equipamento"],
    sortOrder: 12,
  }),
  makeHelpArticle({
    slug: "como-associar-uma-instalacao-a-um-equipamento",
    categorySlug: "software",
    title: "Como associar uma instalação a um equipamento?",
    quickAnswer:
      "Na aba 'Instalações' de 'Softwares (SAM)', ao registrar manualmente uma instalação, selecione o equipamento (CI/Ativo) correspondente e salve. Instalações vindas do Agente já chegam associadas.",
    purpose: "Ligar cada instalação ao computador correto para controle preciso.",
    whenToUse: "Quando registrar manualmente a instalação de um programa em um computador sem agente.",
    prerequisites: "Software e equipamento cadastrados, e permissão de escrita em SAM.",
    steps: [
      "Acesse 'Softwares (SAM)' -> aba 'Instalações'.",
      "Clique para registrar nova instalação.",
      "Selecione o software e escolha o equipamento (CI/Ativo) correspondente.",
      "Salve.",
    ],
    howToVerify: "A instalação passará a mostrar o nome do equipamento na listagem.",
    commonIssues: [
      {
        problem: "O equipamento não aparece para selecionar.",
        solution: "Verifique se ele já está cadastrado na CMDB ou em Ativos.",
      },
    ],
    importantTip: "Sempre que possível, use o Agente de Inventário para manter essas associações automáticas.",
    keywords: ["associar instalacao", "vincular software equipamento"],
    relatedSlugs: ["como-identificar-softwares-instalados-nos-equipamentos", "como-atribuir-licenca-sam"],
    sortOrder: 13,
  }),
  makeHelpArticle({
    slug: "o-que-significa-conformidade-de-licenciamento",
    categorySlug: "software",
    title: "O que significa conformidade de licenciamento?",
    quickAnswer:
      "Significa estar em dia com as regras do fabricante: a quantidade de instalações ou usuários utilizando o programa é menor ou igual à quantidade de licenças válidas que a empresa comprou.",
    purpose: "Garantir que a empresa não esteja usando programas sem licença nem pagando por algo irregular.",
    whenToUse: "Ao revisar a aba 'Reconciliação' do módulo SAM.",
    prerequisites: "Nenhum.",
    steps: [
      "Abra 'Softwares (SAM)' e clique na aba 'Reconciliação'.",
      "Observe os status mostrados: 'Dentro da estimativa' (tudo certo), 'Possível excedente' (mais uso do que licenças), 'Direitos ociosos' (licenças sobrando) ou 'Pendente validação'.",
    ],
    howToVerify: "Softwares com status 'Dentro da estimativa' estão em conformidade.",
    commonIssues: [
      {
        problem: "Apareceu 'Pendente validação'.",
        solution: "Significa que ainda falta conferir a quantidade de licenças ou vincular as instalações corretamente.",
      },
    ],
    importantTip: "Fazer a reconciliação periódica evita surpresas desagradáveis em auditorias de fabricantes.",
    keywords: ["conformidade", "compliance", "reconciliacao sam"],
    relatedSlugs: ["como-verificar-mais-instalacoes-que-licencas", "como-identificar-licencas-sem-utilizacao"],
    sortOrder: 14,
  }),
  makeHelpArticle({
    slug: "como-verificar-mais-instalacoes-que-licencas",
    categorySlug: "software",
    title: "Como verificar se existem mais instalações do que licenças disponíveis?",
    quickAnswer:
      "Acesse 'Softwares (SAM)' e clique na aba 'Reconciliação'. Os programas com mais instalações do que licenças aparecem sinalizados como 'Possível excedente'.",
    purpose: "Identificar rapidamente riscos de falta de licença.",
    whenToUse: "Em conferências mensais ou antes de compras de software.",
    prerequisites: "Licenças e instalações registradas no SAM.",
    steps: [
      "Clique em 'Softwares (SAM)' no menu lateral.",
      "Abra a aba 'Reconciliação'.",
      "Procure os itens marcados como 'Possível excedente' e compare a coluna de licenças com a de instalações/atribuições.",
    ],
    howToVerify: "O painel destaca visualmente a diferença entre o adquirido e o utilizado.",
    commonIssues: [
      {
        problem: "Comprei as licenças, mas ainda não cadastrei no SAM.",
        solution: "Cadastre as licenças na aba 'Licenças' para que a reconciliação recalcule o saldo corretamente.",
      },
    ],
    importantTip: "Quando identificar excedente, verifique primeiro se há máquinas antigas com o programa instalado sem uso.",
    keywords: ["mais instalacoes que licencas", "excedente", "falta de licenca"],
    relatedSlugs: ["o-que-significa-conformidade-de-licenciamento", "como-identificar-licencas-sem-utilizacao"],
    sortOrder: 15,
  }),
  makeHelpArticle({
    slug: "como-identificar-licencas-sem-utilizacao",
    categorySlug: "software",
    title: "Como identificar licenças sem utilização?",
    quickAnswer:
      "Na aba 'Reconciliação' de 'Softwares (SAM)', observe os softwares marcados como 'Direitos ociosos', e na aba 'Atribuições' veja quais licenças não estão vinculadas a ninguém.",
    purpose: "Economizar dinheiro reaproveitando ou cancelando licenças que ninguém está usando.",
    whenToUse: "Antes de aprovar novas compras de software ou na renovação anual.",
    prerequisites: "Permissão de leitura em SAM.",
    steps: [
      "Acesse 'Softwares (SAM)' -> aba 'Reconciliação'.",
      "Identifique programas com status 'Direitos ociosos'.",
      "Confira na aba 'Atribuições' quem está usando cada licença para decidir se pode redistribuir ou reduzir o contrato.",
    ],
    howToVerify: "Você verá exatamente quantas licenças compradas estão livres.",
    commonIssues: [
      {
        problem: "Um ex-funcionário ainda está ocupando uma licença.",
        solution: "Remova a atribuição na aba 'Atribuições' para liberar a licença para outra pessoa.",
      },
    ],
    importantTip: "Reaproveitar licenças ociosas é uma das formas mais rápidas de reduzir custos de TI.",
    keywords: ["licencas sem utilizacao", "ociosas", "economia", "sobrando"],
    relatedSlugs: ["como-verificar-mais-instalacoes-que-licencas", "como-acompanhar-softwares-saas"],
    sortOrder: 16,
  }),
  makeHelpArticle({
    slug: "como-acompanhar-softwares-saas",
    categorySlug: "software",
    title: "Como acompanhar softwares SaaS?",
    quickAnswer:
      "Acesse 'Softwares (SAM)' e clique na aba 'SaaS' para cadastrar e acompanhar assinaturas em nuvem (como ferramentas online pagas por usuário/mês), valores e datas de renovação.",
    purpose: "Controlar serviços online que não precisam de instalação local, mas geram custo recorrente.",
    whenToUse: "Para ferramentas web como e-mail em nuvem, CRM, design online e colaboração.",
    prerequisites: "Permissão de leitura ou escrita em SAM.",
    steps: [
      "Clique em 'Softwares (SAM)' no menu lateral.",
      "Abra a aba 'SaaS'.",
      "Consulte as assinaturas cadastradas ou clique para adicionar uma nova assinatura informando fornecedor, quantidade de assentos, valor e renovação.",
    ],
    howToVerify: "A assinatura aparecerá listada na aba 'SaaS' com seu custo e quantidade de usuários.",
    commonIssues: [
      {
        problem: "O Agente de Inventário não detectou um serviço que só roda no navegador.",
        solution: "Serviços puramente web (SaaS) devem ser cadastrados diretamente na aba 'SaaS'.",
      },
    ],
    importantTip: "Acompanhe mensalmente os assentos de SaaS para não pagar por usuários inativos.",
    keywords: ["saas", "nuvem", "assinatura", "ferramenta online"],
    relatedSlugs: ["como-registrar-contratos-de-software", "como-identificar-licencas-sem-utilizacao"],
    sortOrder: 17,
  }),
  makeHelpArticle({
    slug: "como-atualizar-informacoes-de-uma-licenca",
    categorySlug: "software",
    title: "Como atualizar informações de uma licença?",
    quickAnswer:
      "Vá em 'Softwares (SAM)' -> aba 'Licenças', localize a licença desejada, abra a edição, atualize quantidade, validade ou contrato e salve.",
    purpose: "Manter os dados de licenciamento alinhados com renovações e aditivos.",
    whenToUse: "Quando uma licença for renovada ou tiver a quantidade alterada.",
    prerequisites: "Permissão de escrita em SAM.",
    steps: [
      "Acesse 'Softwares (SAM)' e clique na aba 'Licenças'.",
      "Localize o registro da licença que precisa de ajuste.",
      "Edite os campos necessários (como data de expiração ou quantidade) e salve.",
    ],
    howToVerify: "As informações atualizadas aparecerão imediatamente na tabela.",
    commonIssues: [
      {
        problem: "Não encontro o botão de editar.",
        solution: "Verifique se seu perfil possui permissão de escrita em SAM (`sam:write`).",
      },
    ],
    importantTip: "Sempre atualize a data de expiração logo após assinar a renovação do contrato.",
    keywords: ["atualizar licenca", "editar licenca", "renovar licenca"],
    relatedSlugs: ["como-registrar-uma-licenca", "como-acompanhar-a-validade-de-uma-licenca"],
    sortOrder: 18,
  }),
  makeHelpArticle({
    slug: "como-consultar-historico-de-instalacoes-sam",
    categorySlug: "software",
    title: "Como consultar o histórico de instalações?",
    quickAnswer:
      "Na aba 'Instalações' de 'Softwares (SAM)', você consulta todas as instalações registradas com data de detecção/cadastro; também é possível exportar o relatório CSV do módulo.",
    purpose: "Acompanhar quando e onde os programas foram instalados.",
    whenToUse: "Para verificar mudanças recentes de software nos equipamentos.",
    prerequisites: "Permissão de leitura em SAM.",
    steps: [
      "Clique em 'Softwares (SAM)' no menu lateral.",
      "Abra a aba 'Instalações'.",
      "Use a busca por programa ou equipamento e confira as datas exibidas.",
    ],
    howToVerify: "A listagem exibe as instalações com suas datas e status.",
    commonIssues: [
      {
        problem: "Um programa foi desinstalado do computador.",
        solution: "Nas próximas coletas do Agente de Inventário ou na edição manual, o status da instalação é atualizado.",
      },
    ],
    importantTip: "Para guardar registros históricos mensais, exporte o relatório de SAM em CSV no módulo 'Relatórios'.",
    keywords: ["historico instalacoes", "quando foi instalado", "sam historico"],
    relatedSlugs: ["como-identificar-softwares-instalados-nos-equipamentos", "como-consultar-dados-de-software-relatorios"],
    sortOrder: 19,
  }),
  makeHelpArticle({
    slug: "como-importar-inventario-de-software",
    categorySlug: "software",
    title: "Como importar inventário de software?",
    quickAnswer:
      "Em 'Softwares (SAM)', use o botão de importação CSV para carregar uma lista de produtos de software a partir de uma planilha.",
    purpose: "Acelerar o cadastro inicial de programas sem digitar um por um.",
    whenToUse: "Quando você já tiver uma planilha organizada dos softwares usados na empresa.",
    prerequisites: "Arquivo CSV preparado e permissão de escrita em SAM.",
    steps: [
      "Acesse 'Softwares (SAM)' no menu lateral.",
      "Clique no botão de importar CSV.",
      "Siga as instruções das colunas no modal, envie seu arquivo e confirme.",
    ],
    howToVerify: "Os produtos importados aparecerão na aba 'Catálogo'.",
    commonIssues: [
      {
        problem: "Erro no formato do arquivo.",
        solution: "Certifique-se de salvar a planilha no formato `.csv` com codificação UTF-8.",
      },
    ],
    importantTip: "Para coletar automaticamente os programas instalados nos computadores, prefira instalar o Agente de Inventário.",
    keywords: ["importar software", "csv sam", "importar inventario"],
    relatedSlugs: ["como-cadastrar-um-software", "como-os-softwares-chegam-ao-sam"],
    sortOrder: 20,
  }),
];
