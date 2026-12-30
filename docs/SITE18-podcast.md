# SITE18 — Podcast institucional sem CRM

## Aplicação

Base: SITE12 + campanha de janeiro (quando aplicável), SITE13/FIX01, SITE15, SITE16 e SITE17/FIX01 aprovados, incluindo a configuração por fase em next.config.mjs. O SITE14 institucional é opcional. Não instalar o CRM.

```bash
cd ~/UPDATE-SITE-DR-TASKS/drtasks-institutional-site
PATCH="$HOME/Downloads/DRTASKS_SITE18_PODCAST_SEM_CRM.patch"
git apply --check "$PATCH" && git apply "$PATCH"
python3 scripts/build-site18-podcast.py
node --experimental-strip-types --test src/lib/site18.test.ts src/lib/site17.test.ts src/lib/site12Foundation.test.ts
npm run build
npm run dev
```

O patch binário contém os dez MP3 independentes; **não** exige FFmpeg, novo pacote npm, novo serviço ou cadastro para uso. O arquivo original e as capas continuam nas pastas SITE12. Apenas para reconstrução deliberada dos cortes, execute `python3 scripts/build-site18-podcast.py --regenerate` (requer ffmpeg/ffprobe instalados; reescreve clipes e manifesto). O importador SITE12 continua responsável pelo original e pelas capas.

## Entrega

- Rota estática /podcast, URL legada /podcast.html, canonical, Open Graph, sitemap; acesso pelo rodapé, menu móvel, blog e central de materiais. A barra principal desktop, incluindo narração das páginas que têm áudio, permanece com o mesmo layout.
- Referência visual fornecida: hero escuro com a imagem do Mestre Zé/EVA, catálogo escuro, três temporadas, filtro, busca e cards, seção do formato, canais oficiais, links de conteúdo e demonstração. Implementação React com CSS isolado, não importação dos scripts legados.
- Dez pautas com títulos, descrições, caracteres fictícios, categorias, perguntas de abertura e tópicos originais. Temporadas 2 e 3: em breve. Episódio 02: prévia. Episódio 10: especial de encerramento.
- Cada episódio utiliza um arquivo MP3 isolado cortado por cópia dos frames do áudio fornecido, sem nova voz, sem música gerada e sem reencodar o conteúdo. Cada arquivo tem duração e SHA-256 documentados. Assim o seek e replay nativos não cruzam os limites do episódio.
- Player apenas após ação; play/pause, seek, volume e replay nativos. Modal nativo com Escape, fechamento externo, retorno de foco, pausa ao fechar, seleção/compartilhamento de link #episodio=slug validado. Nenhum autoplay. Não há abertura em vídeo nem transcrição completa fornecidas na referência; não foram inventadas ou anunciadas.
- Coordenação com áudio de narração, vídeos e chamada EVA por meio do atributo data-site13-audio, com tratamento adicional de volumechange. Mantém desativada toda integração CRM.
- CSS SITE17: align-items:flex-end em vez de end para resolver o aviso de compatibilidade informado no build; não foi adicionado type:module ao package.json, pois o aviso de Node era informativo e essa alteração global não é necessária.

## Inventário da mídia

| EP | Convidado | Duração aproximada | Estado |
|---|---|---:|---|
| 01 | Renata | 7:32 | Episódio em áudio |
| 02 | Mestre Zé | 5:23 | Prévia |
| 03 | Camila | 5:53 | Episódio em áudio |
| 04 | Marcos | 5:55 | Episódio em áudio |
| 05 | Diego | 6:07 | Episódio em áudio |
| 06 | Paula | 6:10 | Episódio em áudio |
| 07 | André | 6:15 | Episódio em áudio |
| 08 | Ricardo | 6:28 | Episódio em áudio |
| 09 | Juliana | 7:11 | Episódio em áudio |
| 10 | Helena | 7:39 | Especial |

## QA

- SITE17 no ambiente do usuário: 26/26 testes e build Next.js 15.5.2 com 132 páginas concluído; aviso de CSS tratado neste patch.
- Reconstrução local de SITE17/FIX01: suíte completa 520/582; com SITE18, 530/592, mesmos 62 nomes de falha anteriores. Os testes de fundação/configuração rodam com fixture das constantes de fase do Next, pois o executor não possui as dependências do projeto. Testes específicos e regressivos SITE12/SITE17/SITE18: 36/36. Os dez arquivos foram inspecionados com ffprobe, validados por SHA-256 e decodificados completamente sem erro por FFmpeg.
- O build real e renderização/interação em navegador ainda precisam ser executados na máquina do usuário. Não houve audição humana integral dos 65 minutos; os limites foram reproduzidos a partir do catálogo da referência e conferidos tecnicamente. Links de redes sociais preservados do HTML fornecido, sem confirmação externa de disponibilidade.

### Homologação no navegador

1. Entrar em /podcast, verificar hero e dez cards; buscar "orcamento", "Renata margem", "rdo previa"; combinar categoria e busca e testar resultado vazio.
2. Alternar temporadas 1/2/3 por clique e teclado (setas/Home/End), verificando que apenas a primeira oferece episódios.
3. Abrir cada episódio, confirmar capa, pauta, pergunta de abertura, convidado fictício e módulo relacionado. Reproduzir, pausar, buscar próximo ao final, replay e fechar por X/Escape/clique externo. Não deverá avançar para outro episódio.
4. Reproduzir a prévia RDO e confirmar o aviso; abrir o especial de encerramento. Testar o compartilhamento e abrir diretamente /podcast#episodio=rdo; slug não catalogado não abre modal.
5. Com EVA em chamada, tentar reproduzir o podcast; verificar que a mídia permanece pausada. Em seguida encerrar a chamada e iniciar a mídia pelo controle. Abrir e fechar em celular, alternar aba do navegador, testar tecla Tab e retorno de foco; garantir que nenhuma mídia continua após sair.
6. Conferir /podcast.html, /sitemap.xml, blog, central, rodapé e menu móvel. Revisar todos os nove episódios completos e a prévia quanto ao conteúdo antes da publicação.
