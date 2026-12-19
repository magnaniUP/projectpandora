import { makeHelpArticle } from "./catalog-helper";
import { HelpArticleItem } from "./types";

export const CATALOG_PART_2A: HelpArticleItem[] = [
  // =========================================================================
  // 5.7 DISCOVERY & INVENTORY (20 artigos)
  // =========================================================================
  makeHelpArticle({
    slug: "o-que-e-discovery",
    categorySlug: "discovery",
    title: "O que é Discovery?",
    quickAnswer:
      "Discovery é o recurso que ajuda a identificar equipamentos e componentes de tecnologia na infraestrutura autorizada da organização.",
    purpose:
      "Ajudar a descobrir o que existe na infraestrutura da empresa e trazer esses dados para revisão antes de cadastrá-los na CMDB.",
    whenToUse:
      "Quando quiser mapear equipamentos existentes, importar listas de inventário ou consolidar dados vindos do Agente de Inventário.",
    prerequisites:
      "Permissão de leitura ou gestão em Discovery (`discovery:read` / `discovery:manage`) e autorização expressa para atuar na rede ou equipamentos.",
    steps: [
      "No menu lateral esquerdo, clique em 'Discovery'.",
      "Explore as abas disponíveis: Execuções (Jobs), Resultados, Achados, Configurações, ITAM, Agentes e Conectores.",
      "Utilize Discovery apenas em redes e equipamentos autorizados pela organização.",
    ],
    howToVerify:
      "A tela 'Discovery & Inventory Automation' abrirá exibindo o painel e as abas do módulo.",
    commonIssues: [
      {
        problem: "Alguns tipos de varredura de rede aparecem como indisponíveis diretamente no navegador.",
        solution:
          "Na versão atual, o aplicativo web executa diretamente inspeção local, importação externa (JSON/CSV) e recebimento via Agente de Inventário. Varreduras por faixa de IP exigem um coletor externo ou o Agente.",
      },
    ],
    importantTip:
      "O Discovery deve ser utilizado exclusivamente em redes e equipamentos autorizados pela sua organização.",
    keywords: ["discovery", "o que e discovery", "descoberta", "inventario"],
    relatedSlugs: ["para-que-serve-a-descoberta-automatica", "qual-a-diferenca-entre-discovery-e-inventario"],
    sortOrder: 1,
  }),
  makeHelpArticle({
    slug: "para-que-serve-a-descoberta-automatica",
    categorySlug: "discovery",
    title: "Para que serve a descoberta automática?",
    quickAnswer:
      "Serve para evitar o trabalho manual de digitar dezenas de equipamentos, identificando hardware, sistema e rede automaticamente para você apenas revisar e aprovar.",
    purpose: "Reduzir erros de digitação e manter o cadastro de tecnologia sempre atualizado.",
    whenToUse: "Ao levantar o inventário inicial da empresa ou atualizar dados periodicamente.",
    prerequisites: "Permissão de gestão em Discovery e autorização na infraestrutura.",
    steps: [
      "Execute uma importação, inspeção ou colete dados com o Agente de Inventário.",
      "Revise os equipamentos encontrados na aba de Resultados.",
      "Aprove a criação ou atualização para enviar os dados limpos para a CMDB.",
    ],
    howToVerify: "Os equipamentos aprovados passam a aparecer na CMDB sem duplicidade.",
    commonIssues: [
      {
        problem: "Achei que ia direto para a CMDB sem avisar.",
        solution:
          "O Discovery passa por uma etapa de revisão para você aprovar ou rejeitar antes de alterar a CMDB.",
      },
    ],
    importantTip: "Sempre revise os resultados antes de aprovar para manter o padrão da sua empresa.",
    keywords: ["descoberta automatica", "para que serve", "automacao inventario"],
    relatedSlugs: ["o-que-e-discovery", "como-revisar-equipamentos-antes-de-adicionar-cmdb"],
    sortOrder: 2,
  }),
  makeHelpArticle({
    slug: "qual-a-diferenca-entre-discovery-e-inventario",
    categorySlug: "discovery",
    title: "Qual a diferença entre Discovery e inventário?",
    quickAnswer:
      "Discovery é o processo de encontrar e coletar informações dos equipamentos; inventário é a lista organizada final desses equipamentos (na CMDB e em Ativos) depois de revisados e aprovados.",
    purpose: "Esclarecer por que existem telas separadas para Discovery, CMDB e Ativos.",
    whenToUse: "Ao decidir onde consultar ou iniciar a coleta de dados.",
    prerequisites: "Nenhum.",
    steps: [
      "Primeiro o Discovery (ou o Agente) coleta os dados brutos.",
      "Depois você revisa esses resultados no módulo Discovery.",
      "Por fim, os dados aprovados atualizam o inventário oficial na CMDB e podem ser cruzados com Ativos (ITAM).",
    ],
    howToVerify: "Na aba 'ITAM' do módulo Discovery, você consegue comparar o que foi descoberto com o que está cadastrado em Ativos.",
    commonIssues: [
      {
        problem: "Um equipamento apareceu no Discovery, mas não está em Ativos.",
        solution:
          "Discovery alimenta a parte técnica; informações financeiras e patrimoniais em Ativos precisam ser vinculadas ou confirmadas por pessoas autorizadas.",
      },
    ],
    importantTip: "Pense no Discovery como o 'radar' e na CMDB/Ativos como o 'cadastro oficial'.",
    keywords: ["diferenca discovery e inventario", "radar", "cadastro oficial"],
    relatedSlugs: ["o-que-e-discovery", "como-relacionar-resultados-aos-ativos"],
    sortOrder: 3,
  }),
  makeHelpArticle({
    slug: "como-iniciar-uma-descoberta",
    categorySlug: "discovery",
    title: "Como iniciar uma descoberta?",
    quickAnswer:
      "Acesse 'Discovery' no menu lateral, clique para iniciar uma nova execução, escolha um método suportado no ambiente (como importação externa ou inspeção local) ou use o Agente de Inventário nos equipamentos.",
    purpose: "Coletar informações técnicas de equipamentos autorizados.",
    whenToUse: "Quando quiser trazer novos dados de infraestrutura para revisão.",
    prerequisites: "Permissão `discovery:manage` e autorização sobre o alvo.",
    steps: [
      "Clique em 'Discovery' no menu lateral.",
      "Clique no botão para iniciar uma nova descoberta.",
      "Escolha o tipo de coleta suportado (por exemplo, Importação Externa JSON/CSV ou Inspeção Local) e preencha os campos solicitados.",
      "Confirme para iniciar e acompanhe na aba de Execuções (Jobs).",
    ],
    howToVerify: "Uma nova linha aparecerá na lista de execuções com o status atual.",
    commonIssues: [
      {
        problem: "Quero varrer uma faixa de IP da rede interna diretamente pelo site.",
        solution:
          "Na versão atual, o aplicativo web não executa varredura direta de rede IP a partir do navegador/servidor web; para redes internas, utilize um coletor externo ou instale o Agente de Inventário.",
      },
    ],
    importantTip: "Utilize Discovery somente em redes e equipamentos formalmente autorizados.",
    keywords: ["iniciar descoberta", "executar discovery", "nova descoberta"],
    relatedSlugs: ["como-descobrir-equipamentos-de-uma-rede", "como-consultar-os-resultados-discovery"],
    sortOrder: 4,
  }),
  makeHelpArticle({
    slug: "como-descobrir-equipamentos-de-uma-rede",
    categorySlug: "discovery",
    title: "Como descobrir equipamentos de uma rede?",
    quickAnswer:
      "Na versão atual, a descoberta direta por faixa de IP a partir do aplicativo web não é executada localmente: utilize o Agente de Inventário nos computadores/servidores ou importe os dados coletados por um coletor externo autorizado.",
    purpose:
      "Explicar honestamente como descobrir equipamentos de rede na versão atual sem gerar frustração.",
    whenToUse: "Quando precisar mapear computadores e servidores de uma rede da empresa.",
    prerequisites: "Autorização da equipe responsável pela rede.",
    steps: [
      "Para computadores e servidores (Windows, Linux, macOS): instale e ative o Agente de Inventário pelo menu 'Agente de Inventário'.",
      "Se você já tiver um arquivo JSON ou CSV exportado por outra ferramenta autorizada, acesse 'Discovery' e use a opção de Importação Externa.",
      "Se usar um coletor externo integrado à organização, configure a tarefa e as credenciais na aba 'Conectores'.",
    ],
    howToVerify: "Os equipamentos coletados aparecerão na aba de Resultados do módulo Discovery.",
    commonIssues: [
      {
        problem: "Tentei criar uma varredura de IP direto na web e apareceu indicação de que requer coletor externo.",
        solution:
          "Isso é esperado: por segurança de rede, o navegador e o servidor web não alcançam sua rede interna privada sem um agente ou coletor local.",
      },
    ],
    importantTip: "O Agente de Inventário é a forma mais simples e segura de manter computadores e servidores sempre descobertos.",
    keywords: ["descobrir equipamentos rede", "varredura rede", "coletor externo"],
    relatedSlugs: ["o-que-e-um-intervalo-de-enderecos-ip", "o-que-e-o-agente-de-inventario"],
    sortOrder: 5,
  }),
  makeHelpArticle({
    slug: "o-que-e-um-intervalo-de-enderecos-ip",
    categorySlug: "discovery",
    title: "O que é um intervalo de endereços IP?",
    quickAnswer:
      "É uma faixa de endereços numéricos usada para identificar um grupo de equipamentos na rede da empresa (por exemplo, de 192.168.1.1 até 192.168.1.254).",
    purpose: "Explicar de forma simples o que significa esse termo quando aparecer nas configurações.",
    whenToUse: "Ao configurar ou ler informações de redes autorizadas no Discovery.",
    prerequisites: "Nenhum.",
    steps: [
      "Pense no endereço IP como o 'número da casa' de cada aparelho na rede.",
      "Um intervalo de IPs (ou sub-rede, como 192.168.1.0/24) representa todas as 'casas' daquela rua (rede).",
    ],
    howToVerify: "Você verá esse formato ao definir ou consultar configurações de rede no Discovery.",
    commonIssues: [
      {
        problem: "Não sei qual é o intervalo de IP da minha empresa.",
        solution: "Nunca chute um intervalo; peça a faixa exata e autorizada ao responsável pela rede/TI.",
      },
    ],
    importantTip: "Jamais informe intervalos de IP de redes externas ou que não pertençam à sua organização.",
    keywords: ["intervalo ip", "sub-rede", "faixa ip", "cidr"],
    relatedSlugs: ["como-informar-uma-rede-para-descoberta", "como-descobrir-equipamentos-de-uma-rede"],
    sortOrder: 6,
  }),
  makeHelpArticle({
    slug: "como-informar-uma-rede-para-descoberta",
    categorySlug: "discovery",
    title: "Como informar uma rede para descoberta?",
    quickAnswer:
      "Na aba 'Configurações' ou ao criar uma tarefa de descoberta no módulo 'Discovery', informe o alvo/rede autorizado no campo indicado (lembrando que varreduras de IP exigem coletor externo ativo).",
    purpose: "Registrar qual rede deve ser inventariada por um coletor autorizado.",
    whenToUse: "Ao preparar uma configuração de descoberta para um coletor externo.",
    prerequisites: "Permissão `discovery:manage` e confirmação de que a rede é autorizada.",
    steps: [
      "Acesse 'Discovery' -> aba 'Configurações'.",
      "Crie ou edite uma configuração informando o nome, o tipo e o intervalo de rede autorizado.",
      "Salve a configuração.",
    ],
    howToVerify: "A configuração ficará salva na lista para ser usada por coletores autorizados.",
    commonIssues: [
      {
        problem: "Salvei a configuração, mas a varredura não rodou sozinha na rede interna.",
        solution: "Varreduras de rede interna dependem de um coletor externo conectado; pelo app web, use o Agente de Inventário ou Importação Externa.",
      },
    ],
    importantTip: "Só cadastre redes sobre as quais sua organização tem autorização formal.",
    keywords: ["informar rede", "configurar rede discovery", "alvo"],
    relatedSlugs: ["o-que-e-um-intervalo-de-enderecos-ip", "como-configurar-uma-nova-tarefa-discovery"],
    sortOrder: 7,
  }),
  makeHelpArticle({
    slug: "como-consultar-os-resultados-discovery",
    categorySlug: "discovery",
    title: "Como consultar os resultados?",
    quickAnswer:
      "Acesse 'Discovery' no menu lateral e clique na aba 'Resultados' (ou 'Achados') para ver todos os equipamentos e itens encontrados nas execuções.",
    purpose: "Visualizar o que foi coletado antes de aprovar para a CMDB.",
    whenToUse: "Após concluir uma importação, execução de descoberta ou envio do Agente.",
    prerequisites: "Permissão de leitura em Discovery (`discovery:read`).",
    steps: [
      "Clique em 'Discovery' no menu lateral.",
      "Acesse a aba 'Resultados' para ver os equipamentos identificados.",
      "Use a aba 'Achados' (Findings) para conferir alertas ou divergências encontradas.",
    ],
    howToVerify: "Os itens aparecerão listados com nome, tipo detectado e status de revisão.",
    commonIssues: [
      {
        problem: "A aba de resultados está vazia.",
        solution: "Confira na aba 'Execuções' se a coleta já foi concluída e se encontrou algum equipamento.",
      },
    ],
    importantTip: "Revise os resultados regularmente para manter a CMDB sempre atualizada.",
    keywords: ["consultar resultados", "aba resultados", "achados discovery"],
    relatedSlugs: ["o-que-significa-uma-descoberta-concluida", "como-revisar-equipamentos-antes-de-adicionar-cmdb"],
    sortOrder: 8,
  }),
  makeHelpArticle({
    slug: "o-que-significa-uma-descoberta-concluida",
    categorySlug: "discovery",
    title: "O que significa uma descoberta concluída?",
    quickAnswer:
      "Significa que a tarefa de coleta terminou sem erros críticos e os equipamentos encontrados já estão disponíveis na aba 'Resultados' para você revisar.",
    purpose: "Confirmar que a etapa de coleta terminou e passou para a etapa de revisão.",
    whenToUse: "Ao acompanhar o status na aba de Execuções (Jobs) do Discovery.",
    prerequisites: "Nenhum.",
    steps: [
      "Na aba de Execuções, confira o selo de status 'Concluída'.",
      "Clique para abrir os detalhes ou vá para a aba 'Resultados' para aprovar os itens.",
    ],
    howToVerify: "O total de itens encontrados aparece ao lado da execução concluída.",
    commonIssues: [
      {
        problem: "Deu 'Concluída', mas com 0 itens encontrados.",
        solution: "Isso significa que a tarefa rodou, mas nenhum equipamento respondeu ou o arquivo importado estava vazio.",
      },
    ],
    importantTip: "Descoberta concluída ainda não altera a CMDB automaticamente até que você revise e aprove.",
    keywords: ["descoberta concluida", "status concluida", "job discovery"],
    relatedSlugs: ["o-que-significa-uma-descoberta-com-falhas", "como-consultar-os-resultados-discovery"],
    sortOrder: 9,
  }),
  makeHelpArticle({
    slug: "o-que-significa-uma-descoberta-com-falhas",
    categorySlug: "discovery",
    title: "O que significa uma descoberta com falhas?",
    quickAnswer:
      "Significa que a tarefa encontrou algum erro durante a execução (como arquivo inválido, falta de permissão ou coletor indisponível) e não conseguiu coletar todos os dados.",
    purpose: "Alertar que a coleta não foi completa e precisa de verificação.",
    whenToUse: "Quando uma execução aparecer com status de falha ou erro no Discovery.",
    prerequisites: "Acesso à aba de Execuções do Discovery.",
    steps: [
      "Abra a execução com falha na aba de Execuções.",
      "Leia a mensagem de erro exibida nos detalhes.",
      "Corrija o motivo (por exemplo, formato do arquivo ou credencial na aba Conectores) e execute novamente.",
    ],
    howToVerify: "Na nova execução, o status deverá mudar para concluída.",
    commonIssues: [
      {
        problem: "Falha por credencial inválida.",
        solution: "Peça a um responsável técnico para revisar a credencial na aba 'Conectores'.",
      },
    ],
    importantTip: "Não tente repetir várias vezes sem ler a mensagem de erro primeiro.",
    keywords: ["descoberta com falhas", "erro discovery", "falha coleta"],
    relatedSlugs: ["o-que-significa-uma-descoberta-concluida", "por-que-alguns-equipamentos-nao-aparecem"],
    sortOrder: 10,
  }),
  makeHelpArticle({
    slug: "como-identificar-equipamentos-encontrados",
    categorySlug: "discovery",
    title: "Como identificar equipamentos encontrados?",
    quickAnswer:
      "Na aba 'Resultados' do Discovery, cada linha mostra o nome do equipamento (hostname), endereço IP, sistema operacional ou tipo detectado para você reconhecer facilmente.",
    purpose: "Saber exatamente qual aparelho da empresa cada resultado representa.",
    whenToUse: "Durante a revisão de resultados do Discovery.",
    prerequisites: "Resultados disponíveis na aba 'Resultados'.",
    steps: [
      "Abra 'Discovery' -> aba 'Resultados'.",
      "Confira o nome na rede, o IP, o fabricante/modelo e o número de série (quando coletado).",
      "Compare com sua lista de equipamentos na CMDB ou em Ativos.",
    ],
    howToVerify: "Você conseguirá associar cada resultado a um computador, servidor ou aparelho real.",
    commonIssues: [
      {
        problem: "O nome aparece genérico (ex: DESKTOP-ABC123).",
        solution: "Use o endereço IP, o usuário logado ou o número de série nos detalhes do resultado para identificar de quem é.",
      },
    ],
    importantTip: "Padronizar os nomes dos computadores na empresa facilita muito essa identificação.",
    keywords: ["identificar equipamentos", "resultados discovery", "hostname"],
    relatedSlugs: ["como-evitar-registros-duplicados-discovery", "como-revisar-equipamentos-antes-de-adicionar-cmdb"],
    sortOrder: 11,
  }),
  makeHelpArticle({
    slug: "como-evitar-registros-duplicados-discovery",
    categorySlug: "discovery",
    title: "Como evitar registros duplicados?",
    quickAnswer:
      "Confira se o equipamento encontrado pelo sistema corresponde a um computador que já está cadastrado. Se for o mesmo equipamento, aprove como atualização do item existente em vez de criar um novo.",
    purpose: "Manter a CMDB limpa, com apenas um registro por equipamento real.",
    whenToUse: "Sempre que revisar resultados novos no Discovery.",
    prerequisites: "Permissão `discovery:manage`.",
    steps: [
      "Na aba 'Resultados' do Discovery, verifique se o sistema já sugeriu correspondência com um item da CMDB.",
      "Pesquise na CMDB pelo nome ou número de série em caso de dúvida.",
      "Se o equipamento já existir na CMDB, escolha a opção de aprovar atualização no item existente; só aprove criação de novo item se ele realmente ainda não existir.",
    ],
    howToVerify: "Após aprovar a atualização, o item existente é enriquecido sem criar cópias.",
    commonIssues: [
      {
        problem: "Aprovei criação e duplicou um servidor.",
        solution: "Arquive o registro duplicado na CMDB e mantenha apenas o principal.",
      },
    ],
    importantTip: "Nunca aprove tudo no automático sem antes checar se já existe cadastro na CMDB.",
    keywords: ["evitar duplicados discovery", "atualizar existente", "reconciliacao"],
    relatedSlugs: ["como-evitar-cadastros-duplicados-cmdb", "como-revisar-equipamentos-antes-de-adicionar-cmdb"],
    sortOrder: 12,
  }),
  makeHelpArticle({
    slug: "como-revisar-equipamentos-antes-de-adicionar-cmdb",
    categorySlug: "discovery",
    title: "Como revisar equipamentos antes de adicioná-los à CMDB?",
    quickAnswer:
      "Na aba 'Resultados' do Discovery, confira os dados de cada item encontrado e escolha entre Aprovar criação (item novo), Aprovar atualização (item já cadastrado) ou Rejeitar (ignorar).",
    purpose: "Garantir que apenas equipamentos válidos e autorizados entrem na CMDB.",
    whenToUse: "Depois de qualquer coleta ou importação no Discovery.",
    prerequisites: "Permissão `discovery:manage`.",
    steps: [
      "Acesse 'Discovery' -> aba 'Resultados'.",
      "Clique no item encontrado para conferir nome, tipo, IP e especificações.",
      "Se for válido e novo, aprove a criação na CMDB.",
      "Se já existir na CMDB, aprove a atualização do item correspondente.",
      "Se for um aparelho pessoal/visitante que não pertence à empresa, clique em rejeitar.",
    ],
    howToVerify: "Os itens aprovados passam a aparecer na tela 'CMDB'.",
    commonIssues: [
      {
        problem: "Não aparecem os botões de aprovar ou rejeitar.",
        solution: "Apenas perfis com permissão `discovery:manage` (Proprietário, Administrador ou Técnico autorizado) podem aprovar.",
      },
    ],
    importantTip: "Rejeite celulares pessoais ou aparelhos de visitantes para não sujar o inventário da empresa.",
    keywords: ["revisar equipamentos", "aprovar cmdb", "rejeitar resultado"],
    relatedSlugs: ["como-evitar-registros-duplicados-discovery", "como-relacionar-resultados-aos-ativos"],
    sortOrder: 13,
  }),
  makeHelpArticle({
    slug: "como-relacionar-resultados-aos-ativos",
    categorySlug: "discovery",
    title: "Como relacionar os resultados aos ativos?",
    quickAnswer:
      "Use a aba 'ITAM' dentro de 'Discovery' para cruzar os equipamentos descobertos com os bens cadastrados em 'Ativos', e vincule o CI criado na CMDB ao ativo correspondente.",
    purpose: "Unir os dados técnicos descobertos com o controle patrimonial e notas fiscais.",
    whenToUse: "Para conferir se todos os equipamentos descobertos na rede também têm controle patrimonial em Ativos.",
    prerequisites: "Permissão de leitura em Discovery e Ativos.",
    steps: [
      "Acesse 'Discovery' e clique na aba 'ITAM'.",
      "Veja quais equipamentos descobertos já possuem vínculo com Ativos e quais ainda estão sem vínculo.",
      "Abra o ativo correspondente em 'Ativos' -> aba '6. Ciclo & Vínculo CI' para ligá-lo ao CI da CMDB.",
    ],
    howToVerify: "O equipamento passará a aparecer vinculado nos dois módulos.",
    commonIssues: [
      {
        problem: "O Discovery encontrou um computador que não tem nota fiscal em Ativos.",
        solution: "Avise o responsável patrimonial para conferir a origem e cadastrar o ativo com os dados de compra.",
      },
    ],
    importantTip: "O cruzamento entre Discovery e Ativos ajuda a encontrar equipamentos 'esquecidos' na empresa.",
    keywords: ["relacionar resultados ativos", "cruzamento itam", "aba itam"],
    relatedSlugs: ["qual-a-diferenca-entre-discovery-e-inventario", "como-relacionar-um-ativo-a-um-ci-da-cmdb"],
    sortOrder: 14,
  }),
  makeHelpArticle({
    slug: "como-consultar-historico-das-descobertas",
    categorySlug: "discovery",
    title: "Como consultar o histórico das descobertas?",
    quickAnswer:
      "Acesse 'Discovery' e veja a aba 'Execuções' (Jobs). Ela lista todas as descobertas já rodadas com data, tipo, status e quantidade de itens encontrados.",
    purpose: "Acompanhar quando foi feita a última coleta e se houve alguma falha.",
    whenToUse: "Para auditar ou verificar a frequência das coletas.",
    prerequisites: "Permissão de leitura em Discovery.",
    steps: [
      "Clique em 'Discovery' no menu lateral.",
      "Na primeira aba (Execuções / Jobs), consulte a lista ordenada da mais recente para a mais antiga.",
    ],
    howToVerify: "Cada linha mostra data/hora, método usado e resultado.",
    commonIssues: [
      {
        problem: "Faz tempo que não há execuções novas.",
        solution: "Verifique se os agentes estão ativos ou inicie uma nova importação/coleta.",
      },
    ],
    importantTip: "Acompanhe o histórico após mudanças grandes na rede da empresa.",
    keywords: ["historico descobertas", "execucoes", "jobs discovery"],
    relatedSlugs: ["como-iniciar-uma-descoberta", "o-que-significa-uma-descoberta-concluida"],
    sortOrder: 15,
  }),
  makeHelpArticle({
    slug: "como-configurar-uma-nova-tarefa-discovery",
    categorySlug: "discovery",
    title: "Como configurar uma nova tarefa no Discovery?",
    quickAnswer:
      "Na aba 'Configurações' de 'Discovery', você pode cadastrar e salvar configurações de coleta (como alvo, método e indicação de agendamento para disparo por worker externo).",
    purpose: "Deixar pré-configuradas as rotinas de descoberta da organização.",
    whenToUse: "Quando um técnico ou administrador precisar preparar parâmetros reutilizáveis de coleta.",
    prerequisites: "Permissão `discovery:manage`.",
    steps: [
      "Acesse 'Discovery' -> aba 'Configurações'.",
      "Clique para criar uma nova configuração.",
      "Informe nome, método, escopo autorizado e salve.",
    ],
    howToVerify: "A configuração aparecerá listada na aba 'Configurações'.",
    commonIssues: [
      {
        problem: "Marquei agendamento na configuração, mas não disparou sozinho.",
        solution:
          "Na versão atual, o agendamento salvo serve como metadado para disparo por um worker/coletor externo configurado na infraestrutura.",
      },
    ],
    importantTip: "Se você precisa de atualização periódica automática de computadores e servidores, use o Agente de Inventário.",
    keywords: ["configurar tarefa", "aba configuracoes", "agendamento discovery"],
    relatedSlugs: ["como-informar-uma-rede-para-descoberta", "qual-a-diferenca-entre-descoberta-e-monitoramento-continuo"],
    sortOrder: 16,
  }),
  makeHelpArticle({
    slug: "por-que-alguns-equipamentos-nao-aparecem",
    categorySlug: "discovery",
    title: "Por que alguns equipamentos não aparecem?",
    quickAnswer:
      "Eles podem estar desligados, sem o Agente de Inventário instalado, fora do arquivo importado ou em uma rede que o aplicativo web não alcança diretamente.",
    purpose: "Ajudar a entender por que falta algum aparelho no levantamento.",
    whenToUse: "Quando você sentir falta de um computador ou impressora nos resultados.",
    prerequisites: "Nenhum.",
    steps: [
      "Verifique se o equipamento está ligado e conectado à internet/rede.",
      "Para computadores e servidores, confira na tela 'Agente de Inventário' se o agente está instalado e ativo.",
      "Para equipamentos de rede (impressoras, switches), verifique se foram incluídos na importação externa ou se foram cadastrados manualmente na CMDB.",
    ],
    howToVerify: "Após instalar o agente ou importar os dados, o equipamento aparecerá nos resultados.",
    commonIssues: [
      {
        problem: "O computador fica em home office.",
        solution: "Com o Agente de Inventário instalado, ele envia os dados pela internet assim que estiver conectado.",
      },
    ],
    importantTip: "Impressoras e roteadores não rodam o Agente de Inventário; cadastre-os na CMDB ou importe via planilha/coletor.",
    keywords: ["nao aparece", "equipamento faltando", "discovery vazio"],
    relatedSlugs: ["por-que-um-equipamento-nao-aparece-no-inventario", "como-descobrir-equipamentos-de-uma-rede"],
    sortOrder: 17,
  }),
  makeHelpArticle({
    slug: "quais-informacoes-podem-ser-coletadas-discovery",
    categorySlug: "discovery",
    title: "Quais informações podem ser coletadas?",
    quickAnswer:
      "Podem ser coletados dados técnicos do equipamento, como nome na rede (hostname), sistema operacional, fabricante, modelo, número de série, CPU, memória, endereço IP e lista de softwares instalados.",
    purpose: "Esclarecer o alcance técnico da coleta sem invadir a privacidade dos usuários.",
    whenToUse: "Antes de aprovar o uso do Discovery ou do Agente na empresa.",
    prerequisites: "Nenhum.",
    steps: [
      "Dados de hardware: processador, memória, discos, fabricante e modelo.",
      "Dados de rede: hostname e endereços IP.",
      "Dados de sistema: sistema operacional, versão e softwares instalados.",
    ],
    howToVerify: "Você pode ver todos os campos coletados ao abrir qualquer resultado na aba 'Resultados'.",
    commonIssues: [
      {
        problem: "O Discovery coleta arquivos pessoais ou senhas?",
        solution: "Não. Ele coleta apenas informações técnicas de hardware, rede e programas instalados.",
      },
    ],
    importantTip: "Valores financeiros e notas fiscais não são coletados automaticamente; devem ser preenchidos por pessoas autorizadas em 'Ativos'.",
    keywords: ["quais informacoes", "dados coletados", "privacidade discovery"],
    relatedSlugs: ["quais-informacoes-o-agente-coleta", "o-agente-coleta-senhas-ou-informacoes-pessoais"],
    sortOrder: 18,
  }),
  makeHelpArticle({
    slug: "como-identificar-equipamentos-que-deixaram-de-responder",
    categorySlug: "discovery",
    title: "Como identificar equipamentos que deixaram de responder?",
    quickAnswer:
      "Acesse 'Agente de Inventário' (ou a aba 'Agentes' em 'Discovery') e verifique a data da última comunicação de cada equipamento. Máquinas sem comunicação recente ficam sinalizadas.",
    purpose: "Detectar computadores desligados há muito tempo, formatados ou com falha de comunicação.",
    whenToUse: "Em revisões semanais ou mensais do parque de máquinas.",
    prerequisites: "Agente de Inventário instalado nos equipamentos.",
    steps: [
      "Clique em 'Agente de Inventário' no menu lateral.",
      "Abra a aba 'Computadores' (ou 'Visão geral') e observe a coluna de última comunicação/check-in.",
      "Ordene ou procure pelos equipamentos com data mais antiga.",
    ],
    howToVerify: "Você verá a data e hora exatas do último contato de cada equipamento.",
    commonIssues: [
      {
        problem: "O funcionário está de férias com o notebook desligado.",
        solution: "É normal a data ficar parada enquanto o computador estiver desligado; ela atualiza assim que ele ligar e conectar.",
      },
    ],
    importantTip: "Se um equipamento não comunica há mais de 30 dias, confirme se ele ainda está em uso ou se foi formatado.",
    keywords: ["deixaram de responder", "ultima comunicacao", "offline", "sem sinal"],
    relatedSlugs: ["como-saber-quando-foi-a-ultima-comunicacao", "como-identificar-falhas-de-comunicacao-agente"],
    sortOrder: 19,
  }),
  makeHelpArticle({
    slug: "qual-a-diferenca-entre-descoberta-e-monitoramento-continuo",
    categorySlug: "discovery",
    title: "Qual a diferença entre descoberta e monitoramento contínuo?",
    quickAnswer:
      "A descoberta (Discovery) identifica e atualiza o cadastro do que existe na infraestrutura; o monitoramento contínuo acompanha disponibilidade em tempo real segundo a segundo. Na versão atual, o Pandora Enterprise não possui monitoramento contínuo em tempo real nativo na web.",
    purpose:
      "Deixar claro o que a plataforma faz hoje para não gerar expectativa de alertas em tempo real de queda de servidor.",
    whenToUse: "Ao planejar como acompanhar a infraestrutura da empresa.",
    prerequisites: "Nenhum.",
    steps: [
      "Use o Discovery e o Agente de Inventário para manter o inventário técnico atualizado periodicamente.",
      "O Agente pode ser executado de forma contínua em segundo plano no computador para enviar atualizações periódicas de inventário, mas não substitui uma ferramenta dedicada de monitoramento de disponibilidade em tempo real.",
    ],
    howToVerify: "No portal, você acompanha execuções de inventário e a data da última comunicação dos agentes.",
    commonIssues: [
      {
        problem: "Quero receber um alarme imediato se um servidor cair.",
        solution: "Nesta versão atual, o sistema é focado em inventário e ITSM, não em monitoramento contínuo em tempo real.",
      },
    ],
    importantTip: "Use o módulo 'Incidentes' para registrar e tratar qualquer indisponibilidade informada pela equipe.",
    keywords: ["monitoramento continuo", "descoberta vs monitoramento", "tempo real"],
    relatedSlugs: ["o-que-e-discovery", "como-verificar-se-o-agente-esta-funcionando"],
    sortOrder: 20,
  }),

  // =========================================================================
  // 5.8 AGENTE DE INVENTÁRIO — ENDPOINT AGENT (24 artigos)
  // =========================================================================
  makeHelpArticle({
    slug: "o-que-e-o-agente-de-inventario",
    categorySlug: "agente-inventario",
    title: "O que é o Agente de Inventário?",
    quickAnswer:
      "O Agente de Inventário é um pequeno programa instalado no computador ou servidor autorizado. Ele coleta informações técnicas do equipamento e envia esses dados para o Pandora Enterprise.",
    purpose:
      "Manter CMDB, Ativos e Softwares atualizados automaticamente sem precisar digitar tudo à mão.",
    whenToUse: "Para inventariar computadores, notebooks e servidores da organização.",
    prerequisites: "Autorização da organização para instalar o agente nos equipamentos.",
    steps: [
      "No menu lateral esquerdo, clique em 'Agente de Inventário'.",
      "Veja as abas: Visão geral, Downloads, Ativação, Computadores e Diagnóstico.",
      "A instalação e ativação devem ser feitas apenas nos equipamentos autorizados da empresa.",
    ],
    howToVerify: "A tela 'Agente de Inventário' abrirá mostrando os equipamentos conectados e os pacotes disponíveis.",
    commonIssues: [
      {
        problem: "Não sou técnico; devo instalar o agente sozinho no meu computador?",
        solution:
          "Se você não tem perfil técnico ou permissão administrativa no computador, solicite à equipe de TI da sua empresa para realizar a instalação.",
      },
    ],
    importantTip: "O agente trabalha em silêncio em segundo plano e não atrapalha o uso normal do computador.",
    keywords: ["agente de inventario", "endpoint agent", "o que e agente"],
    relatedSlugs: ["para-que-serve-o-agente-de-inventario", "em-quais-sistemas-operacionais-pode-ser-utilizado"],
    sortOrder: 1,
  }),
  makeHelpArticle({
    slug: "para-que-serve-o-agente-de-inventario",
    categorySlug: "agente-inventario",
    title: "Para que serve?",
    quickAnswer:
      "Serve para coletar automaticamente especificações de hardware, sistema operacional, rede e programas instalados em cada computador ou servidor e manter o Pandora Enterprise sempre em dia.",
    purpose: "Economizar horas de trabalho manual e evitar informações desatualizadas.",
    whenToUse: "Em empresas com vários computadores, notebooks ou servidores.",
    prerequisites: "Nenhum.",
    steps: [
      "O agente coleta os dados técnicos do equipamento.",
      "Ele envia as informações com segurança para a organização certa.",
      "Os dados alimentam a CMDB, ajudam a conferir Ativos e listam os programas no módulo Softwares (SAM).",
    ],
    howToVerify: "Na aba 'Computadores' de 'Agente de Inventário', você vê cada máquina listada com sua última atualização.",
    commonIssues: [
      {
        problem: "O agente preenche o valor da nota fiscal?",
        solution:
          "Não. Dados financeiros, patrimoniais e contratuais devem ser preenchidos ou confirmados por pessoas autorizadas no módulo 'Ativos'.",
      },
    ],
    importantTip: "Combinar o Agente de Inventário com o cadastro financeiro em Ativos dá controle completo de ponta a ponta.",
    keywords: ["para que serve agente", "beneficios agente", "coleta automatica"],
    relatedSlugs: ["o-que-e-o-agente-de-inventario", "como-o-agente-atualiza-os-dados-da-cmdb"],
    sortOrder: 2,
  }),
  makeHelpArticle({
    slug: "em-quais-sistemas-operacionais-pode-ser-utilizado",
    categorySlug: "agente-inventario",
    title: "Em quais sistemas operacionais pode ser utilizado?",
    quickAnswer:
      "O Agente de Inventário pode ser utilizado em computadores e servidores com Windows, Linux e macOS.",
    purpose: "Garantir que todo o parque de máquinas da empresa possa ser inventariado.",
    whenToUse: "Antes de baixar o pacote de instalação do agente.",
    prerequisites: "Acesso à aba 'Downloads' em 'Agente de Inventário'.",
    steps: [
      "Acesse 'Agente de Inventário' -> aba 'Downloads'.",
      "Escolha o pacote correspondente ao sistema do equipamento: Windows (.zip), Linux (.deb ou .tar.gz) ou macOS (.tar.gz).",
    ],
    howToVerify: "Os três sistemas aparecem listados com seus respectivos downloads na aba 'Downloads'.",
    commonIssues: [
      {
        problem: "Posso instalar o agente em celulares Android ou iPhone?",
        solution: "Não. O agente atual é para computadores e servidores (Windows, Linux e macOS).",
      },
    ],
    importantTip: "Sempre baixe o pacote diretamente da tela oficial 'Agente de Inventário' do seu Pandora Enterprise.",
    keywords: ["sistemas operacionais", "windows", "linux", "macos", "compatibilidade"],
    relatedSlugs: ["como-instalar-no-windows", "como-instalar-no-linux", "como-instalar-no-macos"],
    sortOrder: 3,
  }),
  makeHelpArticle({
    slug: "como-instalar-no-windows",
    categorySlug: "agente-inventario",
    title: "Como instalar no Windows?",
    quickAnswer:
      "Baixe o pacote Windows na aba 'Downloads' de 'Agente de Inventário', extraia os arquivos e peça ao responsável técnico para executar o instalador do pacote com o código de ativação.",
    purpose: "Orientar o processo de instalação em máquinas Windows de forma segura.",
    whenToUse: "Ao incluir um computador ou servidor Windows no inventário automático.",
    prerequisites: "Pacote Windows baixado na aba 'Downloads', código de ativação válido e pessoa autorizada no equipamento.",
    steps: [
      "No Pandora Enterprise, acesse 'Agente de Inventário' -> aba 'Downloads' e baixe o pacote para Windows.",
      "Na aba 'Ativação', gere um código de ativação temporário (se ainda não tiver um).",
      "No computador Windows autorizado, extraia o pacote e siga as instruções oficiais de instalação exibidas na tela 'Downloads' (usuários comuns não devem executar ações administrativas sem orientação da TI).",
      "Após instalar e ativar, confira se o computador apareceu na aba 'Computadores'.",
    ],
    howToVerify: "O computador Windows aparecerá listado na aba 'Computadores' com status ativo.",
    commonIssues: [
      {
        problem: "Não tenho permissão para instalar programas no meu computador de trabalho.",
        solution: "Isso é normal por segurança. Solicite à equipe de TI que faça a instalação e ativação.",
      },
    ],
    importantTip: "Usuários comuns não precisam mexer em configurações técnicas avançadas; a equipe de TI pode instalar e ativar usando um código temporário.",
    keywords: ["instalar windows", "agente windows", "zip windows"],
    relatedSlugs: ["como-ativar-o-agente", "como-verificar-se-o-agente-esta-funcionando"],
    sortOrder: 4,
  }),
  makeHelpArticle({
    slug: "como-instalar-no-linux",
    categorySlug: "agente-inventario",
    title: "Como instalar no Linux?",
    quickAnswer:
      "Na aba 'Downloads' de 'Agente de Inventário', baixe o pacote Linux (.deb ou .tar.gz) e siga as instruções da própria página para que o técnico instale e ative o serviço no equipamento.",
    purpose: "Permitir o inventário automático de servidores e estações Linux.",
    whenToUse: "Ao integrar servidores ou computadores Linux ao Pandora Enterprise.",
    prerequisites: "Pacote Linux baixado, código de ativação e acesso técnico autorizado ao equipamento.",
    steps: [
      "Acesse 'Agente de Inventário' -> aba 'Downloads'.",
      "Baixe o pacote Linux adequado (.deb ou .tar.gz).",
      "Gere um código de ativação na aba 'Ativação'.",
      "O responsável técnico instala o pacote no equipamento Linux seguindo as orientações exibidas na aba 'Downloads' e realiza a ativação.",
    ],
    howToVerify: "O servidor ou computador Linux aparecerá na aba 'Computadores' logo após a primeira comunicação.",
    commonIssues: [
      {
        problem: "A máquina não apareceu após instalar.",
        solution: "Verifique se a ativação foi concluída com o código válido e se o equipamento tem acesso à internet para alcançar a plataforma.",
      },
    ],
    importantTip: "Em servidores críticos, a instalação deve ser feita apenas pela equipe responsável pela infraestrutura.",
    keywords: ["instalar linux", "deb", "tar.gz", "agente linux"],
    relatedSlugs: ["como-ativar-o-agente", "como-identificar-falhas-de-comunicacao-agente"],
    sortOrder: 5,
  }),
  makeHelpArticle({
    slug: "como-instalar-no-macos",
    categorySlug: "agente-inventario",
    title: "Como instalar no macOS?",
    quickAnswer:
      "Baixe o pacote macOS (.tar.gz) na aba 'Downloads' de 'Agente de Inventário' e siga as orientações da tela com apoio da equipe técnica para instalar e ativar.",
    purpose: "Inventariar computadores Mac (MacBook, iMac) da organização.",
    whenToUse: "Quando a empresa utiliza computadores Apple e precisa acompanhá-los no Pandora Enterprise.",
    prerequisites: "Pacote macOS baixado, código de ativação e autorização no equipamento.",
    steps: [
      "Acesse 'Agente de Inventário' -> aba 'Downloads'.",
      "Baixe o pacote para macOS (.tar.gz).",
      "Gere um código de ativação na aba 'Ativação'.",
      "O responsável técnico realiza a instalação conforme as instruções da tela e ativa o agente.",
    ],
    howToVerify: "O Mac aparecerá listado na aba 'Computadores' com seus dados técnicos.",
    commonIssues: [
      {
        problem: "O macOS pediu autorização de segurança.",
        solution: "Peça ao administrador de TI para autorizar a instalação conforme a política da empresa.",
      },
    ],
    importantTip: "Não tente instalar ou alterar configurações do sistema por conta própria sem orientação do suporte.",
    keywords: ["instalar macos", "macbook", "apple", "agente mac"],
    relatedSlugs: ["como-ativar-o-agente", "como-saber-se-o-agente-foi-ativado"],
    sortOrder: 6,
  }),
  makeHelpArticle({
    slug: "como-ativar-o-agente",
    categorySlug: "agente-inventario",
    title: "Como ativar o agente?",
    quickAnswer:
      "Na tela 'Agente de Inventário', abra a aba 'Ativação', gere um código de ativação temporário e informe esse código durante a ativação do agente no equipamento autorizado.",
    purpose: "Vincular com segurança o computador à sua organização no Pandora Enterprise.",
    whenToUse: "Logo após instalar o agente em um novo computador ou servidor.",
    prerequisites: "Permissão para gerar códigos de ativação na organização.",
    steps: [
      "Acesse 'Agente de Inventário' no menu lateral.",
      "Clique na aba 'Ativação'.",
      "Gere um novo código de ativação definindo a validade e o limite de usos.",
      "Informe esse código na etapa de ativação do agente no equipamento (conforme instruções da tela).",
    ],
    howToVerify: "O agente troca o código temporário por uma credencial própria e o computador passa a aparecer na aba 'Computadores'.",
    commonIssues: [
      {
        problem: "O código de ativação não funcionou.",
        solution: "Verifique se o prazo de validade ou o número máximo de usos do código já foi atingido; se sim, gere um novo.",
      },
    ],
    importantTip: "Use códigos com validade curta e limite de usos baixo para maior segurança.",
    keywords: ["ativar agente", "aba ativacao", "vincular computador"],
    relatedSlugs: ["o-que-e-um-codigo-de-ativacao", "como-saber-se-o-agente-foi-ativado"],
    sortOrder: 7,
  }),
  makeHelpArticle({
    slug: "o-que-e-um-codigo-de-ativacao",
    categorySlug: "agente-inventario",
    title: "O que é um código de ativação?",
    quickAnswer:
      "É uma senha temporária gerada no portal para autorizar que um computador ou servidor se conecte à sua organização pela primeira vez.",
    purpose: "Impedir que computadores desconhecidos enviem dados falsos para a sua empresa.",
    whenToUse: "Sempre que for ativar o Agente de Inventário em uma nova máquina.",
    prerequisites: "Nenhum.",
    steps: [
      "Você gera o código na aba 'Ativação' escolhendo quantas horas ele vale e quantas vezes pode ser usado.",
      "Depois que o agente usa o código, ele recebe uma credencial própria exclusiva e o código temporário não é mais necessário.",
    ],
    howToVerify: "Os códigos gerados e seus usos restantes aparecem listados na aba 'Ativação'.",
    commonIssues: [
      {
        problem: "Posso usar o mesmo código em 10 computadores?",
        solution: "Sim, desde que ao criar o código você defina o limite de usos (ex: 10) e ele ainda esteja dentro da validade.",
      },
    ],
    importantTip: "Trate o código de ativação como uma senha: nunca publique em lugares abertos.",
    keywords: ["codigo de ativacao", "token ativacao", "o que e codigo"],
    relatedSlugs: ["como-ativar-o-agente", "como-proteger-o-codigo-de-ativacao"],
    sortOrder: 8,
  }),
  makeHelpArticle({
    slug: "como-saber-se-o-agente-foi-ativado",
    categorySlug: "agente-inventario",
    title: "Como saber se o agente foi ativado?",
    quickAnswer:
      "Acesse 'Agente de Inventário' -> aba 'Computadores'. Se o equipamento estiver listado lá, o agente foi ativado com sucesso.",
    purpose: "Confirmar que o vínculo entre a máquina e a plataforma deu certo.",
    whenToUse: "Logo após concluir a instalação e ativação em um computador.",
    prerequisites: "Acesso à tela 'Agente de Inventário'.",
    steps: [
      "Abra 'Agente de Inventário' no menu lateral.",
      "Clique na aba 'Computadores'.",
      "Procure o nome do equipamento na lista.",
    ],
    howToVerify: "O nome do computador aparecerá com status ativo e data da última comunicação.",
    commonIssues: [
      {
        problem: "Acabei de ativar e ainda não apareceu.",
        solution: "Aguarde alguns segundos e atualize a página; se persistir, confira a aba 'Diagnóstico'.",
      },
    ],
    importantTip: "Você também pode conferir na aba 'Ativação' se o contador de usos do código aumentou.",
    keywords: ["agente ativado", "confirmar ativacao", "aba computadores"],
    relatedSlugs: ["como-verificar-se-o-agente-esta-funcionando", "como-saber-quando-foi-a-ultima-comunicacao"],
    sortOrder: 9,
  }),
  makeHelpArticle({
    slug: "como-verificar-se-o-agente-esta-funcionando",
    categorySlug: "agente-inventario",
    title: "Como verificar se o agente está funcionando?",
    quickAnswer:
      "Na tela 'Agente de Inventário', confira a aba 'Computadores' para ver se o status está ativo e se a data da última comunicação é recente.",
    purpose: "Ter certeza de que o equipamento continua enviando atualizações normalmente.",
    whenToUse: "Quando quiser confirmar se um computador está sendo inventariado.",
    prerequisites: "Acesso ao módulo 'Agente de Inventário'.",
    steps: [
      "Clique em 'Agente de Inventário' no menu lateral.",
      "Verifique os indicadores na aba 'Visão geral' e a lista na aba 'Computadores'.",
      "Confira se a data e hora da última comunicação estão recentes e se não há alertas na aba 'Diagnóstico'.",
    ],
    howToVerify: "Status ativo + comunicação recente significam que o agente está funcionando bem.",
    commonIssues: [
      {
        problem: "A última comunicação foi há vários dias.",
        solution: "Verifique se o computador ficou desligado, sem internet ou se o serviço foi interrompido.",
      },
    ],
    importantTip: "A aba 'Diagnóstico' ajuda a identificar rapidamente erros de envio ou credenciais revogadas.",
    keywords: ["agente funcionando", "status agente", "verificar agente"],
    relatedSlugs: ["como-saber-quando-foi-a-ultima-comunicacao", "como-identificar-falhas-de-comunicacao-agente"],
    sortOrder: 10,
  }),
  makeHelpArticle({
    slug: "como-saber-quando-foi-a-ultima-comunicacao",
    categorySlug: "agente-inventario",
    title: "Como saber quando foi a última comunicação?",
    quickAnswer:
      "Abra 'Agente de Inventário' -> aba 'Computadores' e olhe a coluna que mostra a data e o horário do último envio de dados de cada equipamento.",
    purpose: "Saber quão atualizadas estão as informações daquele computador.",
    whenToUse: "Para conferir se uma máquina está offline ou se já enviou o inventário de hoje.",
    prerequisites: "Acesso à tela 'Agente de Inventário'.",
    steps: [
      "Acesse 'Agente de Inventário' no menu lateral.",
      "Clique na aba 'Computadores'.",
      "Localize o equipamento e confira a data/hora da última comunicação.",
    ],
    howToVerify: "A data e hora exatas aparecem na linha do equipamento.",
    commonIssues: [
      {
        problem: "A data nunca atualiza.",
        solution: "Verifique se o equipamento tem acesso à internet e confira a aba 'Diagnóstico'.",
      },
    ],
    importantTip: "Lembre-se de que computadores desligados só atualizam a comunicação quando voltam a ser ligados.",
    keywords: ["ultima comunicacao", "ultimo contato", "check-in agente"],
    relatedSlugs: ["como-verificar-se-o-agente-esta-funcionando", "como-identificar-equipamentos-que-deixaram-de-responder"],
    sortOrder: 11,
  }),
  makeHelpArticle({
    slug: "quais-informacoes-o-agente-coleta",
    categorySlug: "agente-inventario",
    title: "Quais informações o agente coleta?",
    quickAnswer:
      "O agente coleta dados técnicos do equipamento: nome na rede, sistema operacional, processador, memória, discos, fabricante/modelo, rede/IP e programas instalados.",
    purpose: "Dar transparência total sobre o que o agente envia para a plataforma.",
    whenToUse: "Quando usuários ou gestores perguntarem o que o programa instalado no computador lê.",
    prerequisites: "Nenhum.",
    steps: [
      "Hardware: modelo, número de série, processador, memória RAM e armazenamento.",
      "Rede: nome da máquina (hostname) e endereços de rede.",
      "Software: sistema operacional e lista de programas instalados.",
    ],
    howToVerify: "Você pode configurar quais blocos o agente coleta (hardware, rede, software) nas políticas do agente.",
    commonIssues: [
      {
        problem: "Ele coleta informações financeiras ou de nota fiscal?",
        solution: "Não. Dados financeiros, patrimoniais e contratuais devem ser preenchidos ou confirmados por pessoas autorizadas.",
      },
    ],
    importantTip: "O agente foca estritamente no inventário técnico do equipamento.",
    keywords: ["o que o agente coleta", "dados agente", "hardware software"],
    relatedSlugs: ["o-agente-coleta-senhas-ou-informacoes-pessoais", "como-o-agente-atualiza-os-dados-da-cmdb"],
    sortOrder: 12,
  }),
  makeHelpArticle({
    slug: "como-o-agente-atualiza-os-dados-da-cmdb",
    categorySlug: "agente-inventario",
    title: "Como o agente atualiza os dados da CMDB?",
    quickAnswer:
      "Quando o agente envia o inventário do computador ou servidor, os dados são processados com segurança e atualizam o item correspondente na CMDB sem duplicar.",
    purpose: "Manter especificações técnicas (como memória, sistema operacional e IP) sempre fiéis à realidade.",
    whenToUse: "Para entender como as atualizações automáticas chegam na CMDB.",
    prerequisites: "Agente ativado na organização.",
    steps: [
      "O agente coleta os dados no intervalo definido pela política da organização.",
      "Ele envia os dados de forma autenticada para o Pandora Enterprise.",
      "O sistema identifica o equipamento e atualiza suas informações técnicas na CMDB.",
    ],
    howToVerify: "Abra o item na CMDB e confira os dados técnicos e a data de atualização.",
    commonIssues: [
      {
        problem: "Troquei a memória do PC e ainda mostra a antiga.",
        solution: "Aguarde o próximo ciclo de coleta do agente para que a nova informação seja enviada.",
      },
    ],
    importantTip: "Você não precisa editar manualmente a memória ou versão do sistema operacional quando o agente está ativo.",
    keywords: ["agente cmdb", "atualiza cmdb", "sincronizacao agente"],
    relatedSlugs: ["como-os-dados-chegam-ao-itam", "como-os-softwares-chegam-ao-sam"],
    sortOrder: 13,
  }),
  makeHelpArticle({
    slug: "como-os-dados-chegam-ao-itam",
    categorySlug: "agente-inventario",
    title: "Como os dados chegam ao ITAM?",
    quickAnswer:
      "O agente fornece a identificação técnica do equipamento (que alimenta a CMDB e o cruzamento na aba 'ITAM' do Discovery), mas os dados financeiros, patrimoniais e contratuais no módulo 'Ativos' devem ser preenchidos ou confirmados por pessoas autorizadas.",
    purpose:
      "Esclarecer que o agente ajuda a identificar os bens, mas não substitui o controle financeiro/fiscal feito pela equipe.",
    whenToUse: "Ao organizar o patrimônio de TI com ajuda do Agente de Inventário.",
    prerequisites: "Nenhum.",
    steps: [
      "O agente envia os dados técnicos do computador (fabricante, modelo, número de série).",
      "Na aba 'ITAM' do módulo 'Discovery', você compara o que o agente encontrou com o que existe em 'Ativos'.",
      "Pessoas autorizadas preenchem ou confirmam em 'Ativos' os dados de nota fiscal, valor, garantia, contrato e centro de custo.",
    ],
    howToVerify: "Os equipamentos aparecem tanto no inventário técnico quanto no controle patrimonial de Ativos.",
    commonIssues: [
      {
        problem: "Um computador apareceu no Agente, mas está sem nota fiscal em Ativos.",
        solution: "Isso é esperado, pois o computador não sabe qual foi a nota fiscal de compra; a equipe responsável deve preencher esse dado.",
      },
    ],
    importantTip: "Sempre confira a aba 'ITAM' em Discovery para garantir que nenhum computador novo fique sem registro patrimonial.",
    keywords: ["agente itam", "dados chegam ativos", "nota fiscal agente"],
    relatedSlugs: ["como-relacionar-resultados-aos-ativos", "como-cadastrar-informacoes-de-compra"],
    sortOrder: 14,
  }),
  makeHelpArticle({
    slug: "como-os-softwares-chegam-ao-sam",
    categorySlug: "agente-inventario",
    title: "Como os softwares chegam ao SAM?",
    quickAnswer:
      "Quando a coleta de software está habilitada na política do agente, ele lê a lista de programas instalados no computador e envia automaticamente para a aba 'Instalações' de 'Softwares (SAM)'.",
    purpose: "Facilitar o controle de programas instalados e licenças sem levantamento manual.",
    whenToUse: "Para manter a aba 'Instalações' e a 'Reconciliação' do SAM atualizadas.",
    prerequisites: "Agente ativado com coleta de software habilitada.",
    steps: [
      "O agente verifica os programas instalados no Windows, Linux ou macOS.",
      "Ao enviar o inventário, os programas são registrados em 'Softwares (SAM)' -> aba 'Instalações' ligados ao equipamento.",
      "A equipe responsável então vincula licenças compradas na aba 'Licenças' para acompanhar a conformidade.",
    ],
    howToVerify: "Acesse 'Softwares (SAM)' -> aba 'Instalações' e pesquise pelo nome do computador.",
    commonIssues: [
      {
        problem: "Os softwares não estão aparecendo.",
        solution: "Confira na política do agente se a coleta de software está ativada.",
      },
    ],
    importantTip: "Softwares usados apenas no navegador (SaaS) não ficam instalados no computador e devem ser cadastrados na aba 'SaaS' do SAM.",
    keywords: ["softwares chegam sam", "agente sam", "instalacoes automaticas"],
    relatedSlugs: ["como-identificar-softwares-instalados-nos-equipamentos", "como-acompanhar-softwares-saas"],
    sortOrder: 15,
  }),
  makeHelpArticle({
    slug: "o-agente-funciona-quando-computador-esta-sem-internet",
    categorySlug: "agente-inventario",
    title: "O agente funciona quando o computador está sem internet?",
    quickAnswer:
      "Sim. Se o computador estiver sem internet na hora da coleta, o agente guarda os dados em uma fila local segura no próprio equipamento sem perder as informações.",
    purpose: "Garantir que notebooks em viagem ou ambientes com internet instável não percam dados de inventário.",
    whenToUse: "Quando um computador estiver offline temporariamente.",
    prerequisites: "Agente já ativado anteriormente no equipamento.",
    steps: [
      "Mesmo sem internet, o agente realiza a leitura técnica normalmente.",
      "Como não consegue enviar naquele momento, ele armazena o pacote em uma fila local.",
    ],
    howToVerify: "Assim que a internet voltar, a fila é esvaziada e o portal recebe os dados.",
    commonIssues: [
      {
        problem: "A primeira ativação pode ser feita sem internet?",
        solution: "Não. Para ativar o agente pela primeira vez com o código de ativação, o computador precisa estar conectado à internet.",
      },
    ],
    importantTip: "A fila local evita duplicidade de registros quando a conexão volta.",
    keywords: ["sem internet", "offline", "fila local", "agente offline"],
    relatedSlugs: ["o-que-acontece-quando-a-conexao-retorna", "como-ativar-o-agente"],
    sortOrder: 16,
  }),
  makeHelpArticle({
    slug: "o-que-acontece-quando-a-conexao-retorna",
    categorySlug: "agente-inventario",
    title: "O que acontece quando a conexão retorna?",
    quickAnswer:
      "Assim que o computador volta a ter conexão com a internet, o agente envia automaticamente os dados que ficaram aguardando na fila local para o Pandora Enterprise.",
    purpose: "Explicar como o sistema se recupera após quedas de internet.",
    whenToUse: "Quando um notebook ou servidor volta a ficar online.",
    prerequisites: "Agente ativo e em execução no equipamento.",
    steps: [
      "O computador reconecta à internet.",
      "O agente detecta a conexão e envia os registros pendentes na fila local.",
      "O Pandora Enterprise valida a identidade do envio (sem duplicar) e atualiza a data da última comunicação.",
    ],
    howToVerify: "A data de última comunicação na aba 'Computadores' será atualizada para o horário atual.",
    commonIssues: [
      {
        problem: "A internet voltou, mas não atualizou na hora.",
        solution: "Aguarde alguns minutos até o próximo ciclo de envio do agente.",
      },
    ],
    importantTip: "O sistema usa proteção contra envios repetidos, então mesmo após falhas de rede os dados chegam limpos.",
    keywords: ["conexao retorna", "volta internet", "sincronizar fila"],
    relatedSlugs: ["o-agente-funciona-quando-computador-esta-sem-internet", "como-saber-quando-foi-a-ultima-comunicacao"],
    sortOrder: 17,
  }),
  makeHelpArticle({
    slug: "por-que-um-equipamento-nao-aparece-no-inventario",
    categorySlug: "agente-inventario",
    title: "Por que um equipamento não aparece no inventário?",
    quickAnswer:
      "Os motivos mais comuns são: o agente ainda não foi instalado/ativado nesse equipamento, o código de ativação expirou antes de usar, o computador está sem internet desde a instalação ou você está olhando outra organização no topo da tela.",
    purpose: "Ajudar a descobrir rápido o motivo de uma máquina faltar na lista.",
    whenToUse: "Quando esperar ver um computador em 'Agente de Inventário' e ele não aparecer.",
    prerequisites: "Acesso à tela 'Agente de Inventário'.",
    steps: [
      "Confira na barra superior se você está na organização correta.",
      "Acesse 'Agente de Inventário' -> aba 'Diagnóstico' para ver se houve tentativa de envio com erro.",
      "Verifique com a equipe técnica se o agente foi instalado e ativado com sucesso nesse equipamento.",
    ],
    howToVerify: "Após corrigir o motivo, o computador aparecerá na aba 'Computadores'.",
    commonIssues: [
      {
        problem: "Ativaram o agente usando o código de outra organização.",
        solution: "Revogue o agente errado e ative novamente usando um código gerado na organização correta.",
      },
    ],
    importantTip: "Sempre gere o código de ativação estando selecionado na organização certa.",
    keywords: ["equipamento nao aparece", "sumiu inventario", "faltando agente"],
    relatedSlugs: ["como-identificar-falhas-de-comunicacao-agente", "como-saber-qual-organizacao-estou-acessando"],
    sortOrder: 18,
  }),
  makeHelpArticle({
    slug: "como-identificar-falhas-de-comunicacao-agente",
    categorySlug: "agente-inventario",
    title: "Como identificar falhas de comunicação?",
    quickAnswer:
      "Acesse 'Agente de Inventário' e clique na aba 'Diagnóstico'. Ali ficam registrados os eventos de comunicação, erros de validação e máquinas com atraso de envio.",
    purpose: "Detectar e resolver problemas de conexão entre os computadores e a plataforma.",
    whenToUse: "Quando um computador parar de atualizar ou falhar ao ativar.",
    prerequisites: "Permissão de leitura em Agentes/Discovery.",
    steps: [
      "Clique em 'Agente de Inventário' no menu lateral.",
      "Abra a aba 'Diagnóstico'.",
      "Veja as mensagens de erro ou alertas exibidos e a aba 'Computadores' para conferir quem está atrasado.",
    ],
    howToVerify: "A aba 'Diagnóstico' lista os eventos recentes de falha e sucesso.",
    commonIssues: [
      {
        problem: "Aparece erro de credencial revogada.",
        solution: "Se o agente foi revogado no portal por segurança, será necessário ativá-lo novamente com um novo código.",
      },
    ],
    importantTip: "Usuários comuns não devem tentar corrigir configurações de rede ou serviços do sistema por conta própria; encaminhe o erro da aba Diagnóstico para a TI.",
    keywords: ["falha comunicacao", "diagnostico agente", "erro envio"],
    relatedSlugs: ["como-verificar-se-o-agente-esta-funcionando", "por-que-um-equipamento-nao-aparece-no-inventario"],
    sortOrder: 19,
  }),
  makeHelpArticle({
    slug: "como-atualizar-o-agente",
    categorySlug: "agente-inventario",
    title: "Como atualizar o agente?",
    quickAnswer:
      "Na versão atual, o agente não possui atualização remota automática pelo portal: quando houver uma nova versão, a equipe técnica deve baixar o novo pacote na aba 'Downloads' e atualizar no equipamento.",
    purpose: "Explicar como funciona a atualização do agente na versão atual.",
    whenToUse: "Quando uma nova versão do Agente de Inventário for disponibilizada.",
    prerequisites: "Acesso ao novo pacote na aba 'Downloads' e permissão técnica no equipamento.",
    steps: [
      "Acesse 'Agente de Inventário' -> aba 'Downloads'.",
      "Baixe o pacote atualizado para Windows, Linux ou macOS.",
      "A equipe técnica realiza a substituição/atualização no equipamento conforme as instruções do pacote.",
    ],
    howToVerify: "Na aba 'Computadores', a versão exibida do agente será atualizada na próxima comunicação.",
    commonIssues: [
      {
        problem: "Procurei um botão 'Atualizar todos os agentes remotamente' e não achei.",
        solution: "Esse recurso de atualização remota em massa não está disponível na versão atual.",
      },
    ],
    importantTip: "Apenas a equipe técnica autorizada deve realizar atualizações de pacotes nos equipamentos.",
    keywords: ["atualizar agente", "nova versao agente", "upgrade agente"],
    relatedSlugs: ["em-quais-sistemas-operacionais-pode-ser-utilizado", "como-remover-o-agente"],
    sortOrder: 20,
  }),
  makeHelpArticle({
    slug: "como-remover-o-agente",
    categorySlug: "agente-inventario",
    title: "Como remover o agente?",
    quickAnswer:
      "No portal, você pode revogar o acesso do agente na aba 'Computadores' de 'Agente de Inventário'; no computador físico, a equipe técnica executa o desinstalador oficial do pacote.",
    purpose: "Desconectar e remover o agente quando um equipamento for desativado ou formatado.",
    whenToUse: "Antes de descartar, doar ou devolver um computador alugado.",
    prerequisites: "Permissão para gerenciar agentes no portal e acesso técnico ao equipamento.",
    steps: [
      "No Pandora Enterprise, vá em 'Agente de Inventário' -> aba 'Computadores'.",
      "Revogue o agente correspondente para bloquear imediatamente novas comunicações.",
      "No equipamento, a equipe técnica remove o programa utilizando o script/comando de desinstalação do pacote.",
    ],
    howToVerify: "O agente aparece como revogado no portal e não envia mais dados.",
    commonIssues: [
      {
        problem: "O computador quebrou e não liga mais, não consigo desinstalar nele.",
        solution: "Basta revogar o agente diretamente pelo portal para encerrar a credencial com segurança.",
      },
    ],
    importantTip: "Revogar pelo portal garante que ninguém possa reutilizar a credencial daquele equipamento.",
    keywords: ["remover agente", "desinstalar agente", "revogar agente"],
    relatedSlugs: ["o-que-fazer-quando-um-equipamento-deixa-de-ser-utilizado", "como-atualizar-o-agente"],
    sortOrder: 21,
  }),
  makeHelpArticle({
    slug: "como-proteger-o-codigo-de-ativacao",
    categorySlug: "agente-inventario",
    title: "Como proteger o código de ativação?",
    quickAnswer:
      "Gere códigos apenas na hora de usar, com prazo de validade curto e limite de usos exato, e nunca envie o código em grupos abertos ou anote em locais públicos.",
    purpose: "Evitar que pessoas não autorizadas conectem máquinas desconhecidas à sua organização.",
    whenToUse: "Sempre que gerar um código na aba 'Ativação'.",
    prerequisites: "Permissão para gerar códigos de ativação.",
    steps: [
      "Defina quantos equipamentos serão ativados agora e coloque esse número no limite de usos.",
      "Escolha um prazo curto de expiração em horas.",
      "Compartilhe o código apenas com o técnico responsável pela instalação.",
      "Se suspeitar que o código vazou, revogue-o imediatamente na aba 'Ativação'.",
    ],
    howToVerify: "Apenas os equipamentos previstos aparecem ativados.",
    commonIssues: [
      {
        problem: "Deixei um código com 100 usos aberto por vários dias.",
        solution: "Revogue o código antigo e passe a criar códigos específicos para cada lote de instalação.",
      },
    ],
    importantTip: "Por segurança, o código completo só deve ser compartilhado por canais internos restritos.",
    keywords: ["proteger codigo", "seguranca ativacao", "codigo exposto"],
    relatedSlugs: ["o-que-e-um-codigo-de-ativacao", "por-que-nao-devo-compartilhar-codigos-de-ativacao"],
    sortOrder: 22,
  }),
  makeHelpArticle({
    slug: "o-agente-coleta-senhas-ou-informacoes-pessoais",
    categorySlug: "agente-inventario",
    title: "O agente coleta senhas ou informações pessoais?",
    quickAnswer:
      "Não. O Agente de Inventário coleta apenas dados técnicos do equipamento (hardware, rede e lista de programas instalados). Ele não lê senhas, arquivos pessoais, e-mails ou histórico de navegação.",
    purpose: "Tranquilizar os colaboradores sobre privacidade no uso do agente.",
    whenToUse: "Quando alguém tiver receio de privacidade ao ter o agente instalado no notebook de trabalho.",
    prerequisites: "Nenhum.",
    steps: [
      "O agente lê apenas especificações técnicas da máquina (CPU, memória, disco, IP) e os nomes dos programas instalados.",
      "Documentos pessoais, fotos, mensagens, senhas e sites visitados não são acessados nem enviados.",
    ],
    howToVerify: "Você pode consultar exatamente o que foi enviado olhando a ficha do equipamento na CMDB e em Softwares.",
    commonIssues: [
      {
        problem: "O agente envia minha senha do Pandora?",
        solution: "Não. Ele usa uma credencial técnica exclusiva de inventário e não tem acesso às suas senhas.",
      },
    ],
    importantTip: "Transparência sobre o que é coletado ajuda toda a equipe a colaborar com o inventário.",
    keywords: ["privacidade agente", "senhas", "informacoes pessoais", "espionagem"],
    relatedSlugs: ["quais-informacoes-o-agente-coleta", "como-proteger-minha-conta"],
    sortOrder: 23,
  }),
  makeHelpArticle({
    slug: "qual-a-diferenca-entre-inventario-automatico-e-cadastro-manual",
    categorySlug: "agente-inventario",
    title: "Qual a diferença entre inventário automático e cadastro manual?",
    quickAnswer:
      "No inventário automático (via Agente ou Discovery), o sistema coleta os dados técnicos sozinho e mantém tudo atualizado. No cadastro manual, alguém digita os dados na CMDB ou em Ativos (necessário para impressoras, roteadores e dados de nota fiscal).",
    purpose: "Explicar quando usar cada abordagem na organização.",
    whenToUse: "Ao planejar como manter os dados da empresa atualizados.",
    prerequisites: "Nenhum.",
    steps: [
      "Use o inventário automático (Agente) para computadores, notebooks e servidores.",
      "Use o cadastro manual para equipamentos sem agente (impressoras, switches, roteadores, mobiliário/celulares) e para dados comerciais (nota fiscal, garantia, contrato, valor).",
    ],
    howToVerify: "Ambos os métodos convivem juntos na CMDB e em Ativos sem conflito.",
    commonIssues: [
      {
        problem: "Se eu editar manualmente algo coletado pelo agente, o agente apaga?",
        solution: "Dados complementares como localização, responsável e dados financeiros em Ativos permanecem preservados.",
      },
    ],
    importantTip: "O melhor resultado vem da união dos dois: Agente para dados técnicos + equipe autorizada para dados financeiros e localização.",
    keywords: ["inventario automatico vs manual", "diferenca", "cadastro manual"],
    relatedSlugs: ["como-os-dados-chegam-ao-itam", "como-o-agente-atualiza-os-dados-da-cmdb"],
    sortOrder: 24,
  }),
];
