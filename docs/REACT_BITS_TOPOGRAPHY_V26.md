# V26 — Topography React Bits (JS-CSS), fundo principal

Origem oficial: https://reactbits.dev/r/Topography-JS-CSS.json

O Topography é **o fundo da primeira tela**, substituindo a imagem estática e
outras camadas WebGL na abertura. O Codrops Sticky Grid e o menu original
permanecem separados e inalterados.

## Instalação oficial (obrigatória)

A rede do ambiente em que este patch foi criado não acessa o registro do React
Bits. O arquivo `Topography.jsx` que vem da V25 ainda é apenas uma demonstração
local de segurança; **não é o código original**. Para instalar o componente
verdadeiro no seu computador, com rede, execute uma vez:

```bash
npm run setup:topography
npm run verify:topography
npm run build
```

O comando lê o JSON diretamente do registro, valida e grava o conteúdo **sem
modificações** em `src/components/motion/Topography.jsx` e `Topography.css`.
Se houver dependências declaradas, instala-as; o registro consultado em
2026-11-05 não informou dependências npm adicionais. O manifesto SHA-256
`Topography.reactbits-manifest.json` permite verificar que os arquivos em disco
correspondem aos que foram baixados.

Em caso de falha no download, a instalação falha sem alterar os arquivos
existentes. Não se deve tratar a prévia local como a implementação oficial.

A configuração do componente na Home corresponde à pedida:
`color=#4f7cff`, `lineCount=22`, `lineWidth=1.2`, `elevation=1`,
`foreground=0.2`, `tilt=32`, `speed=0.25`, `direction=forward`,
`glow=0.6`, `depthOfField=0.4`, `fog=0.35`, `hoverEffect=lift`,
`clickEffect=pulse`. Foi mantido `dpr=1` como limite adicional de resolução.

Respeitar `prefers-reduced-motion` e desligar a camada ao abrir o menu.
A fluidez e o build final devem ser confirmados no computador com as
bibliotecas instaladas.
