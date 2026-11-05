# Hero cinematográfico por scroll — V1

## O que mudou

- `src/app/page.tsx`: monta `HomeCinematicJourney` no lugar do hero antigo, sem montar as oito histórias autoplay da Home. Os módulos continuam disponíveis como links para as páginas de produto.
- `src/components/home-commercial/HomeCinematicJourney.tsx`: uma única cena de produto controlada pelo scroll. Imagem real do FluxOS já contida em `public/hero/fluxos-dashboard-hero.png`, seguida por visualizações demonstrativas OS → Etapa → Aprovação → Pagamento → Banco.
- `HomeCinematicJourney.module.css`: perspectiva inicial e retorno suave ao plano frontal; composições sem Canvas/Three ou loops por timer.
- `src/lib/cinematicScroll.ts`: progresso reversível normalizado e cinco passos discretos. Scroll atualiza uma custom property CSS em `requestAnimationFrame`; somente a mudança de etapa provoca estado React.
- `HomeModulesOverview`: cards mantêm IDs para links externos/menus e navegam para páginas de produto, porque a Home não monta mais os oito filmes automáticos.
- Home removido `HomeMotionOrchestrator`; demais seções continuam com conteúdo estático e sem os efeitos de replay do antigo orquestrador. Efeito permanente do mapa de módulos substituído por reprodução única.

## Conteúdo e restrições

- Texto e layout seguem referência editorial escura com o produto como centro visual; não reproduzem o código nem os elementos gráficos de terceiros.
- A imagem de FluxOS já existia no site antes do patch. Verificar se os dados que aparecem nessa imagem têm autorização de divulgação antes de publicar.
- OS-128, valores e outras informações da sequência são **ilustrativos**, não registros reais nem demonstração de integração automática. O aviso fica visível na interface.
- A cena mostra transições e vínculo de contexto, não executa solicitações, aprovações ou conciliações no sistema real.

## Performance e acessibilidade

- Nenhuma biblioteca de animação foi adicionada.
- O scroll usa `requestAnimationFrame` e propriedades CSS `transform`/`opacity`, sem re-renderizar o React a cada pixel.
- Em `prefers-reduced-motion: reduce`, a experiência vira uma apresentação estática seguida por cinco cartões explicativos.
- Os botões OS / Etapa / Aprovação / Pagamento / Banco permitem ir diretamente à etapa por teclado ou clique.
- Em mobile, o palco é compacto, sem efeitos de canvas; recomenda-se homologar em aparelho real e no modo de baixo desempenho.

## Verificação

```bash
npm ci
node --experimental-strip-types --test src/lib/cinematicScroll.test.ts src/lib/cinematicHomeIntegration.test.ts
npm run test:unit
npm run build
npm run dev
```

Abra `http://localhost:3000/` e percorra o primeiro bloco para frente e para trás. Confirme que os links do menu para `/#modulo-fluxos`, `/#modulo-financeiro` e demais módulos continuam chegando aos cards, e que os cards abrem as páginas do produto.

**Situação neste ambiente:** novos testes passaram (5/5), `test:unit` completo ficou com os mesmos 63 testes falhos do TAR original (390 executados; 327 passaram). A instalação via `npm ci` não concluiu aqui, então não foi possível executar `next build` ou um perfil Lighthouse. Não confundir essa verificação estática com medição de FPS real.
