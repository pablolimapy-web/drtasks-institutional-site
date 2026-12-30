# Inventário técnico das animações: v82 original × site atual

- **Fonte original:** `referencias/animacoes-v82/`, com 47 páginas HTML. O CSS e o JS estão embutidos em cada página.
- **Site atual comparado:** branch `feat/refactor`, commit `e8b8cf7`.
- **Método:** os 189 blocos `<style>`/`<script>` únicos foram extraídos e separados entre globais e específicos de cada página. Depois, cada efeito foi comparado com o componente que o reproduz hoje.
- **Linhas:** os números citados são a linha inicial do bloco no HTML original. Muitos blocos ocupam uma única linha longa.

**Legenda de status:**

| Símbolo | Significado |
|---|---|
| ✅ | Equivalente ao original |
| ◐ | Parcial |
| ⚠ | Divergente: existe, mas com timing, gatilho ou técnica diferente |
| ✗ | Ausente |

---

## 0. Como o original é construído

### Bibliotecas

GSAP 3.13, ScrollTrigger, SplitText e Lenis 1.3.4 aparecem em apenas três páginas: `index.html`, `precos.html` e `contratar.html`.

As outras 44 páginas usam JS puro, transições e keyframes CSS, `IntersectionObserver` e `requestAnimationFrame`.

Exceção: o bloco `#f3d` de `func-fluxos.html` e `seg-obras-publicas-e-licitacoes.html` embute o GSAP 3.15.1 dentro de um Shadow DOM.

### Blocos globais

Estes blocos se repetem em 27 a 46 páginas:

- Eva;
- cookies;
- mega menu e drawer;
- linha do cabeçalho ao rolar;
- marca FluxOs;
- botões de áudio;
- lista dor → solução (`.pnx`);
- calculadora "quanto custa hoje" (`#vc`);
- camada "mv2" das demos.

### Tokens de movimento

| Uso | Curva / duração |
|---|---|
| Transições de UI (`--ease`, 19 páginas) | `cubic-bezier(.2,.7,.1,1)` |
| Entradas e reveals GSAP | `expo.out` 1–1,3 s |
| Troca de módulo | `expo.inOut` 1,1 s |
| Câmeras sobre telas | GSAP `power3.inOut`; CSS `cubic-bezier(.65,0,.2,1)` 1,15 s (base) ou `cubic-bezier(.7,0,.15,1)` 1,2 s (mv2) |
| Janela do hero | `power4.out` 1,8 s |
| Pops, bump e check (mola) | `cubic-bezier(.34,1.56,.64,1)` e `back.out(1.4–3)` |
| Entrada de palavra ou tela | `cubic-bezier(.2,0,0,1)` |
| Contadores | easeOutCubic `1-(1-u)^3`, de 350 a 520 ms (tabela de segmentos: 1400 ms) |
| Palavra a palavra | spans `.w` com `--i`; atraso de 26, 40, 45 ou 55 ms por palavra |

### Ciclo de vida, comum a todas as demos

- Usa `IntersectionObserver`, com limiar entre 0,2 e 0,45, para iniciar quando entra na tela e pausar quando sai.
- Pausa em `visibilitychange`.
- O evento `drt-audio` garante que só um áudio toque por vez.
- Com `prefers-reduced-motion`, mostra o estado final estático ou o botão "Ver passo a passo".

---

## 1. Animações globais e de entrada das páginas

### G1. Rolagem suave (Lenis)
- **Original:** `index.html:1224`; também em `precos.html` e `contratar.html`.
  - `duration 1.15` e `smoothWheel`.
  - Âncoras usam `scrollTo` com offset −20 e duração 1,6 s.
  - `lenis.stop()` com modal aberto.
- **Atual:** [v82Scroll.ts:42](../src/components/motion/v82Scroll.ts#L42), via `SiteV82Motion`. O offset é a altura do header + 20.
- **Status:** ✅. Hoje vale para todas as páginas v82; no original, só para três.

### G2. Entrada do cabeçalho
- **Original:** `index.html:1235`; também `precos.html` e `contratar.html`.
  - `.top>.wrap>*` vem de y −20 e opacity 0.
  - Duração 1 s, stagger 0,08, `expo.out`.
- **Atual:** não existe. A intro começa nos pills.
- **Status:** ✗

### G3. Linha e fundo do cabeçalho ao rolar
- **Original:** `.scrolled` acima de 20 px, em todas as páginas.
- **Atual:** `is-scrolled` em `Header.tsx`.
- **Status:** ✅

### G4. Cabeçalho some ao descer e volta ao subir
- **Original:** acima de 400 px, `transform .5s var(--ease)`.
- **Atual:** [v82Scroll.ts:92](../src/components/motion/v82Scroll.ts#L92).
- **Status:** ✅

### G5. Cabeçalho escuro sobre seções escuras
- **Original:** `index.html:1235`.
  - A classe `.dark` entra quando `.story`, `.final` ou `footer` passam sob y = 38.
  - A paleta do menu inverte.
- **Atual:** não existe.
- **Status:** ✗

### G6. Mega menu
- **Original:** `index.html:1322`, bloco presente em 43 páginas.
  - Abre no hover com `pointer:fine` e fecha 180 ms depois que o mouse sai.
  - CSS: opacity 0,3 s e transform 0,4 s, a partir de translateY(−8px).
  - GSAP: `.mcol`, `.mcard` e `.mall` vêm de y 14, com 0,55 s, stagger 0,035 e `expo.out`.
  - Hover: link desloca translateX(3px); o ícone do card fica azul.
- **Atual:** `Header.tsx`, mais [site-v82.css:31](../src/app/site-v82.css#L31).
  - Hover-intent e hover dos links ✅.
  - O painel entra inteiro (`v82-menu-in` 0,24 s), sem stagger dos itens.
- **Status:** ◐

### G7. Drawer mobile
- **Original:** `.dr-in>*` vem de y 16, com 0,5 s, stagger 0,05 e `expo.out`.
- **Atual:** o drawer entra inteiro em 0,2 s.
- **Status:** ◐

### G8. Reveal genérico `.rv`
- **Original:** `index.html:1262`.
  - `ScrollTrigger.batch`, gatilho em `top 88%`.
  - De y 28 e opacity 0 para o estado final, em 1,1 s com `expo.out`.
  - **Stagger de 0,08 entre os elementos que entram juntos.**
- **Atual:** [v82Reveal.ts:16](../src/components/motion/v82Reveal.ts#L16). Cada elemento tem um tween próprio, sem batch e sem stagger.
- **Status:** ◐

### G9. Títulos `h2.split`
- **Original:** SplitText por linhas e palavras, com máscara de linha.
  - yPercent 110, 1,2 s, stagger 0,04, gatilho em `top 85%`.
- **Atual:** [v82Reveal.ts:39](../src/components/motion/v82Reveal.ts#L39).
- **Status:** ✅

### G10. Botões magnéticos `.mag`
- **Original:** `index.html:1251`; também `precos.html` e `contratar.html`.
  - `quickTo` em x/y, 0,6 s, `power3`.
  - Deslocamento de 0,25 × dx e 0,35 × dy.
- **Atual:** [v82Reveal.ts:76](../src/components/motion/v82Reveal.ts#L76). Só na home e só a partir de 1101 px; planos não tem.
- **Status:** ◐

### G11. Microinterações CSS
- **Original:**
  - `.btn .arr` desloca translateX(4px) em 0,35 s.
  - `.tile:hover` sobe 3 px e ganha sombra.
  - `.card:hover video` vai de scale 1,08 para 1,14 em 1,2 s.
  - `.card .ln` cresce até 84 px.
- **Atual:** `home-v82.css` e `public/v82-pages/*.css`.
- **Status:** ✅

### G12. Entrada do botão da Eva
- **Original:** bloco CSS de `index.html:909`, presente em 46 páginas.
  - A classe `.in` entra aos 3,5 s.
  - Avatar: `evAv`, 0,62 s com atraso de 0,28 s e mola; começa em scale 0,55 e rotate −10°.
  - Rótulo: `evLt`, 0,5 s com atraso de 0,42 s.
  - "Chamada": `evAc`, quique de 1,1 s aos 9 s, uma vez.
  - Hover sobe 2 px; ao pressionar, scale 0,97.
  - No celular, fica escondido perto do topo (`.cvt`: abaixo de 360 px de rolagem, ou de 600 px com barra fixa).
- **Atual:** [EvaCallWidget.tsx:184](../src/components/eva/EvaCallWidget.tsx#L184).
  - O atraso de 3,5 s e o `launcherIn`/`launcherPing` existem.
  - `evAv`, `evLt` e `evAc` não existem.
  - O botão não se esconde no topo no celular.
- **Status:** ◐

### G13. Chamada da Eva
- **Original:** `index.html:1504`.
  - Toque de 425 Hz em 0 s e 1,6 s; atende aos 2,9 s; blip de 880 Hz.
  - **Onda em canvas** com 3 senoides, envelope sin^1,6 e interpolação de 0,14; o orb escala 1 + nível × 0,07.
  - `evaRing` 1,7 s, duas vezes (atraso de 0,85 s); `evaShake`; `evaBlob` 7 s e 9 s; `evaDrift` 14 s.
  - Legenda palavra a palavra a cada 210 ms; cronômetro.
- **Atual:** `EvaCallWidget` (voz real).
  - Tom de 425 Hz ✅; anéis e legenda ✅.
  - A onda virou barras CSS (`callWave`).
- **Status:** ⚠

### G14. Botões "Ouvir"
- **Original:** `.hs-snd`, `.dp-snd` e `.ia-snd`, bloco de `index.html:945`.
  - Pulsação `sndB` 1,4 s: scale 1,14 e halo de 10 px.
  - Anéis `sndP2` 1,4 s, o segundo com 0,7 s de atraso; ondas `sndW` 2,8 s.
  - Param quando `aria-pressed`.
- **Atual:**
  - Cabeçalho: `site13-header-audio-*` ✅.
  - Demos: viraram `<audio>` com transcrição; não há botão pulsante.
- **Status:** ◐ / ⚠

### G15. Barra fixa no celular
- **Original:**
  - Home: aparece depois de 600 px e some nos últimos 500 px; translateY 110% → 0 em 0,45 s.
  - Funcionalidades: aparece depois de 520 px e some quando `#demo` está visível.
- **Atual:**
  - Home: só a regra dos 600 px.
  - Detalhes: a regra existe, mas a barra alterna com `hidden` e não desliza.
- **Status:** ◐

### G16. Modal de demonstração
- **Original:** `index.html:256`.
  - Fundo: opacity em 0,4 s.
  - Cartão: de y 40 e scale 0,96, em 0,7 s com `expo.out`.
  - Filhos: stagger 0,03 com 0,1 s de atraso.
  - Fechamento: y 30 em 0,3 s com `power2.in`.
  - Check de sucesso desenhado: 0,8 s, mais 0,5 s com atraso de 0,55 s.
- **Atual:** `<dialog>` nativo sem animação de entrada ou saída.
- **Status:** ✗

### G17. Exit intent
- **Original:** `index.html:354`.
  - Fica armado 6 s após abrir a página; uma vez por sessão.
  - Dispara quando o mouse sai pelo topo (clientY ≤ 12).
  - Cartão de y −40 e scale 0,95, em 0,7 s.
- **Atual:** `HomeV82Interactions.tsx:84`. Armado só após 30 s, só com a flag de oferta, e reaproveita o modal.
- **Status:** ⚠ (decisão de produto)

### G18. Índice lateral das páginas legais
- **Original:** `privacidade.html:481`; também `termos.html` e `podcast.html`.
  - Marca a seção visível (rootMargin −20% 0 −70%).
- **Atual:** a marcação `.pv-n` existe, mas nenhum script a ativa.
- **Status:** ✗

---

## 2. Hero e efeitos de destaque (home)

### H1. Linha do tempo de entrada
**Original** (`index.html:1235`), em `expo.out`, cada passo começando relativo ao anterior:

1. Header (G2).
2. Pills e kick: y 20, 1 s, stagger 0,08, em `<.1`.
3. Palavras do h1: yPercent 110, 1,3 s, stagger 0,06, em `<.1`.
4. Sub, CTAs, oferta e micro: y 24, 1,1 s, stagger 0,1, em `<.5`.
5. `#heroWin`: **x 80, rotateY −18°**, opacity 0, 1,8 s, `power4.out`, em `<.1`.
6. `.fc`: y 40, scale 0,9, 1,2 s, `back.out(1.5)`, stagger 0,12, em `<.7`.
7. `.f-phone`: **x 60, y 60**, scale 0,9, 1,4 s, `back.out(1.4)`, em `<.2`.
8. `.f-tag`: y −20, 0,9 s, em `<.2`.

**Atual** ([v82Reveal.ts:39-71](../src/components/motion/v82Reveal.ts#L39-L71)):

| Passo | Situação |
|---|---|
| h1 | ✅ |
| Pills e sub | ✅ (sub em `<.3`) |
| Janela | ⚠ só x 32, sem rotateY −18° |
| Floats | ⚠ só opacity e scale, sem o x/y de chegada |
| Header | ✗ |
| `.fc` | ✗ (o elemento não existe) |
| `.f-tag` | ✗ (o elemento não existe) |

**Status:** ◐

### H2. Perspectiva da janela
- **Original:** começa com rotateY −7 e rotateX 2.
  - Volta a 0 com scrub 1, de `top 40%` a `bottom top` do `#stage`.
  - Vale para todas as larguras.
- **Atual:** igual, mas só com largura mínima de 1101 px e pointer fine.
- **Status:** ◐

### H3. Parallax de rolagem dos floats
- **Original:** y = −90 × depth, scrub 1,2.
- **Atual:** igual, mas só o celular existe como float.
- **Status:** ✅

### H4. Parallax do mouse
- **Original:** listener na janela inteira.
  - `quickTo` x em 0,9 s `power3`, deslocamento nx × −22 × depth.
- **Atual:** listener só no `#stage`, e o float volta a 0 quando o mouse sai.
- **Status:** ◐

### H5. Zoom sobre os KPIs
- **Original:** `index.html:1456`.
  - Usa a **captura real** `flx-resumo-3x.webp`.
  - Escala de 1/2,15 até 1, sobre 3 alvos (px 0,27, 0,44 e 0,60).
  - Repete sem fim, com atraso inicial de 2,8 s, em `power3.inOut`.
  - Cada movimento leva 1,3 s (o primeiro) ou 1 s, com pausa de 1,9 s; a volta leva 1,3 s, com pausa de 2 s.
  - A legenda troca com fade e y 6 em 0,4 s, em `<.35`.
  - **Roda também no celular** (sizes 462vw).
- **Atual:** [homeMotion.ts:66](../src/components/home-v82/homeMotion.ts#L66).
  - Timings ✅.
  - A tela é HTML redesenhada (`HeroFluxScreen`), não a captura.
  - Fica desligado até 640 px.
  - A legenda não existe.
- **Status:** ⚠

### H6. Etiqueta flutuante `.f-tag`
- **Original:** `index.html:886`.
  - Ponto com `ping` de 2 s.
  - Legenda `#hcapT` palavra a palavra, sincronizada com o zoom (`hkW` 0,38 s, 26 ms por palavra).
  - Textos: "A faturar: R$ 292,2 mil…", "A receber…", "Recebido no mês…", "Todas as obras, por estágio".
- **Atual:** não existe.
- **Status:** ✗

### H7. Anel no KPI em foco (`.hk-ring`)
- **Original:** `index.html:1684`.
  - Acompanha o KPI via `requestAnimationFrame`.
  - Aparece 250 ms depois da legenda: mola de 0,55 s, depois pulso `hkRg` de 1,6 s.
- **Atual:** não existe.
- **Status:** ✗

### H8. Cartão flutuante `.fc.f-estagio` (depth 1)
- **Original:** `index.html` (bloco do hero).
- **Atual:** não existe.
- **Status:** ✗

### H9. Celular do hero
- **Original:** `index.html:1631` (v126).
  - Percorre **16 capturas reais** `app-*.webp`, de 1,19 a 3,06 s cada.
  - Crossfade com translateX(9%) em 0,34 e 0,46 s.
  - "Corte seco" (`hp-cut`) entre telas da mesma sequência.
  - Toque: círculo `hpF` de 1,3 s.
  - Botão que afunda: `.hpb.dn` aos 620 ms, `.up` aos 1060 ms, removido aos 1500 ms.
- **Atual:** `PhoneRdoDemo`, um formulário RDO desenhado em HTML e preenchido ao vivo.
- **Status:** ⚠ (substituído)

### H10. Vídeo de apresentação v22
- **Original:** o clique troca a capa por um `<video>` e dá play.
  - Hover: capa scale 1,02; ícone 1,07.
- **Atual:** `PresentationVideo`.
- **Status:** ✅

---

## 3. Animações acionadas pela rolagem

### S1. Números da home
- **Original:** **sem contagem.** Comentário no código: "os números já vêm prontos no HTML: sem contagem a partir do zero".
- **Atual:** [homeMotion.ts:35](../src/components/home-v82/homeMotion.ts#L35) conta `.h82-cnt` a partir de 0 em 1200 ms.
- **Status:** ⚠ (contraria o original)

### S2. Antes e depois
- **Original:** `section.story.ba` usa a lista `.pnx`, a mesma do S8.
  - O bloco GSAP `.ba-g` de `index.html:474` é código morto: não existe nenhum elemento `.ba-g` na página.
- **Atual:** corrigido em 30/12/2026.
  - Marcação `.h82-pnx` e CSS `.pnx` original, com os ajustes de `.ba .pnx`.
  - Sequência 300 + 750 × k ms, disparada com 35% da lista visível, em [homeMotion.ts](../src/components/home-v82/homeMotion.ts).
  - A seta duplicada em `v82Reveal.ts` foi removida.
- **Status:** ✅

### S3. Zoom de entrada da foto "Quem criou"
- **Original:** `.ori-ph img` vai de scale 1,18 a 1 em 1,6 s, `expo.out`, gatilho em `top 85%`.
- **Atual:** a seção usa só o vídeo; não há o zoom.
- **Status:** ✗

### S4. Cartões com cortina
- **Original:** clip-path de `inset(18% 0 0 0 round 22px)` a 0.
  - 1,4 s, `expo.out`, **atraso de i × 0,08 s**, gatilho em `top 90%`.
- **Atual:** `v82Reveal` com 1,1 s e sem o atraso escalonado.
- **Status:** ◐

### S5. Vídeos dos cartões só tocam visíveis
- **Original:** ScrollTrigger `onToggle`.
- **Atual:** `VisibleVideo`.
- **Status:** ✅

### S6. Prédio final se desenha
- **Original:** `index.html:1313`.
  - strokeDashoffset de L a 0, **2,4 s, `power2.inOut`, stagger 0,12**, gatilho em `top 70%`.
- **Atual:** [homeMotion.ts:58](../src/components/home-v82/homeMotion.ts#L58) com 1,3 s, stagger de 90 ms e a curva `--ease`.
- **Status:** ⚠ (timing)

### S7. Carrossel de módulos liga e desliga com a rolagem
- **Original:** liga entre `top 60%` e `bottom 30%`.
- **Atual:** `IntersectionObserver` com limiar 0,12.
- **Status:** ✅

### S8. Lista dor → solução `.pnx` (41 páginas de funcionalidades e segmentos)
- **Original:** `func-obras.html:747` (CSS) e `func-obras.html:1204` (JS).
  - Quando 35% da lista está visível, as linhas acendem **em sequência, aos 300 + k × 750 ms**.
  - Em cada linha:
    - a seta fica azul;
    - o cartão fica branco e desloca translateX(4px) em 0,45 s com `cubic-bezier(.2,.8,.2,1)`;
    - a barra superior cresce em scaleX, 0,5 s com 0,15 s de atraso;
    - o check fica verde.
- **Atual:** [detailMotion.ts:199](../src/components/v82-details/detailMotion.ts#L199). Cada linha acende sozinha quando entra na tela.
- **Status:** ⚠ (perde a sequência)

### S9. Tabela de segmentos
- **Original:** `seg-obras-publicas-e-licitacoes.html:1019`.
  - `.sg-tr li` entra com atraso de 0,12 s × n.
  - Células numéricas contam de 0 em 1400 ms, easeOutCubic.
- **Atual:** o CSS está em `site13.css`, mas nenhum script adiciona `sg-an`/`in`.
- **Status:** ✗

### S10. Vídeos lazy
- **Original:** começam a carregar a 900 px de distância.
- **Atual:** `useVisible` a 700 px.
- **Status:** ✅

### S11. Vídeos "Quem criou" e Carreiras
- **Original:** `index.html:1618` e `carreiras.html:655`.
  - Começam sozinhos com 60% visível, **tentando com som**.
  - Se o navegador bloquear, tocam mudos e mostram "Ativar som".
  - Pausam ao sair e retomam ao voltar.
- **Atual:**
  - Home: sempre começa muda.
  - Carreiras: não tem script.
- **Status:** ⚠ / ✗

### S12. Capas de vídeo do blog
- **Original:** `blog.html:448`.
  - Toca no máximo 6 vídeos no desktop ou 2 no touch, escolhidos pela fração visível.
  - Descarrega o `src` ao sair.
- **Atual:** o blog foi redesenhado (`site17`) e não usa vídeo.
- **Status:** fora da comparação

---

## 4. Demonstrações animadas dos módulos

### D1. Demo "câmera sobre telas reais" `#dp` (27 páginas de funcionalidades e segmentos)
- **Original:** `func-obras.html:1035`.
  - Roteiro em `dpData`: `cap`, `sub`, `dur` e `beats{t, img, cam[x,y,w], f, fm, cur, cur2, hl, note, click, click2, hook, end}`.
  - Área de referência: W = 1440 (1700 em chat, fluxos, tempo e prancheta).
  - Abas com barra `dpbar` linear pela `dur`; play/pause; clique na tela pausa.
  - Inicia com 25% visível e pausa ao sair.
  - Abaixo de 560 px, a câmera aperta (w × 0,74, mínimo 26%) e usa `fm`.
  - O áudio `dpVoz` reescala os beats pela duração da locução.
- **Atual:** [detailMotion.ts:46](../src/components/v82-details/detailMotion.ts#L46).
  - Estrutura, beats, abas, W pelo aspect-ratio e regra mobile ✅.
  - O áudio virou `<audio>` com transcrição, sincronizado por `timeupdate`.
- **Status:** ✅ / ⚠

### D2. Camada "mv2" das demos desktop
- **Original:** `func-obras.html:774` (CSS, bloco igual em 27 páginas) e `:1204` (JS que quebra as palavras).
  - Câmera: 1,2 s com `cubic-bezier(.7,0,.15,1)`.
  - Telas: crossfade de 0,5 s e scale 1,025 → 1 em 1 s.
  - **Cursor com curvas separadas para X `(.3,0,.2,1)` e Y `(.62,0,.32,1)`**, 0,95 s, o que desenha um arco.
  - Clique: o ponteiro afunda (`mvPress` 0,34 s, compensando a escala da câmera via `--inv`) e solta a onda `mvClk` de 0,7 s.
  - Destaque: entra com mola de 0,55 s e brilho `mvGlow` de 1,8 s.
  - Balão: pop de 0,5 s com mola, a partir do canto.
  - Legenda e subtítulo palavra a palavra: `mvWord` 0,42 s, 45 ms por palavra.
  - Gancho e cartão final palavra a palavra: 0,5 s, 120 + 55 ms; logo `mvPop` 0,6 s.
- **Atual:** **nada disso existe.**
  - Não há nenhuma regra `mv2` em `public/v82-pages/*.css`, e o JS não adiciona `.mv2`.
  - Roda a camada base: câmera 1,15 s com `(.65,0,.2,1)`, cursor 1 s com a mesma curva em X e Y, clique `dpclk` 0,55 s.
- **Status:** ✗

### D3. Gancho e cartão final
- **Original:** beats `hook` e `end`.
- **Atual:** a estrutura existe; falta o palavra a palavra (parte do D2).
- **Status:** ◐

### D4. Demo de celular `#ph` (chat, diário de obra, help desk)
- **Original:** `func-chat.html:1031`.
  - Frames por cena; o toque aparece 0,85 s antes do fim do frame.
  - **Barra do passo contínua** (requestAnimationFrame), proporcional ao tempo.
  - Passos clicáveis; inicia com 25% visível.
  - Locução por passo: só avança quando a fala termina.
- **Atual:** [detailMotion.ts:127](../src/components/v82-details/detailMotion.ts#L127).
  - Estrutura e toque ✅.
  - A barra salta frame a frame.
- **Status:** ◐

### D5. Camada "mv2" do celular
- **Original:** `func-diario-de-obra.html:826` (CSS) e `:1193` (JS); também `func-help-desk.html:1234`.
  - O aparelho flutua (`phFloat` 6 s, ±6 px).
  - **Inclina com o mouse:** perspective 900, rotateY ±5°, rotateX ±4°, transição de 0,6 s.
  - Telas entram com translateX e crossfade (0,34 e 0,46 s); a anterior sai (`.out`, 480 ms).
  - "Corte seco" entre telas da mesma sequência (`phMv.s`).
  - Dedo `.phf`: `phF` 1,3 s.
  - Botão que afunda (`.phb`, com onda de raio `--s`): `.dn` aos 620 ms, `.up` aos 1060 ms, removido aos 1450 ms; coordenadas em `phMv.b`.
  - Passos com mola (0,4 s, `cubic-bezier(.34,1.4,.64,1)`); rótulo do passo e legenda palavra a palavra.
- **Atual:** só o `.ph-tap` simples da camada base.
- **Status:** ✗

### D6. Câmera do celular no diário de obra (`DRT_CAM`)
- **Original:** `func-diario-de-obra.html:1028`. É uma câmera em SVG, animada por tempo:

| Tempo | O que acontece |
|---|---|
| 0,3–2,4 s | Panorâmica em easeInOutQuad, com tremor senoidal |
| 2,3–2,42 s | O foco aparece e encolhe de 1,4 para 1 |
| 2,85–3,15 s | O disparador afunda |
| 2,98–3,4 s | Flash |
| 3,05 s | Aparece a miniatura |
| 3,4–3,6 s | Prévia |
| 4,25–4,8 s | Toque |

- **Atual:** a marcação `.ph-cam` está em `func-diario-de-obra.json`, mas nenhum código a desenha.
- **Status:** ✗

### D7. Quadro de tarefas `[data-kbx]`
- **Original:** `func-tarefas.html:958`, demo automática em `:1009`.
  - Cada estado é uma captura real `kb-XXXX`.
  - Regras: a 24 depende da 14 e a 19 depende da 16; mensagens específicas por coluna (k2, k3, k4, k5, k6, k7).
  - **Arrasto:**
    - fantasma recortado da própria captura, inclinado 2,2°;
    - véu no lugar de origem;
    - coluna sob o ponteiro ganha `.over`;
    - **rolagem automática** nas bordas (36 px, 10 px por evento).
  - Também funciona por clique (cartão + coluna), com Esc para cancelar; pré-carrega os próximos estados.
  - **Demo automática** com 45% visível:
    - o cursor voa até o cartão (easeInOutQuad, 900 ms), espera 260 ms e arrasta (1100 ms);
    - executa: 24 → em execução, 14 → concluída, 24 → em execução, 24 → concluída;
    - volta ao início depois de 2,6 s e repete depois de 6,5 s;
    - qualquer toque do usuário encerra a demo.
- **Atual:** [detailMotion.ts:164](../src/components/v82-details/detailMotion.ts#L164).
  - Regras básicas ✅; mensagens simplificadas.
  - Não existem fantasma, véu, `.over`, rolagem automática, demo automática nem pré-carga (a imagem pode piscar).
- **Status:** ◐

### D8. Vitrine de obras
- **Original:** `func-vitrine-de-obras.html:954`.
  - Três celulares rolam a mesma página (translateY em %).
  - Primeira pausa de 2,2 s; as seguintes de 2,8 s.
- **Atual:** [detailMotion.ts:155](../src/components/v82-details/detailMotion.ts#L155), sempre 2,8 s.
- **Status:** ◐

### D9. FluxOs 3D `#f3d` (fluxos e obras públicas)
- **Original:** `func-fluxos.html:757` e `seg-obras-publicas-e-licitacoes.html:832`. Roda num Shadow DOM, com o GSAP 3.15 embutido.
  1. Cinco telas reais (Tarefas, Contratos, Financeiro, Cronograma, Solicitações) entram em **carrossel 3D**: rotateY com passo de 58°, translateZ R, perspective 1100. Um contador vai de 1 a 5 "telas abertas".
  2. A janela do FluxOs entra como bandeja inclinada (rotateX 38°).
  3. Para cada área:
     - a tela vem à frente;
     - um destaque amarelo com máscara marca o trecho;
     - **o recorte voa em arco até a janela** (0,78 s × f);
     - o grupo da tabela se revela (clip-path 0,42 s) com um brilho varrendo;
     - a janela "respira".
  4. A tabela endireita e faz uma panorâmica.
  5. A tela real final aproxima 2,3× nos valores a faturar e a receber, com moldura.
  6. **Hub final:** o FluxOs no centro e 10 ferramentas em órbita, ligadas por linhas pontilhadas com pulsos.
  - Legenda karaokê sincronizada com `fluxos-3d.mp3` (TM.st/dur).
  - Fundo com deriva de 9 s.
  - No resize, reconstrói sem perder o ponto da animação. Há o botão "Ver a animação de novo".
  - Abaixo de 700 px: proporção 9/14 e panorâmica da tabela.
- **Atual:** substituído por `attachSite13Flow` ([detailMotion.ts:209](../src/components/v82-details/detailMotion.ts#L209)), que troca imagens a cada 1,8 s.
- **Status:** ✗

### D10. Coleta `#fx2` (fluxos)
- **Original:** `func-fluxos.html:930` (JS) e `:897` (CSS).
  - Cinco cartões de área e uma janela com trilho de cinco fatias (1750/1898/1800/1586/1178 a 600 px de altura).
  - Brilho shimmer de 1,4 s, duas vezes.
  - Para cada área:
    - o cartão aperta (0,95 → 1,07, `back.out(3)`);
    - câmera do trilho: 0,75 s, `power3.inOut`;
    - **o ícone voa em arco até a janela** (0,72 s);
    - a fatia se revela (clip 0,65 s) com flash; a janela vai a 1,012;
    - o contador passa a "k de 5 áreas"; o check entra com mola.
  - Fim:
    - o KPI cresce;
    - dois anéis piscam 4 vezes;
    - panorâmica ambiente em `sine` yoyo.
  - O modo com áudio (`fluxos-coleta.mp3`) amarra a timeline ao `currentTime`.
  - Fundo `fx2amb` de 16 s.
- **Atual:** `attachSite13Collection` ([detailMotion.ts:245](../src/components/v82-details/detailMotion.ts#L245)) acumula classes a cada 1,3 s.
- **Status:** ⚠

### D11. "IA operando o sistema" na home
- **Original:** `index.html:1342`.
  - **Digitação aleatória** de 24 a 50 ms por caractere; envia 300 ms depois.
  - Mensagens entram de y 22 em 0,6 s; no máximo 4 na tela; anexo de arquivo.
  - Indicador "digitando" por 4,1 s.
  - Câmera: aproxima em 1,3 s com `expo.inOut`, depois de 0,5 + 2,6 s.
  - Anel do alvo em 0,5 s; fica verde aos 2,75 + 2,6 s.
  - **Enxame de 6 cursores** por 3,1 s:
    - cada um salta entre caixas reais em 0,2 a 0,28 s (`power3.out`), com posição aleatória dentro da caixa;
    - a caixa, com a medida ("330 × 96"), aparece em 0,14 s e some em 0,25 s depois de 0,5 s;
    - o intervalo entre saltos é de 170 a 330 ms.
  - Selo "Feito" por 1,7 s.
  - **Resposta palavra a palavra:** `index.html:1684`, bloco `quebra`.
  - Modo noite com alternador.
  - **Locução** por exemplo (`ia-h-0`, `ia-t-*`).
- **Atual:** `AiShowcase` (`HomeV82Interactions.tsx:203`).
  - Roteiro, coordenadas e modo noite ✅.
  - Digitação fixa em 37 ms.
  - Enxame determinístico: 1 caixa por cursor a cada 420 ms, sem aleatoriedade.
  - Sem palavra a palavra e sem locução.
- **Status:** ◐

### D12. Página IA `#ix`
- **Original:** `ia.html:648` e `:815`.
  - Sete ferramentas em abas.
  - Digita 26 ms por caractere, com cursor; 350 ms depois mostra o estado "trabalhando".
  - Enxame de 3,2 s.
  - Resposta palavra a palavra.
  - Selo "Feito" por 1,9 s e contorno verde (`ixOk`).
  - Avança sozinho 4,2 s depois da resposta.
  - Teclado: ← → Home End.
  - Locução; a pergunta "mv" pulsa ao trocar de ferramenta (`iaQ`).
- **Atual:** [iaMotion.ts](../src/components/v82-extra/iaMotion.ts), porte do script original com os mesmos tempos.
  - Página regenerada do protótipo por `scripts/import-v82-ia.ts` (marcação, CSS isolado, 7 cenas e caixas).
  - O botão de áudio da página fica no caminho (crumb), porque o cabeçalho do site é compartilhado.
- **Status:** ✅

### D13. FluxOs na seção "dor" da home `#fxa`
- **Original:** `index.html:649`.
  - Câmera sobre 5 capturas (1700 × 844), com poses ROWS, MOD e FULL; o celular tem largura de visão própria.
  - **Cursor em arco:** X em `power2.inOut`, Y em `sine.in`.
  - **Clique:** encolhe para 0,8 (0,09 s), volta com `back.out(3)` em 0,26 s e solta uma onda de 0,45 s.
  - Destaque dos totais pulsando (`hkHl` 1,3 s).
  - Legendas palavra a palavra; repete sem fim.
- **Atual:** `FluxShowcase` (`HomeV82Interactions.tsx:188`).
  - Cinco passos com 2 transforms fixos e crossfade.
  - Sem cursor, clique, destaque ou poses responsivas.
- **Status:** ⚠

### D14. Soma animada "contratando separado" `#sxa` (planos)
- **Original:** `precos.html:1517` e `:944`.
  - Os itens entram a cada 650 ms (1550 ms com áudio); o valor sobe em 420 ms.
  - A caixa dá um "pop" de 260 ms.
  - **"+R$" voa do item até o total** (WAAPI, 620 ms, em arco).
  - Check com mola e traço desenhado; o total dá um bump.
  - Áudio `precos-soma.mp3`.
- **Atual:** não existe `#sxa` em `precos.json`.
- **Status:** ✗

### D15. Alternador mensal/anual `.pz-tg`
- **Original:** `precos.html:1415` e `:666`.
  - A pílula desliza (0,35 s, `cubic-bezier(.3,.8,.2,1)`).
  - **O valor rola** (`pzRoll` 0,6 s) **e conta** em 500 ms.
- **Atual:** [extraMotion.ts:56](../src/components/v82-extra/extraMotion.ts#L56).
  - A pílula ✅.
  - O valor troca seco: as classes `.blur`/`.roll` do CSS nunca são aplicadas.
- **Status:** ◐

### D16. Planos selecionáveis
- **Original:** `precos.html:1467`. A linha azul acompanha o plano clicado.
- **Atual:** não existe.
- **Status:** ✗

### D17. Página de venda (contratar)
- **Original:** `contratar.html:1439`.
  - Valores contam em 520 ms com bump (`ctBu` 0,5 s).
  - Itens novos entram com `ctIn` 0,45 s; a economia brilha com `ctEc` 0,7 s.
- **Atual:** `/checkout` usa o `CheckoutForm` novo; `contratar.json` não tem rota.
- **Status:** ✗ (só se aplica se a página voltar)

### D18. Calculadora "quanto custa hoje" `#vc` (31 páginas)
- **Original:** `func-obras.html:1002` (JS) e `:795` (CSS).
  - O resultado anima em 480 ms com easeOutCubic e bump `vcBu` 0,42 s.
  - O total ganha brilho (`vcCo` 0,7 s).
  - Botões de quantidade `.vc-q` com mola e `aria-pressed`.
  - Frase calculada: "o sistema se paga se recuperar X%".
  - `aria-busy` enquanto anima.
- **Atual:** [detailMotion.ts:34](../src/components/v82-details/detailMotion.ts#L34).
  - Fórmulas ✅.
  - Sem animação, sem os atalhos `.vc-q` e sem a frase `#vcP`.
- **Status:** ◐

### D19. Simulador de parceiros e barras `pa6`
- **Original:** `parceiros.html:650` e `carreiras.html:93`.
- **Atual:** `extraMotion` e o CSS portado.
- **Status:** ✅

### D20. Login: prédio e grua
- **Original:** `entrar.html:782` (JS) e `:91` (CSS).
  - O prédio sobe com os keyframes `tr`, `fi`, `gy`, `gx` e `g100`.
  - A grua faz ciclos de 3 s a partir de 1,6 s, um por laje (3 lajes): a caçamba sobe, anda, desce, despeja e volta.
  - Depois disso, ciclos de 7 s sem fim.
  - **Balanço pendular físico:** mola 0,07, amortecimento 0,84, +11° ao despejar.
  - Ao entrar, conclui a laje e leva o concreto à cobertura ("concretado 100%").
  - Também usa os keyframes `gi` (rotação) e `pr` (progresso).
- **Atual:** [LoginAccess.tsx:25](../src/components/login-v82/LoginAccess.tsx#L25).
  - Trajetória própria por 10,6 s e depois para.
  - Sem pêndulo, sem despejo e sem ciclo infinito.
  - O final não se aplica: o login redireciona ao app.
- **Status:** ◐

---

## 5. Interações com mouse, cursor, seleção, digitação e transições

| # | Interação | Original | Atual | Status |
|---|---|---|---|---|
| I1 | Módulos da home: hover (pointer fine) troca, clique fixa, swipe (> 36 px e 1,3× o eixo Y) | `index.html:1224`. Nova tela entra com clip-path `inset(0 0 0 100%)` e scale 1,08 → 1, em 1,1 s `expo.inOut`; a antiga vai a xPercent −12 e opacity 0,3; progresso linear de 18 s (vídeo) ou 4 s; a aba ativa é centralizada | `ModulesShowcase` + keyframes `h82-module-*` | ✅ |
| I2 | Botões magnéticos e parallax do mouse | G10 e H4 | — | ◐ |
| I3 | Inclinação 3D do celular com o mouse | D5 | — | ✗ |
| I4 | Cursores simulados com arco e clique que afunda | D2, D13 e D7 (cursor voador) | Camada base apenas | ✗ / ◐ |
| I5 | Arrastar e soltar com fantasma, véu e rolagem automática | D7 | Só detecta onde o cartão foi solto | ✗ |
| I6 | Seleção de cartão + coluna pelo teclado, Esc cancela | D7 | — | ✅ |
| I7 | Digitação: IA da home (24–50 ms aleatório), IA página (26 ms + cursor `bl` 1 s), Eva (210 ms por palavra) | D11, D12, G13 | Home 37 ms fixo; IA página sem digitação | ◐ / ✗ |
| I8 | Palavra a palavra: legendas das demos, resposta da IA, f-tag, legenda do `#fxa` | D2, D5, D11, H6, D13 | Só na Eva | ✗ |
| I9 | Transições entre telas: crossfade com scale ou translateX, "corte seco" na mesma sequência | D2, D5, H9 | Crossfade simples | ◐ |
| I10 | Esc fecha menu, drawer, modal e Eva; foco preso nos diálogos | — | — | ✅ |
| I11 | Alternador dia/noite na IA | D11 | — | ✅ |

**Seleção de texto:** o original não personaliza `::selection`. Não há o que reproduzir.

---

## 6. Regras de responsividade e reduced-motion do original

### Ponteiro e hover

| Condição | O que depende dela |
|---|---|
| `pointer:fine` | Hover do mega menu, troca de módulo no hover, botões magnéticos, parallax do mouse, exit intent |
| `(hover:hover) and (pointer:fine)` | Inclinação do celular |

### Larguras

| Largura | Comportamento |
|---|---|
| ≤ 640 px | Eva compacta e escondida perto do topo; lista de funcionalidades vira acordeão (`index.html:1661`); o zoom do hero **continua ativo** |
| < 560 px (largura da `.dp-view`) | A câmera das demos aperta e usa `fm` |
| < 640 px (`#fxa`) | Poses próprias |
| < 700 px (`#f3d`) | Proporção 9/14, cartões a 64% e panorâmica da tabela |

### Reduced-motion

- O GSAP não inicializa: `html.reduced` entra e os vídeos perdem o `loop`.
- As demos mostram o estado final ou o botão "Ver passo a passo".
- Contadores aparecem com o valor direto.
- Eva e botões de áudio ficam sem animação.
- `.ck-sw` fica sem transição.

### Situação atual

- Reduced-motion: ✅ em geral.
- Hover, parallax e magnético ficam restritos a ≥ 1101 px com `pointer:fine`, que é mais restrito que o original.
- O zoom do hero está desligado até 640 px: diverge do original.

---

## 7. O que falta, por prioridade

### P1: alto impacto, visível em muitas páginas

1. **Camada mv2 das demos desktop (D2, D3).**
   - Afeta 27 páginas de funcionalidades e segmentos.
   - Copiar o CSS `#dp.mv2` (`func-obras.html:774`) para o `site13.css` ou equivalente.
   - Adicionar a quebra em palavras (`func-obras.html:1204`) ao `attachDesktop`.
2. **Camada mv2 do celular (D5)** e **câmera SVG do diário (D6).**
   - Três páginas: chat, diário de obra, help desk.
   - Requer os dados `phMv` (`b` e `s`) no JSON.
3. **FluxOs 3D `#f3d` (D9)** em `/funcionalidades/fluxos` e `/segmentos/obras-publicas-e-licitacoes`.
4. **Coleta `#fx2` (D10)** em `/funcionalidades/fluxos`.
5. ~~**Página IA (D12):** digitação, enxame de cursores, "Feito", contorno verde, palavra a palavra, avanço de 4,2 s e locução.~~ (feito)
6. **Hero da home (H1, H5–H9):**
   - etiqueta `.f-tag` com legenda sincronizada e anel no KPI;
   - cartão `.fc`;
   - entrada completa: header, rotateY −18°, x/y dos floats;
   - zoom também no celular.
7. **FluxOs da seção "dor" `#fxa` (D13):** cursor em arco, clique, destaque dos totais e poses.

### P2

8. Sequência temporizada da lista `.pnx` (S8): 300 + 750 × k ms.
9. Calculadora `#vc` animada, com os atalhos `.vc-q` e a frase `#vcP` (D18).
10. Quadro de tarefas (D7): fantasma, véu, `.over`, rolagem automática, demo automática, pré-carga e mensagens completas.
11. Planos: soma `#sxa` (D14), rolagem e contagem do `.pz-tg` (D15), plano selecionável (D16).
12. Tabela de segmentos (S9): `sg-an`/`in` e contagem.
13. Cabeçalho: `.dark` sobre seções escuras (G5), entrada (G2), stagger do mega menu e do drawer (G6, G7).
14. Eva: `evAv`, `evLt` e `evAc`, onda em canvas, ocultar perto do topo no celular (G12, G13).
15. Modal de demonstração com entrada e saída animadas, stagger e check desenhado (G16).
16. IA da home (D11): digitação aleatória, enxame com saltos aleatórios, resposta palavra a palavra e locução.

### P3: ajustes de timing e divergências

17. Prédio final: 2,4 s, `power2.inOut`, stagger 0,12 (S6).
18. Remover a contagem dos números da home, que o original não tinha (S1).
19. Reveal com batch e stagger de 0,08 (G8); cartões com atraso de i × 0,08 s (S4).
20. ~~Seta `.ba-mid` animada duas vezes (S2).~~ Resolvido: a seção passou a usar a `.pnx` original.
21. Barra contínua no passo do celular (D4); vitrine com 2,2 s na primeira pausa e 2,8 s nas seguintes (D8); `.mbar` some no fim da página e desliza (G15).
22. Vídeos tentando tocar com som e autoplay em Carreiras (S11); índice das páginas legais (G18).
23. Grua do login com pêndulo e ciclo contínuo (D20).
24. Zoom de entrada da foto "Quem criou" (S3).

---

## 8. Decisões a tomar antes de implementar

1. **Hero:** voltar à captura real `flx-resumo-3x.webp` e às 16 capturas do celular, como no original, ou manter `HeroFluxScreen` e `PhoneRdoDemo`, as versões em HTML que foram feitas depois?
2. **Áudio das demos:** voltar ao botão único pulsante do original (`.dp-snd`, `.ph-snd`, `.ia-snd`) ou manter o `<audio>` com transcrição atual, que é melhor para acessibilidade?
3. **Exit intent:** 6 s, como no original, ou os 30 s atuais, condicionados à flag de oferta?
4. **`#f3d`:** o original embute o GSAP 3.15 num Shadow DOM. A proposta é portar o efeito para um componente que use o `gsap` 3.13 já instalado, sem Shadow DOM, e manter o mesmo roteiro (`TM`, `D`, `NOS`).
5. **Contagem dos números da home:** remover, como no original?
