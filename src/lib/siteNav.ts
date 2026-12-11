// Desktop header navigation. Every href points at a page that exists in src/app.
export type NavLink = { label: string; href: string; description: string; icon: NavIcon };
export type NavIcon = "flux" | "tasks" | "finance" | "team" | "resources" | "build" | "guide" | "steps" | "about" | "contact" | "play";
export type NavEntry =
  | { kind: "menu"; label: string; columns: { title: string; links: NavLink[] }[]; feature?: { title: string; text: string; href: string; cta: string } }
  | { kind: "link"; label: string; href: string };

export const siteNav: NavEntry[] = [
  {
    kind: "menu",
    label: "Produto",
    columns: [
      {
        title: "Módulos",
        links: [
          { label: "FluxOS", href: "/produto/fluxos", description: "Cada OS com estágio, responsável e próxima ação.", icon: "flux" },
          { label: "Projetos e tarefas", href: "/produto/projetos-e-tarefas", description: "Do projeto ao estágio e à tarefa, sem perder contexto.", icon: "tasks" },
          { label: "Financeiro", href: "/produto/financeiro", description: "Do pedido à conciliação, ligado à obra de origem.", icon: "finance" },
          { label: "Equipe", href: "/produto/equipe", description: "Quem faz o quê, com carga e prazos visíveis.", icon: "team" },
          { label: "Recursos", href: "/produto/recursos", description: "Fotos, arquivos e evidências no lugar certo.", icon: "resources" },
        ],
      },
    ],
    feature: {
      title: "Veja o Dr. Tasks em ação",
      text: "Uma demonstração guiada pelo cenário da sua operação.",
      href: "/demo",
      cta: "Agendar demonstração",
    },
  },
  {
    kind: "menu",
    label: "Segmentos",
    columns: [
      {
        title: "Para quem é",
        links: [
          { label: "Construção e reformas", href: "/segmentos/construcao", description: "A carteira inteira de obras por estágios.", icon: "build" },
        ],
      },
    ],
  },
  { kind: "link", label: "Planos", href: "/planos" },
  {
    kind: "menu",
    label: "Aprender",
    columns: [
      {
        title: "Guias",
        links: [
          { label: "Como funciona", href: "/como-funciona", description: "O caminho de uma OS, do orçamento à nota.", icon: "play" },
          { label: "O que é o FluxOS?", href: "/guia/fluxos", description: "A visão operacional explicada passo a passo.", icon: "guide" },
          { label: "Projeto, estágio e tarefa", href: "/guia/projeto-estagio-tarefa", description: "Como o Dr. Tasks organiza o trabalho.", icon: "steps" },
        ],
      },
      {
        title: "Empresa",
        links: [
          { label: "Sobre", href: "/sobre", description: "Por que o Dr. Tasks existe.", icon: "about" },
          { label: "Contato", href: "/contato", description: "Fale com a nossa equipe.", icon: "contact" },
        ],
      },
    ],
  },
];

export const navLogin = { label: "Entrar", href: "/login" } as const;
