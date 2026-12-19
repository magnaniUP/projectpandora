import { makeHelpArticle } from "./catalog-helper";
import { HelpArticleItem } from "./types";

export const CATALOG_PART_1A: HelpArticleItem[] = [
  // =========================================================================
  // 5.1 PRIMEIROS PASSOS E ACESSO AO SISTEMA (17 artigos)
  // =========================================================================
  makeHelpArticle({
    slug: "o-que-e-pandora-enterprise",
    categorySlug: "primeiros-passos",
    title: "O que é o Pandora Enterprise?",
    quickAnswer:
      "O Pandora Enterprise é uma plataforma completa para organizar equipamentos, programas, atendimentos de suporte, mudanças e documentação de tecnologia da sua empresa em um só lugar.",
    purpose:
      "Centralizar todas as informações de tecnologia e atendimento da organização de forma simples, segura e separada por empresa.",
    whenToUse:
      "Sempre que você precisar consultar equipamentos, registrar um problema de TI, acompanhar um atendimento, verificar licenças ou consultar documentos da sua equipe.",
    prerequisites:
      "Ter uma conta ativa vinculada a pelo menos uma organização na plataforma.",
    steps: [
      "Acesse o endereço do Pandora Enterprise no seu navegador (computador, tablet ou celular).",
      "Faça login com seu e-mail e senha cadastrados.",
      "Observe o menu azul à esquerda: ali ficam todos os módulos que você pode utilizar.",
      "No topo da tela, confirme em qual organização você está trabalhando no momento.",
    ],
    howToVerify:
      "Após entrar, você verá a tela Visão geral (Dashboard) com o nome da sua organização no topo e os menus laterais disponíveis para o seu perfil.",
    commonIssues: [
      {
        problem: "Entrei na tela inicial, mas apareceu um aviso de acesso pendente.",
        solution:
          "Isso acontece quando sua conta ainda não foi vinculada a nenhuma organização ativa. Peça ao administrador da sua empresa para enviar um convite.",
      },
    ],
    importantTip:
      "Você não precisa ter conhecimentos técnicos para usar o Pandora Enterprise. Sempre que tiver dúvida, clique no ícone de interrogação (?) no topo da tela para abrir esta Central de Ajuda.",
    keywords: ["pandora enterprise", "o que e", "plataforma", "sistema", "introducao"],
    relatedSlugs: ["para-que-serve-a-plataforma", "como-acessar-o-sistema", "como-navegar-pelo-menu-lateral"],
    sortOrder: 1,
  }),
  makeHelpArticle({
    slug: "para-que-serve-a-plataforma",
    categorySlug: "primeiros-passos",
    title: "Para que serve a plataforma?",
    quickAnswer:
      "Ela serve para controlar computadores, servidores, programas, chamados de suporte (incidentes), melhorias planejadas (mudanças), relatórios e ajuda com inteligência artificial.",
    purpose:
      "Evitar planilhas espalhadas e dar visibilidade clara sobre o que existe na empresa, quem usa cada equipamento e como os atendimentos estão andando.",
    whenToUse:
      "No dia a dia de trabalho, tanto por quem precisa abrir um chamado ou consultar informações quanto por quem gerencia equipamentos e equipes.",
    prerequisites: "Estar conectado com seu usuário e senha.",
    steps: [
      "Use 'Incidentes' para avisar quando algo parou de funcionar.",
      "Use 'CMDB' e 'Ativos' para consultar computadores, servidores, garantias e responsáveis.",
      "Use 'Softwares (SAM)' para acompanhar programas instalados e licenças.",
      "Use 'Assistente de IA' para fazer perguntas em linguagem natural sobre os dados da sua empresa.",
    ],
    howToVerify:
      "Ao clicar em cada item do menu lateral, a tela correspondente abre com os registros e indicadores da sua organização.",
    commonIssues: [
      {
        problem: "Não encontro um módulo que um colega comentou.",
        solution:
          "Alguns recursos dependem do seu perfil de acesso ou de habilitação na organização (como o Assistente de IA). Consulte o administrador.",
      },
    ],
    importantTip:
      "Cada empresa (organização) enxerga apenas os seus próprios dados, garantindo privacidade e organização.",
    keywords: ["para que serve", "modulos", "funcionalidades", "objetivo"],
    relatedSlugs: ["o-que-e-pandora-enterprise", "como-encontro-uma-funcionalidade"],
    sortOrder: 2,
  }),
  makeHelpArticle({
    slug: "como-acessar-o-sistema",
    categorySlug: "primeiros-passos",
    title: "Como faço para acessar o sistema?",
    quickAnswer:
      "Abra o endereço do Pandora Enterprise no navegador, digite seu e-mail e sua senha na tela de login e clique em 'Entrar'.",
    purpose:
      "Garantir que apenas pessoas autorizadas entrem nos dados da organização.",
    whenToUse:
      "Sempre que você iniciar o trabalho ou quando sua sessão tiver sido encerrada.",
    prerequisites:
      "Ter o endereço da plataforma, um navegador atualizado (Chrome, Edge, Firefox ou Safari) e sua conta criada a partir de um convite.",
    steps: [
      "Abra o navegador de internet e acesse o endereço do Pandora Enterprise.",
      "Na tela 'Acessar plataforma', preencha o campo 'E-mail'.",
      "Digite sua senha no campo 'Senha'.",
      "Se desejar permanecer conectado nesse navegador, deixe marcada a opção 'Manter sessão conectada neste navegador'.",
      "Clique no botão azul 'Entrar'.",
    ],
    howToVerify:
      "Você será redirecionado automaticamente para a tela 'Visão geral' com o menu lateral azul à esquerda.",
    commonIssues: [
      {
        problem: "O sistema informa que o e-mail ou a senha estão incorretos.",
        solution:
          "Confira se a tecla Caps Lock (maiúsculas) está ativada e se não há espaços extras no e-mail. Se precisar, clique em 'Esqueci minha senha'.",
      },
    ],
    importantTip:
      "Em computadores compartilhados, desmarque a opção de manter sessão conectada e sempre clique em 'Sair da plataforma' ao terminar.",
    keywords: ["acessar", "login", "entrar", "navegador", "endereco"],
    relatedSlugs: ["como-entrar-com-email-e-senha", "como-faco-meu-primeiro-acesso", "o-que-fazer-quando-nao-consigo-entrar"],
    sortOrder: 3,
  }),
  makeHelpArticle({
    slug: "como-faco-meu-primeiro-acesso",
    categorySlug: "primeiros-passos",
    title: "Como faço meu primeiro acesso?",
    quickAnswer:
      "Para fazer o primeiro acesso, você precisa receber um link de convite do administrador da sua organização, abrir o link, preencher seu nome completo e criar sua senha.",
    purpose:
      "Criar sua conta pessoal de forma segura e vinculá-la à empresa correta logo na primeira entrada.",
    whenToUse:
      "Quando você nunca entrou no Pandora Enterprise e foi convidado para participar de uma organização.",
    prerequisites:
      "Ter recebido o link de convite (válido por 7 dias) enviado pelo administrador ou proprietário da organização.",
    steps: [
      "Abra o link de convite enviado para você.",
      "Confira na tela o nome da organização e o perfil de acesso que você receberá.",
      "Preencha o campo 'Nome completo *'.",
      "Digite uma senha segura no campo 'Crie sua senha *' (mínimo de 8 caracteres) e repita em 'Confirmar senha *'.",
      "Clique em 'Criar conta e aceitar convite'.",
    ],
    howToVerify:
      "Após confirmar, sua conta é criada e você entra diretamente no painel da organização.",
    commonIssues: [
      {
        problem: "Apareceu a mensagem de que o convite expirou ou é inválido.",
        solution:
          "Os convites têm validade de 7 dias. Peça ao administrador para clicar em 'Reenviar' na aba de Convites e enviar o novo link para você.",
      },
      {
        problem: "Já tenho conta em outra organização e recebi um novo convite.",
        solution:
          "Entre primeiro com sua conta atual e depois abra o link do convite. Clique em 'Aceitar convite e acessar organização'.",
      },
    ],
    importantTip:
      "Escolha uma senha forte que você não utilize em outros sites pessoais.",
    keywords: ["primeiro acesso", "convite", "criar conta", "onboarding", "cadastro inicial"],
    relatedSlugs: ["como-convidar-uma-pessoa-tutorial", "como-recuperar-minha-senha"],
    sortOrder: 4,
  }),
  makeHelpArticle({
    slug: "como-entrar-com-email-e-senha",
    categorySlug: "primeiros-passos",
    title: "Como faço para entrar com meu e-mail e senha?",
    quickAnswer:
      "Na tela de login, informe o mesmo e-mail usado no seu convite, digite sua senha e clique no botão 'Entrar'.",
    purpose: "Validar sua identidade antes de liberar o acesso aos dados da organização.",
    whenToUse: "Toda vez que a tela 'Acessar plataforma' for exibida.",
    prerequisites: "Já ter concluído o primeiro acesso e criado sua senha.",
    steps: [
      "Acesse a página inicial de login do Pandora Enterprise.",
      "No campo 'E-mail', digite seu endereço de e-mail completo.",
      "No campo 'Senha', digite sua senha de acesso.",
      "Clique em 'Entrar' e aguarde o carregamento da tela principal.",
    ],
    howToVerify:
      "Seu nome e iniciais aparecerão no canto superior direito da barra superior.",
    commonIssues: [
      {
        problem: "Não lembro qual senha cadastrei.",
        solution: "Clique no link 'Esqueci minha senha' logo abaixo dos campos de login.",
      },
    ],
    importantTip: "Nunca salve sua senha em computadores públicos ou compartilhados.",
    keywords: ["entrar", "email e senha", "login", "autenticacao"],
    relatedSlugs: ["como-acessar-o-sistema", "como-recuperar-minha-senha"],
    sortOrder: 5,
  }),
  makeHelpArticle({
    slug: "o-que-fazer-quando-nao-consigo-entrar",
    categorySlug: "primeiros-passos",
    title: "O que fazer quando não consigo entrar?",
    quickAnswer:
      "Confira seu e-mail e senha, teste a recuperação de senha pelo link 'Esqueci minha senha' e, se o acesso estiver suspenso ou sem organização, fale com o administrador.",
    purpose:
      "Ajudar você a identificar rapidamente o motivo do bloqueio e resolver sem perder tempo.",
    whenToUse:
      "Quando o botão 'Entrar' mostra mensagem de erro ou quando a tela exibe aviso de acesso pendente.",
    prerequisites: "Acesso ao seu e-mail corporativo.",
    steps: [
      "Verifique se o e-mail foi digitado corretamente, sem espaços antes ou depois.",
      "Confirme se o teclado não está com Caps Lock ativado.",
      "Se ainda der erro de senha, clique em 'Esqueci minha senha' e siga as instruções enviadas ao seu e-mail.",
      "Se você conseguir entrar, mas aparecer 'Acesso pendente', entre em contato com o administrador da sua organização para verificar seu vínculo.",
    ],
    howToVerify:
      "Ao corrigir a senha ou reativar o vínculo, você verá a tela Visão geral normalmente.",
    commonIssues: [
      {
        problem: "Meu usuário foi suspenso pelo administrador.",
        solution:
          "Somente um Proprietário ou Administrador da organização pode reativar seu acesso na tela 'Usuários'.",
      },
    ],
    importantTip:
      "Evite tentar muitas senhas erradas seguidas para não ter o acesso temporariamente bloqueado por segurança.",
    keywords: ["nao consigo entrar", "erro login", "bloqueado", "acesso pendente", "suspenso"],
    relatedSlugs: ["como-recuperar-minha-senha", "como-entrar-em-contato-com-administrador"],
    sortOrder: 6,
  }),
  makeHelpArticle({
    slug: "como-recuperar-minha-senha",
    categorySlug: "primeiros-passos",
    title: "Como recuperar minha senha?",
    quickAnswer:
      "Clique em 'Esqueci minha senha' na tela de login, informe seu e-mail corporativo, abra o link recebido no e-mail e cadastre uma nova senha com pelo menos 8 caracteres.",
    purpose:
      "Permitir que você crie uma nova senha com segurança sem depender de outra pessoa.",
    whenToUse: "Quando você esquecer sua senha atual ou precisar trocá-la.",
    prerequisites: "Ter acesso à caixa de entrada do e-mail cadastrado na plataforma.",
    steps: [
      "Na tela de login, clique em 'Esqueci minha senha'.",
      "Na tela 'Recuperar senha', digite seu endereço no campo 'E-mail corporativo'.",
      "Clique em 'Enviar link de recuperação'.",
      "Abra seu e-mail (confira também a pasta de Spam ou Lixo Eletrônico) e clique no link recebido.",
      "Na tela 'Redefinir senha', preencha 'Nova senha' (mínimo 8 caracteres) e 'Confirmar nova senha'.",
      "Clique em 'Salvar nova senha' e depois faça login normalmente.",
    ],
    howToVerify:
      "O sistema confirmará que a senha foi atualizada e permitirá entrar com a nova senha.",
    commonIssues: [
      {
        problem: "O e-mail de recuperação não chegou.",
        solution:
          "Aguarde alguns minutos, confira a pasta de Spam e verifique se digitou o mesmo e-mail cadastrado na organização.",
      },
    ],
    importantTip:
      "Use uma combinação de letras maiúsculas, minúsculas e números para deixar sua nova senha mais segura.",
    keywords: ["recuperar senha", "esqueci minha senha", "redefinir senha", "trocar senha"],
    relatedSlugs: ["o-que-fazer-quando-nao-consigo-entrar", "como-entrar-com-email-e-senha"],
    sortOrder: 7,
  }),
  makeHelpArticle({
    slug: "como-sair-do-sistema-com-seguranca",
    categorySlug: "primeiros-passos",
    title: "Como sair do sistema com segurança?",
    quickAnswer:
      "Clique no seu nome e avatar no canto superior direito da barra superior e selecione 'Sair da plataforma'.",
    purpose:
      "Encerrar sua sessão para impedir que outras pessoas acessem seus dados caso usem o mesmo computador.",
    whenToUse: "Ao finalizar o expediente ou sempre que deixar um equipamento compartilhado.",
    prerequisites: "Estar logado no sistema.",
    steps: [
      "Localize seu avatar com suas iniciais no canto superior direito da tela.",
      "Clique nele para abrir o menu de perfil.",
      "Clique na opção em vermelho 'Sair da plataforma' na parte inferior do menu.",
    ],
    howToVerify:
      "Você será levado de volta para a tela de login ('Acessar plataforma').",
    commonIssues: [
      {
        problem: "Fechei a aba do navegador sem clicar em sair.",
        solution:
          "Se você marcou 'Manter sessão conectada', a sessão pode continuar ativa. Para encerrar de verdade, use sempre 'Sair da plataforma'.",
      },
    ],
    importantTip:
      "Nunca deixe a plataforma aberta em computadores de terceiros ou salas compartilhadas.",
    keywords: ["sair", "logout", "desconectar", "encerrar sessao", "seguranca"],
    relatedSlugs: ["para-que-serve-a-barra-superior", "como-proteger-minha-conta"],
    sortOrder: 8,
  }),
  makeHelpArticle({
    slug: "como-navegar-pelo-menu-lateral",
    categorySlug: "primeiros-passos",
    title: "Como navegar pelo menu lateral?",
    quickAnswer:
      "O menu azul à esquerda reúne todos os módulos do sistema divididos em 'Menu Principal' e 'Administração'. Basta clicar no nome do módulo para abrir.",
    purpose:
      "Facilitar a troca rápida entre as diferentes áreas do Pandora Enterprise.",
    whenToUse: "Sempre que quiser ir de uma área para outra, como de Incidentes para CMDB.",
    prerequisites: "Estar logado em uma organização ativa.",
    steps: [
      "Olhe para a barra azul no lado esquerdo da tela (no celular, toque no ícone de três traços no canto superior esquerdo para abrir).",
      "No grupo 'Menu Principal', clique no módulo desejado: Visão geral, Assistente de IA, CMDB, Ativos, Softwares (SAM), Discovery, Agente de Inventário, Serviços, Incidentes, Problemas, Mudanças, Base de conhecimento ou Relatórios.",
      "No grupo 'Administração', acesse Organizações, Usuários ou Configurações (conforme sua permissão).",
      "Se quiser mais espaço na tela, clique na seta '<' no topo do menu azul para recolher os textos e deixar apenas os ícones.",
    ],
    howToVerify:
      "O item selecionado fica destacado em branco no menu lateral e o título na barra superior muda para o nome da tela atual.",
    commonIssues: [
      {
        problem: "Estou no celular e não vejo o menu lateral.",
        solution:
          "Em telas menores, o menu fica escondido para economizar espaço. Toque no botão com três linhas no canto superior esquerdo.",
      },
    ],
    importantTip:
      "Quando o menu estiver recolhido, passe o mouse sobre qualquer ícone para ver o nome do módulo.",
    keywords: ["menu lateral", "navegacao", "sidebar", "recolher menu", "celular"],
    relatedSlugs: ["para-que-serve-a-barra-superior", "como-encontro-uma-funcionalidade"],
    sortOrder: 9,
  }),
  makeHelpArticle({
    slug: "para-que-serve-a-barra-superior",
    categorySlug: "primeiros-passos",
    title: "Para que serve a barra superior?",
    quickAnswer:
      "A barra superior mostra o título da tela atual e dá acesso rápido à pesquisa global, troca de organização, atalho do Assistente de IA, notificações, Central de Ajuda (?) e menu do seu perfil.",
    purpose:
      "Manter as ferramentas de contexto, ajuda e conta sempre visíveis, não importa em qual módulo você esteja.",
    whenToUse:
      "Sempre que precisar trocar de empresa, abrir a Central de Ajuda, chamar a IA ou sair da plataforma.",
    prerequisites: "Estar conectado ao Pandora Enterprise.",
    steps: [
      "À esquerda: veja o título da página atual (e no celular, o botão para abrir o menu).",
      "No centro (telas maiores): campo 'Pesquisar ativos, CIs, incidentes...'.",
      "À direita: seletor com o nome da organização ativa (permite trocar de empresa se você participar de mais de uma).",
      "Botão 'Assistente de IA' (visível para usuários autorizados).",
      "Ícone de sino: exibe o painel de notificações.",
      "Ícone de interrogação (?): abre esta Central de Ajuda completa.",
      "Avatar com suas iniciais: mostra seu nome, e-mail, papel na empresa e o botão 'Sair da plataforma'.",
    ],
    howToVerify:
      "Clique em cada ícone para conferir o menu ou a tela correspondente.",
    commonIssues: [
      {
        problem: "Não vejo o botão do Assistente de IA na barra superior.",
        solution:
          "Esse atalho aparece apenas para usuários autorizados a utilizar a Inteligência Artificial na organização ativa.",
      },
    ],
    importantTip:
      "Antes de cadastrar qualquer informação, dê uma olhada rápida no nome da organização exibido na barra superior para ter certeza de que está na empresa certa.",
    keywords: ["barra superior", "topbar", "cabecalho", "icone interrogacao", "perfil"],
    relatedSlugs: ["como-saber-qual-organizacao-estou-acessando", "como-navegar-pelo-menu-lateral"],
    sortOrder: 10,
  }),
  makeHelpArticle({
    slug: "como-encontro-uma-funcionalidade",
    categorySlug: "primeiros-passos",
    title: "Como encontro uma funcionalidade?",
    quickAnswer:
      "Use o menu lateral azul para acessar os módulos pelo nome ou pesquise sua dúvida aqui na Central de Ajuda para ir direto ao passo a passo correto.",
    purpose: "Evitar que você perca tempo procurando onde fica cada tarefa.",
    whenToUse: "Quando souber o que precisa fazer, mas não lembrar em qual tela fica.",
    prerequisites: "Estar logado na plataforma.",
    steps: [
      "Pense no assunto da tarefa: equipamentos físicos (Ativos), infraestrutura e relacionamentos (CMDB), programas (Softwares SAM), chamados (Incidentes).",
      "Localize o módulo correspondente no menu lateral esquerdo.",
      "Se preferir, digite o que deseja fazer na barra de pesquisa desta Central de Ajuda (por exemplo: 'cadastrar computador' ou 'gerar relatório').",
      "Se tiver acesso ao 'Assistente de IA', você também pode perguntar diretamente para ele em linguagem natural.",
    ],
    howToVerify:
      "Ao abrir o módulo certo, você verá as abas e botões da funcionalidade na área principal da tela.",
    commonIssues: [
      {
        problem: "Procurei o recurso e não encontrei em nenhum menu.",
        solution:
          "Verifique se o seu perfil tem permissão para aquela função ou se ela está disponível na versão atual do sistema.",
      },
    ],
    importantTip:
      "A Central de Ajuda foi organizada exatamente com os mesmos nomes dos menus da plataforma para facilitar sua localização.",
    keywords: ["encontrar funcionalidade", "procurar", "onde fica", "atalho"],
    relatedSlugs: ["como-navegar-pelo-menu-lateral", "por-que-nao-consigo-visualizar-determinado-menu"],
    sortOrder: 11,
  }),
  makeHelpArticle({
    slug: "por-que-nao-consigo-visualizar-determinado-menu",
    categorySlug: "primeiros-passos",
    title: "Por que não consigo visualizar determinado menu?",
    quickAnswer:
      "Alguns menus ou botões aparecem somente para quem possui permissão específica na organização (por exemplo, Assistente de IA, Configurações ou convite de usuários).",
    purpose:
      "Proteger configurações sensíveis e garantir que cada pessoa veja apenas o necessário para seu trabalho.",
    whenToUse:
      "Quando você perceber que outro colega vê uma opção que não aparece na sua tela.",
    prerequisites: "Estar logado e verificar seu papel no menu do perfil.",
    steps: [
      "Clique no seu avatar no canto superior direito e veja qual é o seu 'Papel' (por exemplo: Visualizador, Analista, Técnico, Gerente, Administrador ou Proprietário).",
      "Confira se você está na organização correta usando o seletor da barra superior.",
      "Se precisar de acesso a um módulo restrito (como o Assistente de IA ou Administração), solicite ao Administrador ou Proprietário da organização.",
    ],
    howToVerify:
      "Após o administrador ajustar seu papel ou autorização e você atualizar a página, o recurso passará a ficar disponível.",
    commonIssues: [
      {
        problem: "Sou Técnico, mas não consigo alterar configurações da empresa.",
        solution:
          "Alterações administrativas e de configurações exigem perfil de Administrador ou Proprietário.",
      },
    ],
    importantTip:
      "Se você tem papel de 'Visualizador', poderá consultar informações, mas os botões de criar ou editar ficam ocultos ou bloqueados.",
    keywords: ["menu oculto", "nao aparece", "permissao", "papel", "assistente de ia"],
    relatedSlugs: ["o-que-significa-nao-ter-permissao-de-acesso", "qual-a-diferenca-entre-proprietario-administrador-e-tecnico"],
    sortOrder: 12,
  }),
  makeHelpArticle({
    slug: "o-que-significa-nao-ter-permissao-de-acesso",
    categorySlug: "primeiros-passos",
    title: "O que significa não ter permissão de acesso?",
    quickAnswer:
      "Significa que o seu perfil atual na organização permite apenas consultar determinadas áreas, mas não autoriza criar, editar, aprovar ou excluir aquele tipo de registro.",
    purpose:
      "Evitar alterações acidentais e manter a segurança das informações da empresa.",
    whenToUse:
      "Quando a tela mostrar uma mensagem de permissão insuficiente ou quando um botão não estiver disponível para você.",
    prerequisites: "Nenhum.",
    steps: [
      "Leia a mensagem exibida na tela para identificar qual módulo está restrito.",
      "Confira seu papel atual clicando no seu avatar no canto superior direito.",
      "Se você realmente precisa daquela função para o seu trabalho, peça ao Proprietário ou Administrador da organização para revisar seu perfil.",
    ],
    howToVerify:
      "Quando seu papel for atualizado pelo administrador, recarregue a página para liberar a ação.",
    commonIssues: [
      {
        problem: "Consigo ver a lista, mas não consigo salvar alterações.",
        solution:
          "Seu perfil provavelmente tem permissão apenas de leitura nesse módulo.",
      },
    ],
    importantTip:
      "É uma boa prática que cada usuário tenha apenas as permissões necessárias para sua função diária.",
    keywords: ["sem permissao", "acesso negado", "perfil", "autorizacao"],
    relatedSlugs: ["por-que-nao-consigo-visualizar-determinado-menu", "como-entrar-em-contato-com-administrador"],
    sortOrder: 13,
  }),
  makeHelpArticle({
    slug: "como-atualizar-meus-dados-de-usuario",
    categorySlug: "primeiros-passos",
    title: "Como faço para atualizar meus dados de usuário?",
    quickAnswer:
      "Na versão atual do Pandora Enterprise, não existe uma tela própria de edição de perfil para o usuário comum alterar nome ou foto. Você pode conferir seus dados no menu do avatar e, caso precise alterá-los, solicitar ao administrador.",
    purpose:
      "Esclarecer onde visualizar seus dados atuais e como proceder quando houver mudança de nome ou e-mail.",
    whenToUse:
      "Quando seu nome estiver incorreto, você mudar de e-mail ou quiser conferir seu papel na empresa.",
    prerequisites: "Estar conectado ao sistema.",
    steps: [
      "Clique no seu avatar com suas iniciais no canto superior direito.",
      "Confira seu nome completo, e-mail, organização ativa e papel exibidos no cartão.",
      "Se precisar trocar sua senha, use o fluxo 'Esqueci minha senha' na tela de login.",
      "Se precisar corrigir seu nome ou alterar dados cadastrais da conta, entre em contato com o Administrador da organização ou com o suporte da plataforma (recurso de edição direta pelo próprio usuário não está disponível nesta versão).",
    ],
    howToVerify:
      "Você verá seus dados atuais exibidos corretamente no menu do perfil.",
    commonIssues: [
      {
        problem: "Procurei um botão 'Editar meu perfil' e não encontrei.",
        solution:
          "Nesta versão, o menu do avatar é apenas informativo e contém o botão 'Sair da plataforma'. Solicite ajustes cadastrais ao administrador.",
      },
    ],
    importantTip:
      "Sempre mantenha seu e-mail corporativo ativo, pois ele é usado para recuperação de senha.",
    keywords: ["atualizar dados", "editar perfil", "meu perfil", "nome", "email"],
    relatedSlugs: ["como-recuperar-minha-senha", "como-entrar-em-contato-com-administrador"],
    sortOrder: 14,
  }),
  makeHelpArticle({
    slug: "como-saber-qual-organizacao-estou-acessando",
    categorySlug: "primeiros-passos",
    title: "Como saber qual organização estou acessando?",
    quickAnswer:
      "O nome da organização ativa aparece sempre no seletor com ícone de prédio na barra superior, à esquerda do botão Assistente de IA e das notificações.",
    purpose:
      "Evitar que pessoas que atendem mais de uma empresa cadastrem dados na organização errada.",
    whenToUse:
      "Sempre antes de registrar um incidente, cadastrar um ativo, convidar alguém ou gerar um relatório.",
    prerequisites: "Estar conectado a pelo menos uma organização.",
    steps: [
      "Olhe para a parte direita da barra superior.",
      "Localize o botão cinza claro com o ícone de prédio e o nome da organização.",
      "Se você tiver acesso a mais de uma organização, clique nesse botão para ver a lista 'Organizações autorizadas' e escolher outra.",
    ],
    howToVerify:
      "Ao trocar de organização, a página é atualizada e passa a mostrar o novo nome na barra superior e no cabeçalho do Dashboard.",
    commonIssues: [
      {
        problem: "Não consigo clicar para mudar de empresa.",
        solution:
          "Se você pertence a apenas uma organização, somente ela aparecerá na lista.",
      },
    ],
    importantTip:
      "Também é possível conferir a organização ativa abrindo o menu do seu perfil no avatar.",
    keywords: ["organizacao ativa", "qual empresa", "trocar organizacao", "multi-tenant"],
    relatedSlugs: ["um-usuario-pode-pertencer-a-mais-de-uma-organizacao", "para-que-serve-a-barra-superior"],
    sortOrder: 15,
  }),
  makeHelpArticle({
    slug: "posso-utilizar-o-sistema-pelo-celular",
    categorySlug: "primeiros-passos",
    title: "Posso utilizar o sistema pelo celular?",
    quickAnswer:
      "Sim. O Pandora Enterprise é responsivo e funciona em celulares, tablets, notebooks e computadores diretamente pelo navegador.",
    purpose:
      "Permitir consultas rápidas, acompanhamento de incidentes e leitura da Central de Ajuda em qualquer lugar.",
    whenToUse: "Quando estiver longe do computador e precisar consultar ou registrar algo.",
    prerequisites: "Um celular ou tablet com navegador atualizado e acesso à internet.",
    steps: [
      "Abra o navegador do celular e acesse o endereço do Pandora Enterprise.",
      "Faça login com seu e-mail e senha.",
      "Para abrir o menu de módulos, toque no botão com três traços no canto superior esquerdo.",
      "Para abrir a Central de Ajuda, toque no ícone de interrogação (?) na barra superior.",
    ],
    howToVerify:
      "As telas, cartões e formulários se ajustam automaticamente à largura da tela do celular.",
    commonIssues: [
      {
        problem: "Tabelas com muitas colunas ficam apertadas no celular.",
        solution:
          "Deslize a tabela lateralmente com o dedo ou gire o celular na horizontal para visualizar todas as colunas.",
      },
    ],
    importantTip:
      "Para tarefas longas, como importação de planilhas ou preenchimento de cadastros com várias abas, o computador oferece mais conforto.",
    keywords: ["celular", "mobile", "tablet", "responsivo", "navegador"],
    relatedSlugs: ["como-navegar-pelo-menu-lateral", "como-acessar-o-sistema"],
    sortOrder: 16,
  }),
  makeHelpArticle({
    slug: "como-entrar-em-contato-com-administrador",
    categorySlug: "primeiros-passos",
    title: "Como entrar em contato com o administrador?",
    quickAnswer:
      "O Pandora Enterprise não possui um chat interno de suporte ao administrador; utilize os canais de atendimento ou e-mail da sua empresa, ou consulte quem são os responsáveis na tela 'Usuários'.",
    purpose:
      "Orientar você sobre como pedir ajuda quando precisar de permissões, convites ou solução de problemas que não consegue resolver sozinho.",
    whenToUse:
      "Quando precisar de novo acesso, alteração de perfil, reenvio de convite ou reportar um problema de segurança.",
    prerequisites:
      "Caso já esteja logado e tenha permissão de leitura em membros, você pode ver quem é Proprietário ou Administrador na lista de usuários.",
    steps: [
      "Se você já tem acesso ao sistema, clique em 'Usuários' no menu lateral (se visível para você) para identificar quem possui o papel de 'Proprietário' ou 'Administrador'.",
      "Anote o que você precisa (por exemplo: qual tela tentou acessar, qual mensagem apareceu e em qual organização está).",
      "Entre em contato com essa pessoa pelo e-mail corporativo, ramal ou canal de suporte interno da sua empresa.",
      "Se você ainda não consegue nem entrar no sistema, procure o setor de TI ou a pessoa que lhe enviou o acesso à plataforma.",
    ],
    howToVerify:
      "Após o atendimento do administrador, você receberá a confirmação ou o novo link de convite pelo canal combinado.",
    commonIssues: [
      {
        problem: "Não tenho acesso ao menu 'Usuários'.",
        solution:
          "Procure o setor de TI ou o gestor da sua área, que saberá informar quem administra a organização no Pandora Enterprise.",
      },
    ],
    importantTip:
      "Nunca envie sua senha ao pedir ajuda ao administrador. O administrador nunca precisa da sua senha para ajustar suas permissões.",
    keywords: ["administrador", "suporte", "contato", "pedir ajuda", "proprietario"],
    relatedSlugs: ["o-que-fazer-quando-nao-consigo-entrar", "o-que-fazer-se-visualizar-dados-de-outra-organizacao"],
    sortOrder: 17,
  }),

  // =========================================================================
  // 5.2 ORGANIZAÇÕES E USUÁRIOS (25 perguntas + Tutorial obrigatório)
  // =========================================================================
  makeHelpArticle({
    slug: "o-que-e-uma-organizacao-no-pandora",
    categorySlug: "organizacoes-usuarios",
    title: "O que é uma organização dentro do Pandora Enterprise?",
    quickAnswer:
      "Uma organização é o espaço exclusivo e isolado de uma empresa ou cliente dentro do Pandora Enterprise, onde ficam seus próprios usuários, equipamentos, incidentes e configurações.",
    purpose:
      "Garantir que os dados de uma empresa nunca se misturem com os dados de outra empresa.",
    whenToUse:
      "Sempre que for entender como os dados são separados ou quando sua empresa gerenciar mais de uma unidade/cliente.",
    prerequisites: "Nenhum.",
    steps: [
      "Cada organização possui um nome, um identificador curto (slug) e sua própria lista de membros.",
      "Todos os módulos (CMDB, Ativos, Incidentes, Relatórios, IA) funcionam sempre dentro da organização que está selecionada na barra superior.",
    ],
    howToVerify:
      "Você pode conferir os dados da sua empresa clicando em 'Organizações' no menu lateral ou em 'Ver organização' no Dashboard.",
    commonIssues: [
      {
        problem: "Vejo apenas uma organização.",
        solution:
          "Isso é o normal quando você trabalha em apenas uma empresa. Só aparecem múltiplas organizações se você for convidado para outras ou for Platform Owner.",
      },
    ],
    importantTip:
      "A separação por organização é protegida diretamente no banco de dados (Multi-Tenant com RLS).",
    keywords: ["organizacao", "empresa", "multi-tenant", "espaco", "isolamento"],
    relatedSlugs: ["como-saber-qual-organizacao-estou-acessando", "como-cadastrar-uma-nova-organizacao"],
    sortOrder: 1,
  }),
  makeHelpArticle({
    slug: "como-cadastrar-uma-nova-organizacao",
    categorySlug: "organizacoes-usuarios",
    title: "Como cadastrar uma nova organização?",
    quickAnswer:
      "Acesse 'Organizações' no menu lateral, clique em 'Nova organização', preencha os dados da empresa (nome e identificador são obrigatórios) e salve.",
    purpose:
      "Criar um novo ambiente isolado para uma nova empresa, filial ou cliente.",
    whenToUse:
      "Quando uma nova empresa for passar a utilizar a plataforma.",
    prerequisites:
      "Ter permissão de gerenciamento de organizações (Proprietário com permissão global / Platform Owner, conforme configuração da plataforma).",
    steps: [
      "No menu lateral esquerdo, clique em 'Organizações' (seção Administração).",
      "Clique no botão 'Nova organização'.",
      "Preencha 'Nome da organização *' e 'Identificador (slug) *' (texto curto sem espaços, usado como identificação única).",
      "Se desejar, preencha Razão social, Identificador fiscal (CNPJ / Tax ID), E-mail corporativo, Telefone, Endereço, Cidade, Estado / Região e País.",
      "Opcionalmente, informe o 'E-mail do Proprietário inicial' para gerar automaticamente um link de convite exclusivo de 7 dias para o dono da organização.",
      "Clique para salvar e, se houver link gerado, copie e envie ao proprietário inicial.",
    ],
    howToVerify:
      "A nova organização aparecerá na listagem da tela 'Organizações' com status 'Ativa'.",
    commonIssues: [
      {
        problem: "O botão 'Nova organização' não aparece para mim.",
        solution:
          "A criação de novas organizações é restrita a perfis com autorização de gestão global de organizações.",
      },
    ],
    importantTip:
      "Escolha um identificador (slug) simples e definitivo, pois ele identifica a organização na plataforma.",
    keywords: ["cadastrar organizacao", "nova organizacao", "criar empresa", "slug", "cnpj"],
    relatedSlugs: ["como-consultar-os-dados-de-uma-organizacao", "como-editar-informacoes-de-uma-organizacao"],
    sortOrder: 2,
  }),
  makeHelpArticle({
    slug: "como-consultar-os-dados-de-uma-organizacao",
    categorySlug: "organizacoes-usuarios",
    title: "Como consultar os dados de uma organização?",
    quickAnswer:
      "Acesse 'Organizações' no menu lateral e clique na organização desejada, ou clique no botão 'Ver organização' na tela Visão geral (Dashboard).",
    purpose:
      "Visualizar informações cadastrais, endereço, contatos, situação e membros vinculados à organização.",
    whenToUse: "Quando precisar conferir CNPJ, endereço, e-mail de contato ou status da empresa.",
    prerequisites: "Estar vinculado à organização.",
    steps: [
      "No Dashboard ('Visão geral'), clique no botão 'Ver organização', ou acesse 'Organizações' no menu lateral.",
      "Na lista de organizações, clique sobre o nome da empresa que deseja consultar.",
      "Visualize os dados cadastrais, situação (Ativa, Suspensa ou Inativa) e os vínculos de usuários.",
    ],
    howToVerify:
      "A tela de detalhes da organização exibirá todas as informações cadastradas.",
    commonIssues: [
      {
        problem: "Alguns campos como telefone ou endereço estão vazios.",
        solution:
          "Esses campos são opcionais no cadastro e podem ser preenchidos posteriormente por um Administrador ou Proprietário.",
      },
    ],
    importantTip:
      "Você só consegue visualizar organizações às quais pertence (exceto o Platform Owner, que possui visão global).",
    keywords: ["consultar organizacao", "ver organizacao", "dados da empresa", "detalhes"],
    relatedSlugs: ["como-editar-informacoes-de-uma-organizacao", "o-que-e-uma-organizacao-no-pandora"],
    sortOrder: 3,
  }),
  makeHelpArticle({
    slug: "como-editar-informacoes-de-uma-organizacao",
    categorySlug: "organizacoes-usuarios",
    title: "Como editar as informações de uma organização?",
    quickAnswer:
      "Abra a tela de detalhes da organização (ou a opção de edição em 'Organizações'), atualize os campos desejados e salve as alterações.",
    purpose:
      "Manter atualizados o nome, razão social, CNPJ, telefone, e-mail e endereço da empresa.",
    whenToUse: "Quando a empresa mudar de endereço, telefone, razão social ou nome de exibição.",
    prerequisites: "Ter papel de Proprietário ou Administrador na organização.",
    steps: [
      "Acesse 'Organizações' no menu lateral ou clique em 'Ver organização' no Dashboard.",
      "Abra a área de edição dos dados da organização.",
      "Altere os campos necessários (Nome, Razão social, Identificador fiscal, E-mail corporativo, Telefone, Endereço, Cidade, Estado ou País).",
      "Clique em salvar para confirmar as mudanças.",
    ],
    howToVerify:
      "Uma mensagem de confirmação aparecerá e os novos dados ficarão visíveis imediatamente.",
    commonIssues: [
      {
        problem: "Não consigo editar os dados da empresa.",
        solution:
          "Apenas usuários com permissão de atualização da organização (Proprietário ou Administrador) podem salvar alterações.",
      },
    ],
    importantTip:
      "Para personalizar logo e cores da organização no sistema, acesse 'Configurações' -> aba 'Aparência'.",
    keywords: ["editar organizacao", "alterar empresa", "atualizar cadastro", "endereco"],
    relatedSlugs: ["como-consultar-os-dados-de-uma-organizacao", "como-cadastrar-uma-nova-organizacao"],
    sortOrder: 4,
  }),
  makeHelpArticle({
    slug: "como-convidar-uma-pessoa-tutorial",
    categorySlug: "organizacoes-usuarios",
    title: "Como convidar uma pessoa para utilizar o Pandora Enterprise?",
    quickAnswer:
      "Acesse 'Usuários' no menu lateral, clique em 'Convidar usuário', preencha a organização, o e-mail e a função inicial, clique em 'Gerar convite' e envie o link gerado (válido por 7 dias) para a pessoa.",
    purpose:
      "Tutorial completo passo a passo para dar acesso a novos colaboradores com segurança e com o perfil certo.",
    whenToUse:
      "Sempre que uma nova pessoa precisar entrar na sua organização no Pandora Enterprise.",
    prerequisites:
      "Estar logado como Proprietário ou Administrador (perfis com permissão de gerenciar convites) e ter em mãos o e-mail da pessoa.",
    steps: [
      "Entre no sistema com uma conta que tenha permissão para gerenciar usuários (Proprietário ou Administrador).",
      "No menu lateral esquerdo, clique em 'Usuários' (ou clique no botão 'Usuários e convites' no Dashboard).",
      "Localize e clique no botão 'Convidar usuário'.",
      "No formulário que abrir, informe o endereço de e-mail da pessoa no campo 'E-mail do convidado *'.",
      "No campo 'Organização *', selecione a organização correta.",
      "No campo 'Função inicial *', escolha o perfil de acesso adequado (como Visualizador, Analista, Técnico, Gerente ou Administrador).",
      "Revise todas as informações com atenção.",
      "Clique em 'Gerar convite'. O sistema criará um link exclusivo com validade de 7 dias.",
      "Copie o link exibido na tela e envie para a pessoa convidada pelo e-mail corporativo ou canal de comunicação da empresa (na versão atual, o sistema gera o link para você copiar e compartilhar).",
      "Consulte a situação do convite na aba 'Convites' da tela 'Usuários' e oriente a pessoa a abrir o link, verificar também spam se você tiver enviado por e-mail, e criar sua senha para concluir o acesso.",
    ],
    howToVerify:
      "O convite aparecerá na aba 'Convites' com status pendente e data de expiração. Assim que a pessoa aceitar, ela passará a constar na aba 'Membros' como ativa.",
    commonIssues: [
      {
        problem: "A pessoa disse que não recebeu o convite.",
        solution:
          "Confirme se você copiou e enviou o link gerado após clicar em 'Gerar convite'. Peça para ela checar a caixa de entrada e o spam do canal onde você enviou.",
      },
      {
        problem: "O convite expirou antes de a pessoa aceitar.",
        solution:
          "Convites valem por 7 dias. Vá na aba 'Convites' e clique em 'Reenviar' para gerar um novo link válido por mais 7 dias.",
      },
      {
        problem: "Apareceu erro ao gerar o convite.",
        solution:
          "Verifique se o e-mail foi digitado corretamente e se essa pessoa já não possui um convite pendente ou vínculo ativo na mesma organização.",
      },
    ],
    importantTip:
      "Comece atribuindo o perfil mínimo necessário (por exemplo, Visualizador ou Técnico). Você poderá ajustar a função depois na aba 'Membros'.",
    keywords: [
      "convidar usuario",
      "enviar convite",
      "novo usuario",
      "como convidar",
      "gerar convite",
      "link de convite",
    ],
    relatedSlugs: [
      "como-cadastrar-um-novo-usuario",
      "como-enviar-um-convite-para-novo-usuario",
      "como-escolher-o-perfil-de-acesso-do-usuario",
      "como-reenviar-um-convite",
    ],
    sortOrder: 5,
  }),
  makeHelpArticle({
    slug: "como-cadastrar-um-novo-usuario",
    categorySlug: "organizacoes-usuarios",
    title: "Como cadastrar um novo usuário?",
    quickAnswer:
      "No Pandora Enterprise, novos usuários não são cadastrados com senha pronta pelo administrador: você gera um convite em 'Usuários' -> 'Convidar usuário' e a própria pessoa cria a senha ao aceitar.",
    purpose:
      "Garantir que apenas o próprio usuário conheça sua senha desde o primeiro acesso.",
    whenToUse: "Quando um novo colaborador precisar de conta na plataforma.",
    prerequisites: "Ter permissão para gerenciar convites (Proprietário ou Administrador).",
    steps: [
      "Acesse 'Usuários' no menu lateral.",
      "Clique em 'Convidar usuário'.",
      "Informe a organização, o e-mail do convidado e a função inicial.",
      "Clique em 'Gerar convite', copie o link e envie para o novo usuário concluir o cadastro.",
    ],
    howToVerify:
      "Assim que a pessoa preencher o nome e a senha pelo link, ela aparecerá na aba 'Membros'.",
    commonIssues: [
      {
        problem: "Quero definir uma senha inicial para o usuário.",
        solution:
          "Por segurança, o sistema exige que o próprio usuário defina sua senha no momento em que aceita o convite.",
      },
    ],
    importantTip:
      "Siga o tutorial completo 'Como convidar uma pessoa para utilizar o Pandora Enterprise?' para ver todos os detalhes.",
    keywords: ["cadastrar usuario", "novo usuario", "criar usuario"],
    relatedSlugs: ["como-convidar-uma-pessoa-tutorial", "como-faco-meu-primeiro-acesso"],
    sortOrder: 6,
  }),
  makeHelpArticle({
    slug: "como-enviar-um-convite-para-novo-usuario",
    categorySlug: "organizacoes-usuarios",
    title: "Como enviar um convite para um novo usuário?",
    quickAnswer:
      "Vá em 'Usuários' -> 'Convidar usuário', escolha a organização, digite o e-mail, selecione a função, clique em 'Gerar convite' e compartilhe o link criado com a pessoa.",
    purpose: "Liberar o acesso de novos membros à organização de forma controlada.",
    whenToUse: "Sempre que precisar incluir um novo usuário na equipe.",
    prerequisites: "Perfil de Proprietário ou Administrador.",
    steps: [
      "Clique em 'Usuários' no menu lateral.",
      "Clique em 'Convidar usuário'.",
      "Preencha 'Organização *', 'E-mail do convidado *' e 'Função inicial *'.",
      "Clique em 'Gerar convite'.",
      "Copie o link exibido na tela e envie ao destinatário.",
    ],
    howToVerify:
      "O convite fica listado imediatamente na aba 'Convites' com prazo de validade de 7 dias.",
    commonIssues: [
      {
        problem: "Fechei a janela antes de copiar o link.",
        solution:
          "Na aba 'Convites', clique em 'Reenviar' para gerar um novo link válido e copiá-lo.",
      },
    ],
    importantTip:
      "Cada link de convite é único e vale apenas para o e-mail informado.",
    keywords: ["enviar convite", "convite usuario", "gerar convite"],
    relatedSlugs: ["como-convidar-uma-pessoa-tutorial", "como-funciona-o-convite-por-email"],
    sortOrder: 7,
  }),
  makeHelpArticle({
    slug: "como-funciona-o-convite-por-email",
    categorySlug: "organizacoes-usuarios",
    title: "Como funciona o convite por e-mail?",
    quickAnswer:
      "O convite é vinculado ao endereço de e-mail informado e gera um link exclusivo com validade de 7 dias. Na versão atual, você copia esse link na tela e envia para o e-mail da pessoa.",
    purpose:
      "Explicar o funcionamento real do convite para evitar que o administrador espere um envio automático que precisa ser copiado e enviado manualmente.",
    whenToUse: "Ao gerar um convite na tela de Usuários.",
    prerequisites: "Estar com o link gerado em 'Usuários' -> 'Convidar usuário'.",
    steps: [
      "Ao clicar em 'Gerar convite', o sistema cria um registro seguro ligado ao e-mail digitado.",
      "Um link único aparece na tela para você copiar.",
      "Envie esse link para o e-mail corporativo (ou mensageiro corporativo) da pessoa convidada.",
      "Quando a pessoa abrir o link, o sistema valida o código e a data de validade (7 dias) antes de liberar o cadastro.",
    ],
    howToVerify:
      "O status do convite pode ser acompanhado na aba 'Convites'.",
    commonIssues: [
      {
        problem: "A pessoa tentou usar o link com outro e-mail.",
        solution:
          "O convite é específico para o e-mail informado no momento da criação.",
      },
    ],
    importantTip:
      "Avise a pessoa para abrir o link em até 7 dias antes que ele expire.",
    keywords: ["convite por email", "como funciona convite", "link", "validade"],
    relatedSlugs: ["como-convidar-uma-pessoa-tutorial", "o-que-fazer-quando-usuario-nao-recebeu-convite"],
    sortOrder: 8,
  }),
  makeHelpArticle({
    slug: "quais-informacoes-preciso-para-convidar",
    categorySlug: "organizacoes-usuarios",
    title: "Quais informações preciso para convidar uma pessoa?",
    quickAnswer:
      "Você precisa apenas de três informações: a organização de destino, o e-mail corporativo da pessoa e o perfil de acesso (função inicial) que ela terá.",
    purpose: "Agilizar o preenchimento do formulário de convite sem dúvidas.",
    whenToUse: "Antes de abrir o modal 'Convidar usuário'.",
    prerequisites: "Ter permissão para gerenciar convites.",
    steps: [
      "Confirme o e-mail correto da pessoa que será convidada.",
      "Confirme em qual organização ela deve entrar.",
      "Defina qual função ela exercerá (Visualizador, Analista, Técnico, Gerente ou Administrador).",
    ],
    howToVerify:
      "Com esses três dados preenchidos, o botão 'Gerar convite' fica pronto para uso.",
    commonIssues: [
      {
        problem: "Não sei o nome completo da pessoa.",
        solution:
          "Não precisa se preocupar: a própria pessoa preencherá o nome completo ao aceitar o convite.",
      },
    ],
    importantTip: "Confira letra por letra do e-mail antes de gerar o convite.",
    keywords: ["informacoes convite", "campos convite", "dados necessarios"],
    relatedSlugs: ["como-convidar-uma-pessoa-tutorial", "como-escolher-o-perfil-de-acesso-do-usuario"],
    sortOrder: 9,
  }),
  makeHelpArticle({
    slug: "como-escolher-a-organizacao-do-usuario",
    categorySlug: "organizacoes-usuarios",
    title: "Como escolher a organização do usuário?",
    quickAnswer:
      "No formulário 'Convidar usuário', use o primeiro campo 'Organização *' para selecionar a empresa à qual a pessoa será vinculada.",
    purpose:
      "Garantir que o usuário entre exatamente na organização onde vai trabalhar.",
    whenToUse: "Ao gerar um convite, especialmente se você administra mais de uma organização.",
    prerequisites: "Ter acesso administrativo na organização de destino.",
    steps: [
      "Clique em 'Convidar usuário' na tela 'Usuários'.",
      "Clique no campo 'Organização *'.",
      "Selecione o nome da organização desejada na lista.",
    ],
    howToVerify:
      "O nome selecionado aparecerá no campo antes de você clicar em 'Gerar convite'.",
    commonIssues: [
      {
        problem: "Só aparece uma organização na lista.",
        solution:
          "Você só pode convidar usuários para organizações onde possui permissão administrativa.",
      },
    ],
    importantTip:
      "Se o usuário precisar acessar duas organizações, gere um convite separado para cada uma.",
    keywords: ["escolher organizacao", "vincular usuario", "selecionar empresa"],
    relatedSlugs: ["um-usuario-pode-pertencer-a-mais-de-uma-organizacao", "como-convidar-uma-pessoa-tutorial"],
    sortOrder: 10,
  }),
  makeHelpArticle({
    slug: "como-escolher-o-perfil-de-acesso-do-usuario",
    categorySlug: "organizacoes-usuarios",
    title: "Como escolher o perfil de acesso do usuário?",
    quickAnswer:
      "Selecione no campo 'Função inicial *' o nível que combina com as tarefas da pessoa: Visualizador para apenas consultar, Analista/Técnico para operar módulos, Gerente para coordenar e Administrador/Proprietário para gerir a empresa.",
    purpose:
      "Evitar dar permissões excessivas ou insuficientes para quem está entrando.",
    whenToUse: "Ao convidar um usuário ou ao alterar a função de um membro existente.",
    prerequisites: "Saber o que a pessoa fará no dia a dia.",
    steps: [
      "Para quem só vai consultar telas e relatórios sem alterar dados: escolha 'Visualizador'.",
      "Para quem analisa dados, registra chamados e apoia operações: escolha 'Analista'.",
      "Para quem atende incidentes, atualiza CMDB, ativos e mudanças: escolha 'Técnico'.",
      "Para quem coordena equipes, aprova artigos/serviços e acompanha indicadores: escolha 'Gerente'.",
      "Para quem gerencia usuários, convites e configurações da empresa: escolha 'Administrador'.",
    ],
    howToVerify:
      "Após o aceite do convite, o papel escolhido aparecerá ao lado do nome do usuário na aba 'Membros'.",
    commonIssues: [
      {
        problem: "Alguma função não aparece na lista para eu escolher.",
        solution:
          "Por segurança, você só pode atribuir funções iguais ou inferiores ao seu próprio nível de acesso.",
      },
    ],
    importantTip:
      "Na dúvida, escolha um perfil mais simples e aumente depois se necessário.",
    keywords: ["perfil de acesso", "funcao inicial", "papeis", "roles"],
    relatedSlugs: ["qual-a-diferenca-entre-proprietario-administrador-e-tecnico", "como-alterar-o-perfil-de-um-usuario"],
    sortOrder: 11,
  }),
  makeHelpArticle({
    slug: "qual-a-diferenca-entre-proprietario-administrador-e-tecnico",
    categorySlug: "organizacoes-usuarios",
    title: "Qual a diferença entre proprietário, administrador e técnico?",
    quickAnswer:
      "O Proprietário tem controle total da organização (inclusive gestão máxima da empresa); o Administrador gerencia usuários, convites e configurações; o Técnico opera os módulos de TI (CMDB, Ativos, Incidentes, Problemas, Mudanças) sem gerenciar usuários ou configurações globais.",
    purpose: "Explicar de forma clara o que cada papel pode fazer na prática.",
    whenToUse: "Antes de definir ou alterar o perfil de um membro da equipe.",
    prerequisites: "Nenhum.",
    steps: [
      "Proprietário (Owner): nível mais alto dentro da organização. Pode gerenciar a organização, usuários, convites, configurações, IA e todos os módulos operacionais.",
      "Administrador (Admin): pode editar dados da organização, convidar e gerenciar usuários, configurar SLA/IA/integrações e operar todos os módulos.",
      "Gerente (Manager): coordena operações, pode publicar serviços e artigos, aprovar processos e visualizar auditoria e membros, mas não gerencia convites ou configurações críticas.",
      "Técnico (Technician): atua diretamente nos módulos de atendimento e infraestrutura (Incidentes, Problemas, Mudanças, CMDB, Ativos, Softwares, Base de Conhecimento).",
      "Analista (Analyst) e Visualizador (Viewer): perfis com foco em análise e consulta, com menor poder de alteração.",
    ],
    howToVerify:
      "Cada usuário vê seu papel atual no menu do avatar no canto superior direito.",
    commonIssues: [
      {
        problem: "Um Técnico não vê o botão de convidar usuários.",
        solution:
          "Isso é esperado, pois convidar usuários é uma função de Administrador ou Proprietário.",
      },
    ],
    importantTip:
      "Mantenha poucos Proprietários e Administradores na organização para reduzir riscos operacionais.",
    keywords: ["proprietario", "administrador", "tecnico", "diferenca papeis", "gerente", "analista", "visualizador"],
    relatedSlugs: ["como-escolher-o-perfil-de-acesso-do-usuario", "o-que-e-platform-owner"],
    sortOrder: 12,
  }),
  makeHelpArticle({
    slug: "como-saber-se-o-convite-foi-enviado",
    categorySlug: "organizacoes-usuarios",
    title: "Como saber se o convite foi enviado?",
    quickAnswer:
      "Acesse 'Usuários' e clique na aba 'Convites'. Se o e-mail da pessoa aparecer listado com status pendente, o convite foi gerado e está aguardando aceite.",
    purpose: "Confirmar que o convite existe no sistema e conferir sua validade.",
    whenToUse: "Logo após gerar um convite ou quando quiser conferir convites em aberto.",
    prerequisites: "Ter acesso à tela 'Usuários'.",
    steps: [
      "Clique em 'Usuários' no menu lateral.",
      "Selecione a aba 'Convites'.",
      "Procure o e-mail da pessoa na lista e confira o status e a data de validade.",
    ],
    howToVerify:
      "O registro aparecerá na tabela de convites e também será contabilizado no card 'Convites pendentes' do Dashboard.",
    commonIssues: [
      {
        problem: "O convite está na lista, mas a pessoa não tem o link.",
        solution:
          "Lembre-se de copiar o link gerado e enviá-lo manualmente para a pessoa pelo seu e-mail ou mensageiro.",
      },
    ],
    importantTip:
      "Use o botão 'Reenviar' caso precise gerar um novo link para copiar novamente.",
    keywords: ["convite enviado", "aba convites", "status convite"],
    relatedSlugs: ["como-saber-se-usuario-aceitou-convite", "como-reenviar-um-convite"],
    sortOrder: 13,
  }),
  makeHelpArticle({
    slug: "como-saber-se-usuario-aceitou-convite",
    categorySlug: "organizacoes-usuarios",
    title: "Como saber se o usuário aceitou o convite?",
    quickAnswer:
      "Quando a pessoa aceita o convite, o status do convite muda para aceito na aba 'Convites' e o usuário passa a aparecer ativo na aba 'Membros'.",
    purpose: "Acompanhar se o novo colaborador já concluiu o primeiro acesso.",
    whenToUse: "Após enviar o link de convite para alguém.",
    prerequisites: "Acesso à tela 'Usuários'.",
    steps: [
      "Abra 'Usuários' no menu lateral.",
      "Verifique a aba 'Membros' para confirmar se o nome e e-mail da pessoa já aparecem com status 'Ativo'.",
      "Você também pode conferir na aba 'Convites' ou no card 'Situação dos convites' no Dashboard.",
    ],
    howToVerify:
      "O usuário listado na aba 'Membros' já está apto a utilizar a organização.",
    commonIssues: [
      {
        problem: "O convite continua pendente há vários dias.",
        solution:
          "Confirme com a pessoa se ela recebeu o link e se não esqueceu de concluir o cadastro.",
      },
    ],
    importantTip:
      "Se o prazo de 7 dias estiver acabando, você pode renovar o convite com um clique em 'Reenviar'.",
    keywords: ["aceitou convite", "status convite", "membro ativo"],
    relatedSlugs: ["como-saber-se-o-convite-foi-enviado", "o-que-fazer-quando-o-convite-expirou"],
    sortOrder: 14,
  }),
  makeHelpArticle({
    slug: "o-que-fazer-quando-usuario-nao-recebeu-convite",
    categorySlug: "organizacoes-usuarios",
    title: "O que fazer quando o usuário não recebeu o convite?",
    quickAnswer:
      "Confira se o e-mail foi digitado certo, peça para a pessoa olhar a pasta de spam caso tenha sido enviado por e-mail, ou clique em 'Reenviar' na aba 'Convites' para copiar e enviar o link novamente.",
    purpose: "Resolver rapidamente casos em que o link de acesso não chegou ao destinatário.",
    whenToUse: "Quando o convidado avisar que não encontrou o convite.",
    prerequisites: "Permissão de gerenciar convites.",
    steps: [
      "Acesse 'Usuários' -> aba 'Convites'.",
      "Verifique se o endereço de e-mail está escrito corretamente.",
      "Se o e-mail estiver errado, cancele esse convite e gere um novo com o e-mail certo.",
      "Se o e-mail estiver correto, clique em 'Reenviar' para gerar um novo link válido por 7 dias, copie e envie diretamente para a pessoa.",
    ],
    howToVerify:
      "A pessoa conseguirá abrir o novo link e visualizar a tela de criação de conta.",
    commonIssues: [
      {
        problem: "Enviei o link por e-mail corporativo e foi para o lixo eletrônico.",
        solution:
          "Peça para a pessoa verificar a pasta de Spam ou envie o link por outro canal seguro interno da empresa.",
      },
    ],
    importantTip: "Sempre teste se copiou o endereço completo do link antes de enviar.",
    keywords: ["nao recebeu convite", "spam", "reenviar", "link perdido"],
    relatedSlugs: ["como-reenviar-um-convite", "como-cancelar-um-convite"],
    sortOrder: 15,
  }),
  makeHelpArticle({
    slug: "o-que-fazer-quando-o-convite-expirou",
    categorySlug: "organizacoes-usuarios",
    title: "O que fazer quando o convite expirou?",
    quickAnswer:
      "Acesse 'Usuários' -> aba 'Convites', localize o convite e clique em 'Reenviar' para gerar um novo link com validade renovada de 7 dias.",
    purpose:
      "Evitar ter que preencher tudo de novo quando o prazo de 7 dias terminar.",
    whenToUse: "Quando o usuário tentar abrir o link antigo e aparecer aviso de expiração.",
    prerequisites: "Permissão de gerenciar convites.",
    steps: [
      "Vá em 'Usuários' no menu lateral e abra a aba 'Convites'.",
      "Encontre o convite da pessoa na listagem.",
      "Clique no botão 'Reenviar'.",
      "Copie o novo link gerado e envie para a pessoa.",
    ],
    howToVerify:
      "O sistema exibirá a mensagem de que o convite foi renovado com novo token e validade de 7 dias.",
    commonIssues: [
      {
        problem: "O convite já havia sido cancelado antes.",
        solution:
          "Convites cancelados não podem ser reenviados; basta clicar em 'Convidar usuário' e criar um novo.",
      },
    ],
    importantTip:
      "Ao reenviar, o link antigo deixa de valer automaticamente por segurança.",
    keywords: ["convite expirou", "expirado", "renovar convite", "7 dias"],
    relatedSlugs: ["como-reenviar-um-convite", "como-convidar-uma-pessoa-tutorial"],
    sortOrder: 16,
  }),
  makeHelpArticle({
    slug: "como-reenviar-um-convite",
    categorySlug: "organizacoes-usuarios",
    title: "Como reenviar um convite?",
    quickAnswer:
      "Na tela 'Usuários', abra a aba 'Convites', encontre o convite desejado e clique em 'Reenviar'. Um novo link válido por 7 dias será gerado para você copiar.",
    purpose: "Renovar o prazo de um convite pendente ou recuperar o link para envio.",
    whenToUse: "Quando o link expirou ou o usuário perdeu o endereço enviado.",
    prerequisites: "Ter permissão para gerenciar convites.",
    steps: [
      "Acesse 'Usuários' no menu lateral.",
      "Clique na aba 'Convites'.",
      "Na linha do convidado, clique em 'Reenviar'.",
      "Copie o novo link exibido e encaminhe para a pessoa.",
    ],
    howToVerify:
      "Uma notificação na tela confirmará a renovação do convite com novo prazo de 7 dias.",
    commonIssues: [
      {
        problem: "Não vejo o botão 'Reenviar'.",
        solution:
          "Confira se o convite ainda está pendente/expirado e se você tem perfil de Administrador ou Proprietário.",
      },
    ],
    importantTip: "Envie sempre o link mais recente gerado após clicar em 'Reenviar'.",
    keywords: ["reenviar convite", "novo link", "renovar"],
    relatedSlugs: ["o-que-fazer-quando-o-convite-expirou", "como-cancelar-um-convite"],
    sortOrder: 17,
  }),
  makeHelpArticle({
    slug: "como-cancelar-um-convite",
    categorySlug: "organizacoes-usuarios",
    title: "Como cancelar um convite?",
    quickAnswer:
      "Acesse 'Usuários' -> aba 'Convites', localize o convite pendente e clique em 'Cancelar convite'. O link deixará de funcionar imediatamente.",
    purpose:
      "Impedir o acesso caso um convite tenha sido criado para o e-mail errado ou a pessoa não vá mais entrar na equipe.",
    whenToUse: "Quando um convite pendente não for mais necessário.",
    prerequisites: "Perfil de Proprietário ou Administrador.",
    steps: [
      "Entre em 'Usuários' pelo menu lateral.",
      "Clique na aba 'Convites'.",
      "Localize o convite desejado e clique em 'Cancelar convite'.",
      "Confirme a operação se solicitado.",
    ],
    howToVerify:
      "O convite passará a aparecer como revogado/cancelado e não contará mais como pendente.",
    commonIssues: [
      {
        problem: "Cancelei sem querer o convite certo.",
        solution:
          "Não há problema: basta clicar em 'Convidar usuário' e gerar um novo convite para o mesmo e-mail.",
      },
    ],
    importantTip: "Revise sempre os convites pendentes antigos para manter a segurança em dia.",
    keywords: ["cancelar convite", "revogar convite", "anular"],
    relatedSlugs: ["como-reenviar-um-convite", "como-saber-quem-tem-acesso-a-organizacao"],
    sortOrder: 18,
  }),
  makeHelpArticle({
    slug: "como-consultar-usuarios-vinculados-a-organizacao",
    categorySlug: "organizacoes-usuarios",
    title: "Como consultar os usuários vinculados à organização?",
    quickAnswer:
      "Clique em 'Usuários' no menu lateral e veja a aba 'Membros'. Ali estão todos os participantes da organização ativa, seus papéis e status.",
    purpose: "Saber exatamente quem faz parte da empresa na plataforma.",
    whenToUse: "Para conferir permissões, buscar um colega ou revisar acessos.",
    prerequisites: "Ter permissão de leitura de membros (`members:read`).",
    steps: [
      "Confirme na barra superior se a organização desejada está selecionada.",
      "No menu lateral, clique em 'Usuários'.",
      "Na aba 'Membros', consulte a lista de pessoas, seus e-mails, papéis e situação (Ativo ou Suspenso).",
    ],
    howToVerify:
      "A lista exibirá todos os membros vinculados à organização ativa.",
    commonIssues: [
      {
        problem: "Um colega aceitou o convite, mas não aparece aqui.",
        solution:
          "Verifique se você está olhando na organização correta pelo seletor da barra superior.",
      },
    ],
    importantTip:
      "Você pode clicar em um usuário para ver detalhes do vínculo dele na organização.",
    keywords: ["consultar usuarios", "membros", "lista de usuarios", "quem tem acesso"],
    relatedSlugs: ["como-saber-quem-tem-acesso-a-organizacao", "como-alterar-o-perfil-de-um-usuario"],
    sortOrder: 19,
  }),
  makeHelpArticle({
    slug: "como-alterar-o-perfil-de-um-usuario",
    categorySlug: "organizacoes-usuarios",
    title: "Como alterar o perfil de um usuário?",
    quickAnswer:
      "Na tela 'Usuários' (aba 'Membros'), localize a pessoa, escolha o novo papel (função) no seletor ou botão de alteração de função e confirme.",
    purpose:
      "Dar mais permissões a quem foi promovido ou reduzir permissões quando a função da pessoa mudar.",
    whenToUse: "Quando um usuário mudar de responsabilidade dentro da empresa.",
    prerequisites:
      "Ter papel de Proprietário ou Administrador com permissão para gerenciar membros.",
    steps: [
      "Acesse 'Usuários' no menu lateral.",
      "Na aba 'Membros', encontre o usuário desejado.",
      "Use a opção 'Alterar função' para selecionar o novo perfil (Visualizador, Analista, Técnico, Gerente ou Administrador).",
      "Confirme a alteração.",
    ],
    howToVerify:
      "O novo papel aparecerá imediatamente na linha do usuário e passará a valer no próximo carregamento de página dele.",
    commonIssues: [
      {
        problem: "Não consigo alterar o papel de outro Proprietário.",
        solution:
          "Por segurança, existem proteções que impedem alterar ou remover o último Proprietário ou papéis acima do seu.",
      },
    ],
    importantTip:
      "Toda alteração de perfil fica registrada na trilha de auditoria para segurança.",
    keywords: ["alterar perfil", "mudar papel", "alterar funcao", "permissoes usuario"],
    relatedSlugs: ["como-escolher-o-perfil-de-acesso-do-usuario", "qual-a-diferenca-entre-proprietario-administrador-e-tecnico"],
    sortOrder: 20,
  }),
  makeHelpArticle({
    slug: "como-suspender-o-acesso-de-um-usuario",
    categorySlug: "organizacoes-usuarios",
    title: "Como suspender o acesso de um usuário?",
    quickAnswer:
      "Em 'Usuários' -> aba 'Membros', clique na opção 'Suspender' ao lado do usuário. Ele perderá acesso à organização imediatamente, mas seu histórico será preservado.",
    purpose:
      "Bloquear temporariamente o acesso durante férias longas, afastamentos ou desligamentos sem apagar registros antigos.",
    whenToUse: "Quando alguém precisar ficar temporariamente sem acesso à organização.",
    prerequisites: "Perfil de Proprietário ou Administrador.",
    steps: [
      "Abra 'Usuários' no menu lateral.",
      "Na aba 'Membros', localize a pessoa que deseja suspender.",
      "Clique em 'Suspender' e confirme.",
    ],
    howToVerify:
      "O status do usuário mudará de 'Ativo' para 'Suspenso' na tabela de membros.",
    commonIssues: [
      {
        problem: "O botão 'Suspender' está bloqueado para meu próprio usuário.",
        solution:
          "Por segurança, você não pode suspender a si mesmo nem deixar a organização sem Proprietário ativo.",
      },
    ],
    importantTip:
      "Suspender é reversível: se a pessoa voltar, basta clicar em 'Reativar'.",
    keywords: ["suspender usuario", "bloquear acesso", "desativar membro"],
    relatedSlugs: ["como-reativar-um-usuario", "como-remover-vinculo-de-um-usuario"],
    sortOrder: 21,
  }),
  makeHelpArticle({
    slug: "como-reativar-um-usuario",
    categorySlug: "organizacoes-usuarios",
    title: "Como reativar um usuário?",
    quickAnswer:
      "Na tela 'Usuários' -> aba 'Membros', encontre o usuário com status 'Suspenso' e clique em 'Reativar'.",
    purpose:
      "Devolver o acesso de um membro que estava suspenso mantendo todo o histórico e papel anterior.",
    whenToUse: "Quando um colaborador retornar de afastamento ou suspensão.",
    prerequisites: "Perfil de Proprietário ou Administrador.",
    steps: [
      "Acesse 'Usuários' no menu lateral.",
      "Localize o usuário suspenso na aba 'Membros'.",
      "Clique em 'Reativar' e confirme.",
    ],
    howToVerify:
      "O status do usuário voltará para 'Ativo' e ele já poderá entrar novamente na organização.",
    commonIssues: [
      {
        problem: "O usuário foi removido da organização em vez de suspenso.",
        solution:
          "Se o vínculo foi removido, será necessário enviar um novo convite em 'Convidar usuário'.",
      },
    ],
    importantTip:
      "Ao reativar, confira se o papel do usuário continua adequado à função atual dele.",
    keywords: ["reativar usuario", "liberar acesso", "usuario suspenso"],
    relatedSlugs: ["como-suspender-o-acesso-de-um-usuario", "como-consultar-usuarios-vinculados-a-organizacao"],
    sortOrder: 22,
  }),
  makeHelpArticle({
    slug: "como-remover-vinculo-de-um-usuario",
    categorySlug: "organizacoes-usuarios",
    title: "Como remover o vínculo de um usuário com uma organização?",
    quickAnswer:
      "Sim, essa operação está disponível em 'Usuários' -> aba 'Membros' usando a opção 'Remover vínculo'. Isso retira o usuário da organização sem apagar a conta global dele.",
    purpose:
      "Desvincular definitivamente uma pessoa que não faz mais parte daquela empresa.",
    whenToUse: "Quando o usuário deixou a empresa ou não deve mais acessar aquela organização.",
    prerequisites: "Perfil de Proprietário ou Administrador.",
    steps: [
      "Acesse 'Usuários' no menu lateral.",
      "Na aba 'Membros', encontre o usuário.",
      "Clique em 'Remover vínculo' e confirme a ação.",
    ],
    howToVerify:
      "O usuário deixará de aparecer na lista de membros da organização.",
    commonIssues: [
      {
        problem: "A pessoa pertence a outra empresa também; ela perderá acesso lá?",
        solution:
          "Não. A remoção afeta apenas o vínculo com a organização ativa no momento, preservando a identidade global da pessoa em outras organizações.",
      },
    ],
    importantTip:
      "Se houver dúvida se a pessoa pode voltar em breve, prefira 'Suspender' em vez de 'Remover vínculo'.",
    keywords: ["remover vinculo", "excluir usuario", "desvincular", "remover membro"],
    relatedSlugs: ["como-suspender-o-acesso-de-um-usuario", "um-usuario-pode-pertencer-a-mais-de-uma-organizacao"],
    sortOrder: 23,
  }),
  makeHelpArticle({
    slug: "um-usuario-pode-pertencer-a-mais-de-uma-organizacao",
    categorySlug: "organizacoes-usuarios",
    title: "Um usuário pode pertencer a mais de uma organização?",
    quickAnswer:
      "Sim. Uma mesma conta pode participar de várias organizações diferentes e até ter papéis distintos em cada uma (por exemplo, Administrador em uma e Técnico em outra).",
    purpose:
      "Permitir que consultores, gestores de grupo ou equipes compartilhadas trabalhem em várias empresas sem precisar criar várias senhas.",
    whenToUse: "Quando uma pessoa atende mais de uma organização na plataforma.",
    prerequisites: "Receber um convite para cada organização que for acessar.",
    steps: [
      "Aceite o convite de cada organização usando a mesma conta (mesmo e-mail).",
      "Depois de logado, clique no seletor com o nome da organização na barra superior.",
      "Escolha em qual empresa deseja trabalhar naquele momento.",
    ],
    howToVerify:
      "Todas as organizações às quais você pertence aparecem na lista 'Organizações autorizadas' na barra superior.",
    commonIssues: [
      {
        problem: "Troquei de organização e meus chamados sumiram.",
        solution:
          "Eles não sumiram: cada organização exibe apenas os seus próprios registros. Basta selecionar a organização anterior no topo.",
      },
    ],
    importantTip:
      "Sempre confira o nome da organização no topo da tela antes de registrar qualquer dado.",
    keywords: ["varias organizacoes", "mais de uma empresa", "trocar organizacao", "multiplos vinculos"],
    relatedSlugs: ["como-saber-qual-organizacao-estou-acessando", "o-que-e-uma-organizacao-no-pandora"],
    sortOrder: 24,
  }),
  makeHelpArticle({
    slug: "como-saber-quem-tem-acesso-a-organizacao",
    categorySlug: "organizacoes-usuarios",
    title: "Como saber quem tem acesso à minha organização?",
    quickAnswer:
      "Consulte a aba 'Membros' na tela 'Usuários' para ver todos os usuários ativos e suspensos, e a aba 'Convites' para ver convites pendentes.",
    purpose: "Fazer revisões periódicas de segurança e controle de acessos.",
    whenToUse: "Periodicamente ou sempre que houver mudanças na equipe.",
    prerequisites: "Permissão para visualizar membros (`members:read`).",
    steps: [
      "Clique em 'Usuários' no menu lateral.",
      "Revise todos os nomes e papéis na aba 'Membros'.",
      "Clique na aba 'Convites' para conferir se há convites antigos ainda abertos.",
      "Você também pode acompanhar o resumo na tela 'Visão geral' (Dashboard) no gráfico 'Distribuição de usuários por papel'.",
    ],
    howToVerify:
      "A lista mostrará exatamente quem está ativo, quem está suspenso e quais convites aguardam aceite.",
    commonIssues: [
      {
        problem: "Encontrei um ex-colaborador ainda ativo.",
        solution:
          "Peça imediatamente a um Administrador ou Proprietário para suspender ou remover o vínculo dessa pessoa.",
      },
    ],
    importantTip:
      "Faça uma revisão da lista de membros pelo menos uma vez por mês.",
    keywords: ["quem tem acesso", "revisao acesso", "membros ativos", "seguranca"],
    relatedSlugs: ["como-consultar-usuarios-vinculados-a-organizacao", "como-proteger-dados-da-organizacao"],
    sortOrder: 25,
  }),
  makeHelpArticle({
    slug: "como-proteger-dados-da-organizacao",
    categorySlug: "organizacoes-usuarios",
    title: "Como proteger os dados da minha organização?",
    quickAnswer:
      "Revise os acessos em 'Usuários', dê a cada pessoa apenas o perfil mínimo necessário, cancele convites não usados, proteja códigos de ativação de agentes e acompanhe a trilha de auditoria.",
    purpose: "Evitar vazamentos, acessos indevidos e alterações acidentais.",
    whenToUse: "Como rotina contínua de boas práticas na empresa.",
    prerequisites: "Envolvimento dos administradores e conscientização de todos os usuários.",
    steps: [
      "Atribua papéis com menor privilégio possível (use 'Visualizador' ou 'Analista' quando a pessoa não precisar editar).",
      "Suspenda ou remova ex-colaboradores no mesmo dia do desligamento.",
      "Cancele convites pendentes que não serão mais utilizados.",
      "Não compartilhe senhas nem códigos de ativação do Agente de Inventário.",
      "Acompanhe eventos relevantes em 'Configurações' -> aba 'Segurança & Auditoria'.",
    ],
    howToVerify:
      "A organização manterá apenas usuários ativos autorizados e registros auditáveis de todas as ações.",
    commonIssues: [
      {
        problem: "Um código de ativação de agente foi exposto.",
        solution:
          "Revogue o token ou agente afetado na tela 'Agente de Inventário' e gere um novo.",
      },
    ],
    importantTip:
      "Segurança depende tanto da tecnologia da plataforma quanto do cuidado diário de cada usuário.",
    keywords: ["proteger dados", "seguranca organizacao", "boas praticas", "auditoria"],
    relatedSlugs: ["como-saber-quem-tem-acesso-a-organizacao", "como-proteger-minha-conta"],
    sortOrder: 26,
  }),

  // =========================================================================
  // 5.3 DASHBOARD (10 artigos)
  // =========================================================================
  makeHelpArticle({
    slug: "o-que-e-o-dashboard",
    categorySlug: "dashboard",
    title: "O que é o Dashboard?",
    quickAnswer:
      "O Dashboard (chamado 'Visão geral' no menu) é a tela inicial do Pandora Enterprise, onde você vê um resumo da organização ativa, seus usuários, convites e atividades recentes.",
    purpose:
      "Dar uma visão rápida e consolidada de como está a governança e a atividade da sua empresa logo ao entrar.",
    whenToUse: "Logo após o login ou sempre que trocar de organização.",
    prerequisites: "Estar logado em uma organização ativa.",
    steps: [
      "Clique em 'Visão geral' no topo do menu lateral esquerdo.",
      "Veja o banner azul com o nome da organização ativa, seu papel e os botões 'Ver organização' e 'Usuários e convites'.",
      "Abaixo do banner, consulte os cartões de indicadores e gráficos.",
    ],
    howToVerify:
      "Todos os números exibidos correspondem aos dados da organização selecionada na barra superior.",
    commonIssues: [
      {
        problem: "Não vejo gráficos de incidentes ou computadores nesta tela.",
        solution:
          "Na versão atual, a tela 'Visão geral' mostra indicadores de organização, usuários, convites e auditoria. Os indicadores de Incidentes, Ativos, CMDB e Softwares ficam dentro de cada módulo no menu lateral.",
      },
    ],
    importantTip:
      "Use os botões de ação rápida do Dashboard para ir direto para 'Usuários' ou 'Organizações'.",
    keywords: ["dashboard", "visao geral", "tela inicial", "painel"],
    relatedSlugs: ["para-que-servem-os-indicadores", "como-interpretar-os-numeros-apresentados"],
    sortOrder: 1,
  }),
  makeHelpArticle({
    slug: "para-que-servem-os-indicadores",
    categorySlug: "dashboard",
    title: "Para que servem os indicadores?",
    quickAnswer:
      "Os indicadores resumem em poucos números o tamanho da equipe, quantas pessoas estão ativas, quantos convites aguardam resposta e se a organização está ativa.",
    purpose:
      "Permitir que gestores e usuários identifiquem rapidamente pendências sem precisar abrir várias listas.",
    whenToUse: "No acompanhamento diário da organização.",
    prerequisites: "Acesso ao Dashboard ('Visão geral').",
    steps: [
      "Observe os 4 cartões principais no topo do Dashboard.",
      "Para detalhes de equipamentos, incidentes, problemas ou mudanças, abra os respectivos módulos no menu lateral, pois cada módulo possui seus próprios indicadores.",
    ],
    howToVerify:
      "Os cartões mostram números atualizados junto com uma breve explicação abaixo de cada valor.",
    commonIssues: [
      {
        problem: "Um cartão aparece com texto diferente para meu colega.",
        solution:
          "Quem não tem permissão para gerenciar convites vê o cartão 'Seu papel' em vez de 'Convites pendentes'.",
      },
    ],
    importantTip:
      "Indicadores são resumos visuais: sempre que quiser ver a lista completa, acesse o módulo correspondente.",
    keywords: ["indicadores", "kpi", "numeros", "cartoes"],
    relatedSlugs: ["o-que-significa-cada-cartao-de-informacao", "como-identificar-incidentes-pendentes"],
    sortOrder: 2,
  }),
  makeHelpArticle({
    slug: "como-interpretar-os-numeros-apresentados",
    categorySlug: "dashboard",
    title: "Como interpretar os números apresentados?",
    quickAnswer:
      "Cada cartão exibe um número principal em destaque e uma legenda explicativa logo abaixo (como percentual de ativos ou histórico de convites aceitos).",
    purpose: "Evitar dúvidas na leitura dos números e percentuais exibidos na tela.",
    whenToUse: "Ao analisar os cartões do Dashboard.",
    prerequisites: "Estar na tela 'Visão geral'.",
    steps: [
      "Leia o título pequeno em maiúsculas no topo do cartão (por exemplo: 'USUÁRIOS ATIVOS').",
      "Veja o número grande logo abaixo.",
      "Leia a frase de apoio na base do cartão para entender o contexto (como '100% do total vinculado').",
    ],
    howToVerify:
      "Os números do Dashboard batem exatamente com as listas da tela 'Usuários'.",
    commonIssues: [
      {
        problem: "O número de usuários vinculados é maior que o de usuários ativos.",
        solution:
          "Isso indica que existem usuários suspensos vinculados à organização.",
      },
    ],
    importantTip:
      "Sempre confira a legenda abaixo do número para saber se ele conta apenas ativos ou o total.",
    keywords: ["interpretar numeros", "percentual", "leitura indicadores"],
    relatedSlugs: ["o-que-significa-cada-cartao-de-informacao", "por-que-os-numeros-podem-mudar"],
    sortOrder: 3,
  }),
  makeHelpArticle({
    slug: "o-que-significa-cada-cartao-de-informacao",
    categorySlug: "dashboard",
    title: "O que significa cada cartão de informação?",
    quickAnswer:
      "Os quatro cartões principais mostram: Usuários vinculados (total na empresa), Usuários ativos (podem entrar agora), Convites pendentes (ou Seu papel, conforme permissão) e Situação da organização (Ativa, Suspensa ou Inativa).",
    purpose: "Explicar exatamente o que cada bloco da tela Visão geral representa.",
    whenToUse: "Ao consultar o Dashboard pela primeira vez.",
    prerequisites: "Estar logado no Dashboard.",
    steps: [
      "Usuários vinculados: total de membros ligados à organização (ativos e suspensos).",
      "Usuários ativos: quantos desses membros estão liberados para acessar o sistema.",
      "Convites pendentes: quantos convites ainda aguardam aceite (para quem não gerencia convites, exibe seu próprio papel).",
      "Situação da organização: indica se a empresa está Ativa e mostra a data de criação.",
    ],
    howToVerify:
      "Passe os olhos pelos 4 cartões logo abaixo do banner azul.",
    commonIssues: [
      {
        problem: "A situação aparece como 'Suspensa'.",
        solution:
          "Entre em contato com a administração global da plataforma para verificar o status da organização.",
      },
    ],
    importantTip:
      "Abaixo dos cartões ficam os painéis de Distribuição por papel, Situação dos convites, Atividade de auditoria e Ações rápidas.",
    keywords: ["cartao de informacao", "cards dashboard", "usuarios vinculados", "situacao"],
    relatedSlugs: ["como-interpretar-graficos", "como-consultar-os-indicadores-da-organizacao"],
    sortOrder: 4,
  }),
  makeHelpArticle({
    slug: "como-consultar-os-indicadores-da-organizacao",
    categorySlug: "dashboard",
    title: "Como consultar os indicadores da organização?",
    quickAnswer:
      "Selecione a organização desejada na barra superior e acesse 'Visão geral' para ver os dados de usuários e convites, ou abra 'Relatórios' e os demais módulos para ver indicadores operacionais.",
    purpose:
      "Encontrar rapidamente os números certos da empresa certa.",
    whenToUse: "Quando quiser acompanhar a evolução da organização.",
    prerequisites: "Estar conectado e com a organização correta selecionada.",
    steps: [
      "Confirme o nome da organização no seletor da barra superior.",
      "Clique em 'Visão geral' no menu lateral para ver os indicadores gerais.",
      "Para indicadores de equipamentos, incidentes, problemas, mudanças ou softwares, clique no respectivo módulo ou acesse 'Relatórios' -> 'Visão Executiva'.",
    ],
    howToVerify:
      "Os gráficos e cartões atualizarão automaticamente conforme a organização selecionada.",
    commonIssues: [
      {
        problem: "Preciso de indicadores consolidados de TI.",
        solution:
          "Acesse 'Relatórios' no menu lateral e abra a aba 'Visão Executiva'.",
      },
    ],
    importantTip:
      "Você pode navegar diretamente dos resumos do Dashboard para 'Organizações' e 'Usuários' pelos botões de ação rápida.",
    keywords: ["indicadores da organizacao", "consultar dashboard", "visao executiva"],
    relatedSlugs: ["o-que-e-o-dashboard", "como-acompanhar-a-situacao-dos-ativos"],
    sortOrder: 5,
  }),
  makeHelpArticle({
    slug: "como-identificar-incidentes-pendentes",
    categorySlug: "dashboard",
    title: "Como identificar incidentes pendentes?",
    quickAnswer:
      "No menu lateral, clique em 'Incidentes'. Na tela do módulo, você verá os indicadores de chamados abertos, em atendimento e em risco de SLA, além da lista filtrável.",
    purpose:
      "Esclarecer que os incidentes pendentes ficam no módulo 'Incidentes' (e também podem ser vistos em 'Relatórios'), e não nos cartões da tela 'Visão geral'.",
    whenToUse: "Quando quiser saber quantos e quais chamados ainda precisam de atendimento.",
    prerequisites: "Ter permissão de leitura em Incidentes.",
    steps: [
      "No menu lateral esquerdo, clique em 'Incidentes'.",
      "Observe os cartões no topo da tela de Incidentes com o total em aberto, em andamento e prazos (SLA).",
      "Use os filtros de status para listar apenas os incidentes abertos ou em atendimento.",
    ],
    howToVerify:
      "A tabela exibirá todos os chamados pendentes com código, título, prioridade e responsável.",
    commonIssues: [
      {
        problem: "Procurei incidentes na tela 'Visão geral' e não encontrei.",
        solution:
          "A tela 'Visão geral' exibe apenas governança de organização e usuários. Use o menu 'Incidentes' para ver chamados.",
      },
    ],
    importantTip:
      "Você também pode perguntar ao Assistente de IA: 'Quais incidentes estão abertos?'.",
    keywords: ["incidentes pendentes", "chamados abertos", "dashboard incidentes"],
    relatedSlugs: ["como-consultar-incidentes-em-aberto", "o-que-e-o-dashboard"],
    sortOrder: 6,
  }),
  makeHelpArticle({
    slug: "como-acompanhar-a-situacao-dos-ativos",
    categorySlug: "dashboard",
    title: "Como acompanhar a situação dos ativos?",
    quickAnswer:
      "Clique em 'Ativos' no menu lateral para ver o painel próprio do módulo com totais por situação (em uso, em estoque, em manutenção, desativado) e garantias.",
    purpose:
      "Mostrar onde ficam os indicadores de equipamentos da empresa.",
    whenToUse: "Para saber quantos equipamentos estão disponíveis, em manutenção ou com garantia vencendo.",
    prerequisites: "Permissão de leitura em Ativos.",
    steps: [
      "No menu lateral, clique em 'Ativos'.",
      "Confira o painel de resumo no topo da página.",
      "Use os filtros da listagem para ver apenas ativos em manutenção ou sem responsável.",
    ],
    howToVerify:
      "Os cartões do módulo Ativos mostrarão as quantidades atualizadas da organização.",
    commonIssues: [
      {
        problem: "Um equipamento não aparece na conta.",
        solution:
          "Verifique se ele foi cadastrado em 'Ativos' ou apenas na 'CMDB'.",
      },
    ],
    importantTip:
      "Você também pode consultar gráficos consolidados de ativos em 'Relatórios' -> 'Por Módulo'.",
    keywords: ["situacao dos ativos", "painel ativos", "indicadores equipamentos"],
    relatedSlugs: ["o-que-e-gestao-de-ativos", "como-consultar-dados-de-ativos"],
    sortOrder: 7,
  }),
  makeHelpArticle({
    slug: "como-interpretar-graficos",
    categorySlug: "dashboard",
    title: "Como interpretar gráficos?",
    quickAnswer:
      "Os gráficos usam barras ou proporções para mostrar como um total está dividido — por exemplo, quantos usuários são Proprietários, Administradores ou Técnicos.",
    purpose:
      "Ajudar pessoas sem experiência técnica a ler os gráficos da plataforma com facilidade.",
    whenToUse: "Ao olhar os painéis visuais do Dashboard ou da tela de Relatórios.",
    prerequisites: "Nenhum.",
    steps: [
      "Leia o título do gráfico para saber o que ele está medindo (ex: 'Distribuição de usuários por papel').",
      "Observe as cores e legendas para identificar cada categoria.",
      "Compare o tamanho das barras e os números ou percentuais exibidos ao lado.",
    ],
    howToVerify:
      "A soma das partes mostradas no gráfico corresponde ao total indicado no cabeçalho do painel.",
    commonIssues: [
      {
        problem: "Um gráfico aparece vazio.",
        solution:
          "Isso significa que ainda não existem registros cadastrados naquela categoria para a organização ativa.",
      },
    ],
    importantTip:
      "Em caso de dúvida sobre um número no gráfico, abra a lista de origem (como 'Usuários' ou o módulo correspondente) para conferir item por item.",
    keywords: ["interpretar graficos", "barras", "distribuicao", "leitura visual"],
    relatedSlugs: ["como-interpretar-os-numeros-apresentados", "como-interpretar-graficos-relatorios"],
    sortOrder: 8,
  }),
  makeHelpArticle({
    slug: "por-que-os-numeros-podem-mudar",
    categorySlug: "dashboard",
    title: "Por que os números podem mudar?",
    quickAnswer:
      "Os indicadores refletem o banco de dados em tempo real. Sempre que alguém convida um usuário, altera um status, cadastra um ativo ou fecha um incidente, os números mudam.",
    purpose: "Explicar que variações nos números são normais e mostram a operação acontecendo.",
    whenToUse: "Quando você notar um valor diferente do dia anterior.",
    prerequisites: "Nenhum.",
    steps: [
      "Verifique se outra pessoa da equipe fez novos cadastros ou alterações.",
      "Confira se você não trocou de organização na barra superior.",
      "Consulte os registros recentes na área de Auditoria ou no próprio módulo para entender o que mudou.",
    ],
    howToVerify:
      "Ao recarregar a página, o sistema sempre busca os números mais recentes do servidor.",
    commonIssues: [
      {
        problem: "Os números mudaram drasticamente de uma hora para outra.",
        solution:
          "Confirme no seletor da barra superior se você não mudou para outra organização.",
      },
    ],
    importantTip:
      "Para guardar uma foto dos números de um determinado momento, use a exportação CSV em 'Relatórios'.",
    keywords: ["numeros mudam", "atualizacao", "tempo real", "variacao"],
    relatedSlugs: ["o-que-fazer-quando-um-indicador-parece-incorreto", "como-saber-qual-organizacao-estou-acessando"],
    sortOrder: 9,
  }),
  makeHelpArticle({
    slug: "o-que-fazer-quando-um-indicador-parece-incorreto",
    categorySlug: "dashboard",
    title: "O que fazer quando um indicador parece incorreto?",
    quickAnswer:
      "Confirme se está na organização certa, recarregue a página e abra a lista de origem (por exemplo, 'Usuários', 'Ativos' ou 'Incidentes') para conferir os registros reais.",
    purpose: "Ajudar você a validar informações antes de tomar decisões.",
    whenToUse: "Quando um número no painel parecer menor ou maior do que o esperado.",
    prerequisites: "Acesso ao módulo de origem do indicador.",
    steps: [
      "Confira o nome da organização ativa na barra superior.",
      "Recarregue a página no navegador para garantir dados atualizados.",
      "Clique no módulo correspondente (como 'Usuários' ou 'Ativos') para ver a lista detalhada.",
      "Verifique se há itens em rascunho, suspensos, arquivados ou com filtros aplicados.",
    ],
    howToVerify:
      "Contando os itens na lista de origem com os mesmos critérios, o valor deverá coincidir.",
    commonIssues: [
      {
        problem: "Mesmo conferindo tudo, o valor continua estranho.",
        solution:
          "Registre um print da tela e avise o administrador da organização para verificação.",
      },
    ],
    importantTip:
      "Lembre-se de que itens arquivados ou suspensos podem ser excluídos das contagens de itens ativos.",
    keywords: ["indicador incorreto", "erro numero", "conferir dados"],
    relatedSlugs: ["por-que-os-numeros-podem-mudar", "como-entrar-em-contato-com-administrador"],
    sortOrder: 10,
  }),
];
