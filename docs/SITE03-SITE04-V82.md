# SITE03 + SITE04 — Funcionalidades e segmentos v82

Base: TAR institucional atualizado após SITE02/FIX01/FIX02. As 26 páginas de funcionalidades e sete páginas de segmentos usam rotas estáticas geradas pelo Next.js a partir de dois segmentos dinâmicos. A Home e as rotas agregadoras antigas continuam disponíveis. O registro `src/lib/siteV82.ts` ativa os links do cabeçalho, rodapé e Home; `src/app/sitemap.ts` inclui as novas rotas.

## Conteúdo e estilos

- `src/lib/v82-pages/*.json`: conteúdo e sequências de demonstração extraídos dos HTMLs v82 fornecidos. São arquivos estáticos do repositório, nunca conteúdo vindo de requisições. Não devem receber HTML arbitrário de usuários ou CMS.
- `public/v82-pages/*.css`: estilos do HTML com seletores e nomes de keyframes isolados por página. O cabeçalho/rodapé existentes do SITE01 são reutilizados.
- `src/components/v82-details/`: renderização compartilhada, calculadoras, galeria desktop, passos de celular, Vitrine e demonstração do Kanban. A captura do Kanban e as interações são exemplos e não modificam tarefas reais. A animação automática do arraste do Kanban não foi reproduzida; seleção/arraste e regras de dependência são interativos.
- O formulário usa `DemoForm` e o transporte comercial atual, com seus campos reais (mais campos do que o formulário curto do protótipo). Nenhum sucesso fictício é exibido. A oferta comercial continua condicionada a `NEXT_PUBLIC_V82_LAUNCH_OFFER=true`. As páginas de preços/IA/parcerias/acesso ainda seguem as rotas existentes até suas próprias etapas.
- As imagens são as do importador SITE01 (`public/v82`). Não há novas dependências npm nem cópia dos vídeos/imagens no patch.

## Validação

```sh
node --experimental-strip-types --test src/lib/v82Pages.test.ts src/lib/headerMegaMenu.test.ts src/lib/homeV82.test.ts src/lib/demoForm.test.ts
npm run build
```

Conferir desktop/mobile, páginas em tema claro e Obras em tema escuro, o formulário com o endpoint real configurado, navegação de menus e SEO. Conferir manualmente as afirmações comerciais, planos e limites antes da publicação.
