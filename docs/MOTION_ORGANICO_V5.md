# DR.TASKS — Motion orgânico V5

Esta é uma alteração incremental sobre a V4 do `OperationalScrollFilm`.

## Direção

- Preserve a abertura com a captura **real** do DR.TASKS, em perspectiva.
- A jornada deixa de renderizar 5 miniaplicativos em cartões.
- Cada estação apresenta uma ilustração SVG original, desenhada conforme o progresso do scroll: documento OS, trilha de etapas, decisão humana, comprovante financeiro e vínculo bancário.
- A câmera continua atravessando a cena verticalmente; a linha de origem permanece visível.
- O fechamento mantém o Sticky Grid, mas elementos conceituais deixam de ter caixas; telas reais continuam com bordas discretas.
- Apenas um pequeno marcador luminoso na estação ativa tem microanimação independente. A parte narrativa é 100% reversível pelo scroll.
- `prefers-reduced-motion` continua exibindo a sequência acessível em texto estático.

## Arquivos

- `src/components/home-commercial/OperationalIllustrations.tsx` — cinco SVGs.
- `src/components/home-commercial/OperationalIllustrations.module.css` — traços progressivos e transformações internas.
- `src/components/home-commercial/OperationalScrollFilm.tsx` e `.module.css` — câmera, layout e remoção dos cartões.
- `src/lib/operationalFilm.ts` — `getFilmStationFrame()` puro, testável e reversível.
- Testes em `src/lib/operationalFilm.test.ts` e `src/lib/operationalIllustrations.test.ts`.

## Homologação visual

1. Abrir a Home e verificar que o hero inicial permanece inalterado.
2. Rolar lentamente. O documento surge sem painel branco; cada ícone se desenha enquanto a câmera passa.
3. Rolar para cima: os SVGs devem se recompor exatamente na ordem inversa.
4. Conferir desktop, tablet, mobile e `prefers-reduced-motion`.
5. Validar `npm run build` no ambiente com dependências Next.js instaladas.
