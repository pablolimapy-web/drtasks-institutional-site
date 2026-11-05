# DR.TASKS — Motion vivo e encerramento de marca (V6)

## Propósito

Sobre a V5 (com correção `QuotesStory` já aplicada), ampliar o respiro entre a abertura e as cinco estações, ativar animações autônomas de cada componente visual após sua entrada e terminar como uma revelação tipográfica de marca, aproveitando a lógica de expansão do Sticky Grid Scroll como referência.

## Princípio de animação

- O `OperationalScrollFilm` continua controlando **posição da câmera, entrada, saída e expansão da grade** pelo scroll. A animação é reversível.
- O scroll **não é mais o relógio de todos os micro-movimentos**. Cada estação ativa recebe CSS keyframes com durações e fases independentes (documento, etapas, assinatura, moedas e conciliação), que continuam executando quando o usuário para de rolar.
- O CSS do componente também coreografa a entrada de ilustração, título, parágrafo e origem, individualmente.
- A grade final tem respiração própria nos 12 elementos; ícones, indicadores e barras internas animam independentemente, sem novos loops JavaScript.
- As animações só ficam ativas quando o container está no viewport, com `data-scene-live`, `data-grid-live`, `data-end-live` e `data-active`, para não desperdiçar GPU enquanto a seção está fora de vista.
- `prefers-reduced-motion` mantém a interface inicial e o resumo textual estático.

## Direção de arte

- Abertura editorial escura, com screenshot real e área de respiro maior entre texto e interface.
- Corredor vertical com estações mais espaçadas, ícones vetoriais com componentes e partículas individualmente animados; menos quadros/cartos.
- Barra discreta na margem esquerda indica visualmente o avanço.
- Sticky Grid de 12 elementos com entrada alternada por colunas e abertura da composição, inspirada em https://tympanus.net/Tutorials/StickyGridScroll/.
- **Final:** marca tipográfica `DR.TASKS` centralizada e a frase "Tudo muda de etapa. Nada perde o contexto." logo abaixo; sem screenshot grande adicional.

## Verificação local

1. A partir do topo, observar abertura da Home. Sem mover a roda do mouse, texto, botão e detalhes da janela têm movimentos sutis.
2. Descer até cada estação, **parar** e observar movimentos independentes. Depois subir e verificar reversibilidade da câmera.
3. Avançar até o fim e conferir a expansão da grade e o surgimento da marca central com frase abaixo.
4. Conferir mobile e `prefers-reduced-motion` no navegador.
5. Executar `npm run build` no ambiente com dependências instaladas.
