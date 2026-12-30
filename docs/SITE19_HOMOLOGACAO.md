# DR.TASKS — SITE19 · auditoria e fechamento sem CRM

**Base:** SITE18 (podcast), SITE17 FIX01 (diretórios Next/downloads), patches SITE12–17 e SITE14 institucional. Data: 29/12/2026.

## Resultado e escopo
- SITE18 no ambiente de Pablo: 36/36 testes; Next 15.5.2 build aprovado; 133/133 páginas estáticas geradas; sem aviso do Autoprefixer.
- SITE19 na reconstrução do repositório: 89/89 testes de regressão focados, auditoria offline sem erros. A configuração Next foi exercitada com as constantes de fase correspondentes; o ambiente de preparação não contém o pacote completo do Next/React. O build real, a hidratação, o navegador e os serviços externos **ainda exigem validação local**.
- Suíte integral na reconstrução: antes, 534/596 (62 falhas); depois, 551/611 (60 falhas). Foram preservados os testes antigos. Três arquivos de teste que não resolviam um import TypeScript agora executam e revelam uma asserção visual histórica adicional. As outras falhas já existiam na base; em grande parte expectativas de versões V104–V132, dos capítulos antigos e do shell anterior. Não se deve classificá-las todas como inválidas sem revisão de UX e acessibilidade. Não há aprovação global da suíte.
- Teste HTTP: script conferido com servidor sintético, 252/252 verificações simuladas. Isso valida o mecanismo do script, **não** o site real.

## Inventário conferido
| Grupo | Quantidade |
| --- | ---: |
| Referências HTML originais | 73 (72 implementadas + referência 404) |
| Páginas canônicas com fonte | 126 |
| Alias compatíveis | 74 (+ /app → /login) |
| Artigos | 25 |
| Materiais | 40 |
| Downloads | 30 |
| Episódios | 10 |
| Mídias com hash conferido | 613 |
| Referências href/src/poster estáticas verificadas | 2.549 |
| Ocorrências externas não consultadas | 88 |

Os números estáticos não equivalem à contagem de páginas geradas pelo Next, nem medem reprodução, contraste, teclado, chamadas a serviços externos ou desempenho em navegador. A inspeção estática percorre as páginas HTML importadas e referências literais TSX, sem executar código antigo. O conteúdo estático importado continua sem scripts/iframes/formulários ativos no HTML. Não houve comparação visual pixel a pixel.

## Mudanças
1. Removido o encaminhamento de captação SITE14 do site e da EVA. GET/POST legado de /api/leads e POST de /api/eva/lead devolvem 410 sem ler corpo, variáveis de CRM ou encaminhar dados. Compatibilidade de rota mantida sem captura. Removidos gateway, hook e atribuição de origem. Nenhuma alteração nos serviços do aplicativo principal ou CRM externo.
2. /demo e /contato: versão direta, rascunho local facultativo e botão de cópia. WhatsApp e e-mail só aparecem com configuração válida; Instagram da referência é fallback. Não inventamos destinatário. Nada é enviado automaticamente; a pessoa inicia a conversa em outro canal. Não existe falsa confirmação de pedido.
3. Parceiros e carreiras: prévias sem cadastro, anexos ou recebimento fictício. Carreiras precisa de canal específico explicitamente habilitado e aprovado. Campanha opcional de janeiro direcionada a /demo; benefício não é garantido sem validação comercial.
4. Corrigidos 25 CTAs de artigos que abriam WhatsApp sem destinatário. Corrigida rota fallback de materiais. Resolução dos alias rejeita propriedades herdadas.
5. Preferências de navegação: aviso dismissível, armazenamento funcional local, reexibição por /cookies; nenhum novo rastreador, publicidade ou analytics. O aviso informa que as categorias opcionais não estão ativadas no código institucional atual. Não representa certificação de conformidade legal.
6. Cabeçalhos globais nosniff e Referrer-Policy; preservados redirects, proteção de downloads, .next-dev/.next, layout do cabeçalho, botão de audiodescrição, coordenação de mídia, podcast e integrações SITE15–16 desligadas por padrão.

## Aplicação
Primeiro faça backup/commit do estado atual (não inclua .env.local). Remova somente o que já foi identificado e revise diferenças caso o check rejeite o patch; não use --reject ou --force.

```bash
cd ~/UPDATE-SITE-DR-TASKS/drtasks-institutional-site
PATCH="$HOME/Downloads/DRTASKS_SITE19_AUDITORIA_FINAL_SEM_CRM.patch"
git apply --check "$PATCH" && git apply "$PATCH"
```

### Validação local
```bash
node scripts/site19-audit.mjs
node --experimental-strip-types --test \
  src/lib/{site19,site14Intake,demoForm,januaryCampaign,v82Extra,v82Final,site12Foundation,site13Details,site17,site18,evaSite16Widget,site15Checkout}.test.ts
npm run build
```

Depois, terminal 1:
```bash
npm run start -- --hostname 127.0.0.1 --port 3099
```
Terminal 2 (na raiz do projeto):
```bash
node scripts/site19-smoke.mjs http://127.0.0.1:3099
```

O smoke usa apenas o servidor local: 126 páginas (status, título, H1, cabeçalhos, noindex), 75 redirects, seis 404 e robots/sitemap, 30 downloads (HEAD), 10 áudios (Range), três respostas dos endpoints aposentados com corpo sintético vazio. Não chama cobrança, chat, voz, nem destinos de terceiros. Se falhar, preserve o log e resolva as diferenças reais em vez de ignorá-las.

## Verificações manuais antes de publicar
- Cabeçalho e CTA em desktop/tablet/mobile, botão circular de narração entre WhatsApp e demonstração conforme referência. Teclado, foco, Escape, menus, contraste, redução de movimento.
- Navegar home, módulos e páginas internas: imagens, vídeos, apresentações, toque e rolagem; testar horizontal overflow em 320/375/768/1024/1440 px. Não considerar aprovado até a validação visual.
- Reproduzir os 10 episódios, pausar, avançar, mudar velocidade se disponível; alternar com audiodescrição e vídeo. Testar busca e filtros editoriais, as 10 calculadoras e abertura dos downloads em leitor apropriado.
- /contato e /demo: copiar mensagem, conferir canais válidos, nenhuma captura ou recibo; /cookies: fechar aviso, recarregar e reexibir. Não digitar dados pessoais reais em ambiente de teste.
- Confirmar oficialmente WhatsApp comercial, e-mail, Instagram, URL pública e URL da aplicação no .env.local. O arquivo .env.site19.example é um modelo, não contém dados privados; não sobrescreva o .env existente. Variáveis NEXT_PUBLIC são públicas e entram no build.
- As antigas variáveis INSTITUTIONAL_* perderam uso no institucional; revisar se há outros serviços que ainda dependem delas antes de remover/revogar credenciais. Não exibir tokens.
- Termos e privacidade são minutas. Confirmar textos institucionais, identidade/políticas, uso efetivo de serviços externos e armazenamento, condições comerciais, preços/planos, parceiros/vagas e alegações de marketing com responsáveis. Não publicar minutas ou alegações sem aprovação.
- Revisar manualmente capturas de tela, vídeos, áudios, PDFs e exemplos do produto para identificar dados pessoais, internos ou comerciais não autorizados. Hash confirma identidade do arquivo, não sua permissão ou conteúdo.
- Checkout e EVA: não ativar serviços reais sem homologação independente em ambiente de teste e aprovações respectivas. Não foram executadas cobranças, transmissão de dados, chamadas de voz ou chat real.
- Verificar disponibilidade externa, canonicals do domínio final, TLS, políticas do host/CDN, imagens sociais e desempenho real na publicação.
- Revisar as 60 falhas históricas com a referência efetivamente aprovada. Não remover asserções sem justificar o que mudou; preservar testes de acessibilidade, mobilidade e comportamento.

**Situação:** SITE19 é um candidato de homologação do site institucional sem CRM; não é autorização para produção.
