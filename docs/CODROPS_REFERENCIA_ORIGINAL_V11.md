# DR.TASKS — Referência original Sticky Grid Scroll (V11)

Esta entrega substitui somente a **apresentação inicial** da Home por uma reprodução visual temporária do demo original de Theo Plawinski. Os módulos e demais seções do site continuam montados abaixo dela e as páginas internas permanecem intactas.

## Referência reproduzida

- Demo: https://tympanus.net/Tutorials/StickyGridScroll/
- Código original: https://github.com/theoplawinski/codrops-sticky-grid-scroll
- Tutorial: https://tympanus.net/codrops/2026/03/02/sticky-grid-scroll-building-a-scroll-driven-animated-grid/
- Licença do código original: MIT; Copyright Theo Plawinski. A licença e os créditos estão no repositório original.
- Imagens: Lummi.ai, conforme os créditos do repositório. Nesta fase a reprodução carrega as **12 imagens originais** diretamente de `https://tympanus.net/Tutorials/StickyGridScroll/1.webp` até `12.webp`; a abertura utiliza `8.webp`. As imagens **não são incluídas** no pacote. Antes de qualquer publicação comercial, conferir a licença/permissão de uso das imagens e preferir hospedar cópias autorizadas.

## Movimento (mesmas fases de origem)

1. Capa em `100svh`, imagem `8.webp` ocupando o campo visual e legenda central.
2. A capa sai com o scroll natural enquanto a seção principal entra.
3. Seção principal de `425vh`, com `position: sticky` e título central em Times.
4. 12 imagens em 3 colunas: colunas externas descem, coluna central sobe; entrada com `stagger` de `0.06`.
5. Grade aumenta para `scale: 2.05`, colunas externas vão para `-40%/+40%` e coluna central divide verticalmente.
6. Título se posiciona, descrição e link aparecem progressivamente.
7. O movimento é reversível, controlado pelo scroll e não por autoplay.

## Arquivos

- `src/components/home-commercial/CodropsReferenceHome.tsx` — port do HTML + timelines GSAP.
- `src/components/home-commercial/CodropsReferenceHome.module.css` — visual fiel à referência.
- `src/app/page.tsx` — substitui o hero, mantém a sequência de módulos.
- Testes de integração atualizados para a nova apresentação.

## Notas técnicas

- Uso do `ScrollTrigger` já instalado; a reprodução não adiciona uma segunda biblioteca de smooth-scroll ao site.
- Em desktop a duração é idêntica à origem (`425vh`). Em celular e para `prefers-reduced-motion` há apresentação estática para evitar cortes e bloqueio excessivo de scroll.
- Os créditos/links da demonstração são mantidos deliberadamente para conferência visual; esta é uma etapa **temporária** antes do refinamento próprio da marca DR.TASKS.
- Não foi possível executar `next build` neste ambiente porque não há `node_modules` completos. Testes de lógica e sintaxe foram executados separadamente.
