# Home Sticky Grid V10 — DR.TASKS

## Referência e licença

Coreografia adaptada da demonstração **Sticky Grid Scroll**, de Theo Plawinski (Codrops):
- Demo: https://tympanus.net/Tutorials/StickyGridScroll/
- Código-fonte: https://github.com/theoplawinski/codrops-sticky-grid-scroll
- Licença do projeto de referência: MIT.

O conteúdo visual deste site utiliza arquivos já existentes do DR.TASKS. Nenhuma imagem de terceiros da demonstração foi copiada.

## Mudança de arquitetura

A Home utiliza `src/components/home-commercial/StickyGridHome.tsx` no lugar da apresentação longa `OperationalScrollFilm`. Os arquivos da apresentação anterior foram mantidos no repositório para evitar apagar trabalho existente, mas não são importados pela Home.

A cena possui `position: sticky` e altura total de `260svh` em desktops; isto equivale a apenas `160svh` de deslocamento de scroll enquanto a composição fica fixa. Em dispositivos menores os valores são reduzidos para 240/225svh. Não há interceptação do wheel nem scroll-snap.

A timeline GSAP/ScrollTrigger usa `scrub: true` e organiza a narrativa em quatro fases:

1. 0–45%: o background de fitas sai para cima e as colunas entram alternadamente por cima e por baixo.
2. 45–90%: a grade cresce até 2,05×; colunas externas divergem e a coluna central se abre verticalmente.
3. 90–95%: surge o nome DR.TASKS, seguido do subtítulo e da ação.
4. 95–100%: composição estável até que a cena sticky se solta naturalmente.

`gsap.context()` e `gsap.matchMedia()` são revertidos no desmontar. O CSS oferece apresentação estática para `prefers-reduced-motion: reduce`. Não há Lenis porque não foi identificada dependência nem outro smooth-scroll em execução, e a prioridade atual é scroll nativo imediato e um único controlador de animação.

## Validação

Executar no projeto:

```bash
npm run build
npm run dev
```

Verificar desktop, tablet e celular, scroll lento/rápido/reverso e preferências de movimento reduzido. Evitar executar `npm run build` e `npm run dev` simultaneamente contra a mesma pasta `.next`.
