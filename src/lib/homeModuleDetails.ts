import type { homeCommercialModules } from "./homeCommercialNarrative";

type ModuleId = (typeof homeCommercialModules)[number]["id"];

export type HomeModuleDetail = {
  /** One sentence: what the module is, in plain terms. */
  what: string;
  /** What the person actually does inside the module. */
  features: readonly { title: string; text: string }[];
  /** Other modules it hands context to. */
  connects: readonly string[];
};

/**
 * Precise, per-module explanation shown in the home "módulo a módulo"
 * section. Grounded on what the product actually ships; no client data.
 */
export const homeModuleDetails: Record<ModuleId, HomeModuleDetail> = {
  fluxos: {
    what: "Todas as suas obras em uma tela só. Você vê em que etapa cada OS está, descobre onde a operação travou e sabe qual é o próximo passo, e quem precisa dar.",
    features: [
      { title: "Grade por grupos de colunas", text: "Identificação, obra, estágios e financeiro em grupos que você liga e desliga." },
      { title: "Estágios e marcos", text: "Cada OS avança por etapas com data, responsável e histórico de movimentação." },
      { title: "Medições e notas fiscais", text: "Medição, nota emitida, valor a faturar e a receber dentro da própria OS." },
      { title: "Ações em lote", text: "Mover etapa, editar colunas e imprimir várias OS de uma vez." },
    ],
    connects: ["Projetos e Tarefas", "Financeiro", "Chat"],
  },
  projects: {
    what: "Cada obra com a sua ficha (cliente, orçamento, cronograma e custos) e as tarefas que fazem ela andar.",
    features: [
      { title: "Ficha da obra", text: "Cliente, pessoas envolvidas, situação e resumo em um só lugar." },
      { title: "Orçamento e cronograma", text: "Planilha orçamentária, BDI e cronograma físico-financeiro da obra." },
      { title: "Tarefas em várias visões", text: "Lista, kanban, calendário e Gantt, com “Minhas tarefas” para cada pessoa." },
      { title: "Relatório diário", text: "Frentes de serviço, horas e fotos do dia registradas na obra." },
    ],
    connects: ["FluxOS", "Equipe e Tempo", "Recursos"],
  },
  finance: {
    what: "Contas a pagar e a receber, fluxo de caixa e conciliação bancária, sempre com a obra de origem de cada lançamento.",
    features: [
      { title: "Fluxo de caixa", text: "Entradas e saídas por mês, com o previsto e o realizado." },
      { title: "Contas a pagar e a receber", text: "Vencimentos, parcelas e baixas ligados à OS, ao fornecedor ou ao cliente." },
      { title: "Conciliação bancária", text: "Importação do extrato e regras que sugerem o lançamento certo." },
      { title: "Resultado de obra", text: "Receita, custo e resultado de cada obra, mês a mês." },
    ],
    connects: ["Solicitações", "Cotações", "FluxOS"],
  },
  quotes: {
    what: "O mapa de cotação: as propostas de cada fornecedor para os mesmos itens, comparadas lado a lado até virar pedido.",
    features: [
      { title: "Mapa de cotação", text: "Itens nas linhas, fornecedores nas colunas: preço, prazo e condição comparáveis." },
      { title: "Propostas e negociação", text: "Cada proposta registrada, com o histórico de revisões do fornecedor." },
      { title: "Aprovação da escolha", text: "A decisão passa pela alçada antes de virar pedido." },
      { title: "Pedido de compra", text: "O pedido nasce da cotação aprovada e segue até a entrega." },
    ],
    connects: ["Solicitações", "Financeiro", "Projetos e Tarefas"],
  },
  requests: {
    what: "O caminho de um pedido de gasto: quem pede, por quê, para qual obra e quem precisa aprovar.",
    features: [
      { title: "Solicitação com contexto", text: "Motivo, obra, valor e anexos já na abertura do pedido." },
      { title: "Alçadas de aprovação", text: "Regras por valor e tipo definem quem aprova e em que ordem." },
      { title: "Decisão registrada", text: "Aprovar, recusar ou pedir ajuste, com comentário e data." },
      { title: "Do aprovado ao pago", text: "Pagamento e lotes de pagamento a partir da solicitação aprovada." },
    ],
    connects: ["Financeiro", "Cotações", "Chat"],
  },
  chat: {
    what: "As conversas da equipe dentro do sistema, ligadas à OS, à tarefa ou à obra de que estão falando.",
    features: [
      { title: "Conversas e grupos", text: "Mensagens diretas e grupos por equipe ou por obra." },
      { title: "Contexto vinculado", text: "A conversa aponta para a OS, a tarefa ou o projeto em questão." },
      { title: "Arquivos e anexos", text: "Fotos e documentos enviados ficam junto da conversa." },
      { title: "Leitura e chamadas", text: "Confirmação de leitura e chamada de vídeo a partir do chat." },
    ],
    connects: ["FluxOS", "Projetos e Tarefas", "Recursos"],
  },
  "team-time": {
    what: "O tempo de cada pessoa, apontado na tarefa e na obra em que foi gasto.",
    features: [
      { title: "Cronômetro", text: "Iniciar e parar o tempo direto da tarefa." },
      { title: "Lançamento manual", text: "Horas registradas depois, com data, tarefa e obra." },
      { title: "Apontamentos", text: "Horas por pessoa, período e projeto em uma tabela só." },
      { title: "Leitura do tempo", text: "Onde o tempo da equipe está indo, sem consolidar planilha." },
    ],
    connects: ["Projetos e Tarefas", "FluxOS"],
  },
  resources: {
    what: "Os arquivos da operação (fotos, documentos e evidências de campo) organizados e ligados ao trabalho que os gerou.",
    features: [
      { title: "Pastas e busca", text: "Organização por pasta e busca pelo conteúdo dos arquivos." },
      { title: "Compartilhamento controlado", text: "Links de acesso e pastas bloqueadas quando for preciso." },
      { title: "Comentários no arquivo", text: "Observações direto no documento ou em um trecho da imagem." },
      { title: "Assinatura", text: "Pedido de assinatura de documentos sem sair do sistema." },
    ],
    connects: ["Projetos e Tarefas", "Chat", "FluxOS"],
  },
};
