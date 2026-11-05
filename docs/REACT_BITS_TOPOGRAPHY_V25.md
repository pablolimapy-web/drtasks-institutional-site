# V25 — React Bits Topography na abertura

Referência: https://reactbits.dev/backgrounds/topography
Fonte oficial JS-CSS: https://reactbits.dev/r/Topography-JS-CSS.json

O Topography é renderizado como uma camada de contornos sobre a arte arquitetônica
existente. Ele **substitui** o efeito WebGL anterior, que não é mais montado nesta
cena (para não competir com a nova GPU/RAF). A animação de Sticky Grid e o menu
DR.TASKS não foram alterados.

## Instalar a fonte oficial

A rede do ambiente de geração do patch não alcança o registro. Por isso,
o patch traz uma animação local leve compatível, e também um instalador que
obtém a fonte **original** JS-CSS diretamente do registro React Bits:

```bash
npm run setup:topography
```

O instalador valida a resposta, substitui `src/components/motion/Topography.jsx`
e `Topography.css` pelo conteúdo oficial e instala as dependências listadas no
registro, se existirem (o registro verificado em 2026-11-05 não listava nenhuma).
Essa substituição precisa de acesso à internet no computador onde o comando rodar.
O comando pode ser repetido para atualizar a fonte, mas sobrescreve esses dois
arquivos: guarde uma cópia se os tiver modificado manualmente.

Configuração utilizada na Home: `color="#4f7cff"`, `lineCount={22}`,
`lineWidth={1.2}`, `elevation={1}`, `foreground={0.2}`, `tilt={32}`,
`speed={0.25}`, `direction="forward"`, `glow={0.6}`, `depthOfField={0.4}`,
`fog={0.35}`, `hoverEffect="lift"`, `clickEffect="pulse"`, `dpr={1}`.
O `dpr` limita a resolução interna do efeito em dispositivos de alta densidade.

A imagem da construção continua nítida embaixo do Topography. A camada se
oculta quando o menu está aberto ou quando o visitante pediu movimento reduzido.

## Validação local

```bash
npm run setup:topography
npm run build
npm run dev
```

Verifique início/parada da animação, hover, clique, abertura do menu, scroll
reverso e comportamento mobile. Não há medição comprovada de FPS neste patch.
