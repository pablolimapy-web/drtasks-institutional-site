# DR.TASKS · Hero operacional imersivo V4

## Intenção

Abertura com a captura real do Dashboard DR.TASKS em perspectiva, seguida por uma câmera que percorre verticalmente **cinco estações** de uma operação ilustrativa: OS-128 → Etapa → Aprovação humana → Pagamento → Conciliação humana. A segunda metade usa **12 cartões em três colunas**, com capturas reais e documentos ilustrativos, para um zoom/expansão que devolve o visitante à visão integrada do produto.

## Direção de arte

Inspirado na estrutura de entrada de colunas / zoom progressivo do [Sticky Grid Scroll (Codrops)](https://tympanus.net/Tutorials/StickyGridScroll/) e no enquadramento espacial do [Hero Parallax (Aceternity)](https://ui.aceternity.com/components/hero-parallax). A implementação, componentes e interfaces deste projeto são próprios; nenhum código ou ativo dos exemplos externos foi incluído.

## Técnica

- `src/components/home-commercial/OperationalScrollFilm.tsx`: cena e atualizações de estilo no `requestAnimationFrame` de um único ouvinte passivo de scroll.
- `src/components/home-commercial/OperationalScrollFilm.module.css`: cenário, cards, tipografia e responsividade.
- `src/lib/operationalFilm.ts`: modelo puro e reversível da linha do tempo; sem loops ou timers.
- `src/lib/operationalFilm.test.ts`: testes de entradas, reversibilidade, grid e estados-limite.
- Reutiliza imagens em `/public/hero` e `/public/product` sem dependências adicionais.
- V4 é alternativa integral à cena V3, preservada como arquivo não importado para rollback.
- `prefers-reduced-motion`: hero estático e lista sem sticky cinematográfico.

## Comportamento

0–~21%: hero editorial e interface sobem e se aproximam. ~21–78%: percurso vertical com os cinco registros e uma linha contínua de origem. ~69–96%: grade de 12 elementos com entrada de colunas alternadas e abertura 3D. ~93–100%: mensagem final e interface real reaparecem.

Aprovação e conciliação **não são automatizadas** pelo motion; o texto identifica decisões humanas. IDs e quantias exibidos são ilustrativos.

## Homologação recomendada

1. Verificar enquadramento em 1920×1080, 1440×900, 1280×720, 768×1024 e 390×844.
2. Testar mouse, touchpad, teclado, reversão de scroll e botão de etapa, inclusive retornando ao hero.
3. Verificar `prefers-reduced-motion: reduce`, links de CTA, carrossel final e transição à seção Módulos.
4. Executar `npm run test:unit` e `npm run build` na instalação local completa do projeto.

## Aplicação

Aplicar este patch **sobre a V3** (não sobre a V1 ou V2):

```bash
cd ~/UPDATE-SITE-DR-TASKS/drtasks-institutional-site
git apply --check ~/Downloads/DRTASKS_SITE_MOTION_IMERSIVO_STICKY_GRID_V4.patch && \
git apply ~/Downloads/DRTASKS_SITE_MOTION_IMERSIVO_STICKY_GRID_V4.patch
npm run build
npm run dev
```
