// Navigation inventory transcribed from v82/index.html. Only existing Next routes are active.
export type V82Link = { label: string; reference: string };
export type V82Group = { title: string; icon: string; links: V82Link[] };
export type V82Card = V82Link & { description: string; icon: string; soon: boolean };

export const v82Targets: Readonly<Record<string, string>> = {
  "index.html": "/",
  "obrigado.html": "/obrigado",
  "func-obras.html": "/funcionalidades/obras",
  "func-fluxos.html": "/funcionalidades/fluxos",
  "func-financeiro.html": "/funcionalidades/financeiro",
  "func-tarefas.html": "/funcionalidades/tarefas",
  "func-arquivos.html": "/funcionalidades/arquivos",
  "func-gestao-de-tempo.html": "/funcionalidades/gestao-de-tempo",
  "func-compras.html": "/funcionalidades/compras",
  "func-solicitacoes-e-aprovacoes.html": "/funcionalidades/solicitacoes-e-aprovacoes",
  "func-chat.html": "/funcionalidades/chat",
  "seg-construtoras.html": "/segmentos/construtoras",
  "ia.html": "/ia",
  "precos.html": "/planos",
  "entrar.html": "/login",
  "sobre.html": "/sobre",
  "privacidade.html": "/privacidade",
  "termos.html": "/termos",
  "#top": "/",
  "#como-funciona": "/como-funciona",
  "#demo": "/demo",
  "index.html#demo": "/contato",
  "#para-quem": "/#para-quem",
  "func-agenda.html": "/funcionalidades/agenda",
  "func-cronograma.html": "/funcionalidades/cronograma",
  "func-despesas.html": "/funcionalidades/despesas",
  "func-diario-de-obra.html": "/funcionalidades/diario-de-obra",
  "func-email.html": "/funcionalidades/email",
  "func-fluxo-de-caixa.html": "/funcionalidades/fluxo-de-caixa",
  "func-fornecedores.html": "/funcionalidades/fornecedores",
  "func-help-desk.html": "/funcionalidades/help-desk",
  "func-medicoes.html": "/funcionalidades/medicoes",
  "func-notas-fiscais.html": "/funcionalidades/notas-fiscais",
  "func-orcamento.html": "/funcionalidades/orcamento",
  "func-overhead.html": "/funcionalidades/overhead",
  "func-prancheta.html": "/funcionalidades/prancheta",
  "func-receitas.html": "/funcionalidades/receitas",
  "func-relatorios.html": "/funcionalidades/relatorios",
  "func-resultado-por-obra.html": "/funcionalidades/resultado-por-obra",
  "func-vitrine-de-obras.html": "/funcionalidades/vitrine-de-obras",
  "seg-empreiteiras.html": "/segmentos/empreiteiras",
  "seg-instalacoes-eletricas-e-hidraulicas.html": "/segmentos/instalacoes-eletricas-e-hidraulicas",
  "seg-manutencao-predial.html": "/segmentos/manutencao-predial",
  "seg-obras-publicas-e-licitacoes.html": "/segmentos/obras-publicas-e-licitacoes",
  "seg-prestadores-de-servicos.html": "/segmentos/prestadores-de-servicos",
  "seg-reforma-e-retrofit.html": "/segmentos/reforma-e-retrofit",
  "parceiros.html": "/parceiros",
  "parceiros.html#indique": "/parceiros#indique",
  "parceiros.html#inscricao": "/parceiros#inscricao",
  "parceiros.html#embaixadores": "/parceiros#embaixadores",
  "parceiros.html#contadores": "/parceiros#contadores",
  "carreiras.html": "/carreiras",
  "blog.html": "/blog",
  "materiais-gratuitos.html": "/materiais-gratuitos",
  "podcast.html": "/podcast",
  "contratar.html": "/checkout"
};
export function resolveV82(reference: string): string | undefined { return Object.hasOwn(v82Targets, reference) ? v82Targets[reference] : undefined; }
export const featureColumns: V82Group[][] = [
  [
    {
      "title": "Gestão de obras",
      "icon": "M3 21h18M5 21V9l7-5 7 5v12M9 21v-6h6v6",
      "links": [
        {
          "label": "Obras e ordens de serviço",
          "reference": "func-obras.html"
        },
        {
          "label": "FluxOs · estágios da obra",
          "reference": "func-fluxos.html"
        },
        {
          "label": "Orçamento da obra",
          "reference": "func-orcamento.html"
        },
        {
          "label": "Cronograma de Gantt",
          "reference": "func-cronograma.html"
        },
        {
          "label": "Curva S",
          "reference": "func-cronograma.html"
        },
        {
          "label": "Calendário da obra",
          "reference": "func-cronograma.html"
        },
        {
          "label": "Medições",
          "reference": "func-medicoes.html"
        },
        {
          "label": "Diário de obra (RDO)",
          "reference": "func-diario-de-obra.html"
        },
        {
          "label": "Aplicativo do canteiro",
          "reference": "func-diario-de-obra.html"
        }
      ]
    }
  ],
  [
    {
      "title": "Financeiro",
      "icon": "M12 3v18M16.5 7.5c0-1.7-2-3-4.5-3s-4.5 1.3-4.5 3 2 2.6 4.5 3 4.5 1.3 4.5 3-2 3-4.5 3-4.5-1.3-4.5-3",
      "links": [
        {
          "label": "Receitas",
          "reference": "func-receitas.html"
        },
        {
          "label": "Despesas",
          "reference": "func-despesas.html"
        },
        {
          "label": "Fluxo de caixa",
          "reference": "func-fluxo-de-caixa.html"
        },
        {
          "label": "Resultado por obra",
          "reference": "func-resultado-por-obra.html"
        },
        {
          "label": "Custos do escritório",
          "reference": "func-overhead.html"
        },
        {
          "label": "Controle de notas fiscais",
          "reference": "func-notas-fiscais.html"
        },
        {
          "label": "Bancos",
          "reference": "func-financeiro.html"
        },
        {
          "label": "Solicitações e aprovações",
          "reference": "func-solicitacoes-e-aprovacoes.html"
        }
      ]
    }
  ],
  [
    {
      "title": "Suprimentos",
      "icon": "M3 7l9-4 9 4-9 4-9-4zM3 7v10l9 4 9-4V7M12 11v10",
      "links": [
        {
          "label": "Solicitações de compra",
          "reference": "func-compras.html"
        },
        {
          "label": "Cotações e mapa comparativo",
          "reference": "func-compras.html"
        },
        {
          "label": "Ordens de compra",
          "reference": "func-compras.html"
        },
        {
          "label": "Fornecedores e contratos",
          "reference": "func-fornecedores.html"
        }
      ]
    }
  ],
  [
    {
      "title": "Gestão e documentos",
      "icon": "M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h6",
      "links": [
        {
          "label": "Tarefas da equipe",
          "reference": "func-tarefas.html"
        },
        {
          "label": "Arquivos da obra",
          "reference": "func-arquivos.html"
        },
        {
          "label": "Relatórios",
          "reference": "func-relatorios.html"
        },
        {
          "label": "Vitrine de Obras",
          "reference": "func-vitrine-de-obras.html"
        }
      ]
    }
  ],
  [
    {
      "title": "Inteligência artificial",
      "icon": "M12 3l1.8 4.7L18.5 9l-4.7 1.8L12 15.5l-1.8-4.7L5.5 9l4.7-1.3zM18 15l.9 2.1L21 18l-2.1.9L18 21l-.9-2.1L15 18l2.1-.9z",
      "links": [
        {
          "label": "Operar o sistema pela IA",
          "reference": "ia.html"
        }
      ]
    },
    {
      "title": "Atendimento",
      "icon": "M4 13v-1a8 8 0 0 1 16 0v1 M4 13h3v6H5a1 1 0 0 1-1-1zM20 13h-3v6h2a1 1 0 0 0 1-1z",
      "links": [
        {
          "label": "Help Desk / Central do Cliente",
          "reference": "func-help-desk.html"
        }
      ]
    }
  ]
];
export const segmentCards: V82Card[] = [
  {
    "label": "Construtoras",
    "reference": "seg-construtoras.html",
    "description": "Várias obras ao mesmo tempo, do orçamento à entrega.",
    "icon": "M4 21V8l8-5 8 5v13M9 21v-5h6v5M8 11h2M14 11h2",
    "soon": false
  },
  {
    "label": "Empreiteiras",
    "reference": "seg-empreiteiras.html",
    "description": "Serviços por empreitada, com custo e prazo de cada um.",
    "icon": "M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.4-.6-.6-2.4z",
    "soon": false
  },
  {
    "label": "Reforma e retrofit",
    "reference": "seg-reforma-e-retrofit.html",
    "description": "Obras curtas, muitas ao mesmo tempo, sem planilha.",
    "icon": "M4 20l7-7M14 4l6 6-8 8-6-6zM16 2l6 6",
    "soon": false
  },
  {
    "label": "Manutenção predial",
    "reference": "seg-manutencao-predial.html",
    "description": "Muitas ordens de serviço, cada uma com seu custo.",
    "icon": "M12 8v4l3 2M21 12a9 9 0 1 1-3-6.7M21 4v4h-4",
    "soon": false
  },
  {
    "label": "Instalações elétricas e hidráulicas",
    "reference": "seg-instalacoes-eletricas-e-hidraulicas.html",
    "description": "Equipes em campo e materiais por obra.",
    "icon": "M13 2L4 14h7l-1 8 9-12h-7z",
    "soon": false
  },
  {
    "label": "Obras públicas e licitações",
    "reference": "seg-obras-publicas-e-licitacoes.html",
    "description": "Medições, empenho e notas de cada contrato.",
    "icon": "M3 21h18M4 10h16M12 3l9 5H3zM6 10v8M10 10v8M14 10v8M18 10v8",
    "soon": false
  },
  {
    "label": "Prestadores de serviços da construção",
    "reference": "seg-prestadores-de-servicos.html",
    "description": "Do pedido do cliente ao recebimento.",
    "icon": "M4 7h16v12H4zM9 7V4h6v3M4 12h16",
    "soon": false
  }
];
export const partnerCards: V82Card[] = [
  {
    "label": "Indique e ganhe",
    "reference": "parceiros.html#indique",
    "description": "Indique o Dr. Tasks para outra empresa e seja recompensado.",
    "icon": "M20 12v8H4v-8M12 22V7M12 7H8a2.5 2.5 0 1 1 0-5c3 0 4 5 4 5zM12 7h4a2.5 2.5 0 1 0 0-5c-3 0-4 5-4 5zM2 7h20v5H2z",
    "soon": false
  },
  {
    "label": "Embaixadores",
    "reference": "parceiros.html#embaixadores",
    "description": "Criadores e profissionais da construção que mostram o sistema.",
    "icon": "M12 15a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM8.5 13.5L7 22l5-3 5 3-1.5-8.5",
    "soon": false
  },
  {
    "label": "Contadores e consultorias",
    "reference": "parceiros.html#contadores",
    "description": "Acompanhe seus clientes da construção em um só lugar.",
    "icon": "M4 4h16v16H4zM8 8h8M8 12h8M8 16h4",
    "soon": true
  }
];
export const footerGroups: { title: string; links: V82Link[] }[] = [
  {
    "title": "Gestão de obras",
    "links": [
      {
        "label": "Obras e ordens de serviço",
        "reference": "func-obras.html"
      },
      {
        "label": "FluxOs",
        "reference": "func-fluxos.html"
      },
      {
        "label": "Orçamento da obra",
        "reference": "func-orcamento.html"
      },
      {
        "label": "Cronograma",
        "reference": "func-cronograma.html"
      },
      {
        "label": "Medições",
        "reference": "func-medicoes.html"
      },
      {
        "label": "Diário de obra (RDO)",
        "reference": "func-diario-de-obra.html"
      },
      {
        "label": "Prancheta",
        "reference": "func-prancheta.html"
      }
    ]
  },
  {
    "title": "Financeiro",
    "links": [
      {
        "label": "Financeiro e bancos",
        "reference": "func-financeiro.html"
      },
      {
        "label": "Receitas",
        "reference": "func-receitas.html"
      },
      {
        "label": "Despesas",
        "reference": "func-despesas.html"
      },
      {
        "label": "Fluxo de caixa",
        "reference": "func-fluxo-de-caixa.html"
      },
      {
        "label": "Resultado por obra",
        "reference": "func-resultado-por-obra.html"
      },
      {
        "label": "Custos do escritório",
        "reference": "func-overhead.html"
      },
      {
        "label": "Notas fiscais",
        "reference": "func-notas-fiscais.html"
      },
      {
        "label": "Solicitações e aprovações",
        "reference": "func-solicitacoes-e-aprovacoes.html"
      },
      {
        "label": "Relatórios",
        "reference": "func-relatorios.html"
      }
    ]
  },
  {
    "title": "Suprimentos e atendimento",
    "links": [
      {
        "label": "Compras e cotações",
        "reference": "func-compras.html"
      },
      {
        "label": "Fornecedores e contratos",
        "reference": "func-fornecedores.html"
      },
      {
        "label": "Help Desk e Central do Cliente",
        "reference": "func-help-desk.html"
      },
      {
        "label": "Vitrine de Obras",
        "reference": "func-vitrine-de-obras.html"
      }
    ]
  },
  {
    "title": "Equipe e documentos",
    "links": [
      {
        "label": "Tarefas",
        "reference": "func-tarefas.html"
      },
      {
        "label": "Gestão de tempo",
        "reference": "func-gestao-de-tempo.html"
      },
      {
        "label": "Agenda",
        "reference": "func-agenda.html"
      },
      {
        "label": "Chat e videochamada",
        "reference": "func-chat.html"
      },
      {
        "label": "E-mail",
        "reference": "func-email.html"
      },
      {
        "label": "Arquivos da obra",
        "reference": "func-arquivos.html"
      }
    ]
  },
  {
    "title": "Segmentos",
    "links": [
      {
        "label": "Construtoras",
        "reference": "seg-construtoras.html"
      },
      {
        "label": "Empreiteiras",
        "reference": "seg-empreiteiras.html"
      },
      {
        "label": "Reforma e retrofit",
        "reference": "seg-reforma-e-retrofit.html"
      },
      {
        "label": "Manutenção predial",
        "reference": "seg-manutencao-predial.html"
      },
      {
        "label": "Instalações elétricas e hidráulicas",
        "reference": "seg-instalacoes-eletricas-e-hidraulicas.html"
      },
      {
        "label": "Obras públicas e licitações",
        "reference": "seg-obras-publicas-e-licitacoes.html"
      },
      {
        "label": "Prestadores de serviços",
        "reference": "seg-prestadores-de-servicos.html"
      }
    ]
  },
  {
    "title": "Dr. Tasks",
    "links": [
      {"label":"Blog","reference":"blog.html"},
      {"label":"Materiais gratuitos","reference":"materiais-gratuitos.html"},
      {"label":"Podcast","reference":"podcast.html"},
      {
        "label": "Início",
        "reference": "#top"
      },
      {
        "label": "Quem somos",
        "reference": "sobre.html"
      },
      {
        "label": "Inteligência artificial",
        "reference": "ia.html"
      },
      {
        "label": "Preço",
        "reference": "precos.html"
      },
      {
        "label": "Parceiros",
        "reference": "parceiros.html"
      },
      {
        "label": "Carreiras",
        "reference": "carreiras.html"
      },
      {
        "label": "Entrar",
        "reference": "entrar.html"
      }
    ]
  }
];
