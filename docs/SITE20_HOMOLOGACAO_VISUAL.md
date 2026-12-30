# DR.TASKS — SITE20 · responsividade e acessibilidade, sem CRM

Base: SITE19, homologado no computador do Pablo em 29/12/2026: 89/89 testes direcionados e build Next 15.5.2 com 132/132 páginas estáticas; smoke HTTP 252/252 (126 fontes de páginas públicas, 75 redirects, 30 downloads, 10 podcasts).

## Correções implementadas

1. **Cabeçalho e menu:** painel do megamenu imediatamente após seu botão no DOM (Tab entra primeiro no painel); ativação por ponteiro/clique não fecha acidentalmente a prévia; foco, Escape e saída do menu tratados. Cabeçalho muda para drawer até 1280 px para dar espaço aos CTAs, inclusive o áudio. A faixa desktop acima disso mantém a composição existente. Contato/WhatsApp também é acessível no drawer em telas pequenas. Botão circular de narração, textos e identidade preservados.
2. **Drawer móvel:** foco inicial no menu, ciclo pelas opções realmente focáveis, retorno ao botão com Escape, isolamento do restante da página via inert (inclusive lançadores inseridos posteriormente), tratamento de overflow, safe-area e cabeçalho em largura pequena. Não esconde controles utilizando aria-hidden em regiões focáveis.
3. **Navegação:** link de salto ao conteúdo, nativo, em todos os 21 pontos de renderização do main (inclui templates que atendem múltiplas rotas). Mantido id v82-main da home. Skips não são interceptados pelo Lenis.
4. **Motion:** animação de entrada não oculta o HTML antes da hidratação; apenas elementos abaixo da janela ficam pendentes; entrada torna conteúdo visível de forma persistente. Sem exigir interseção de 8% para elementos muito altos. Foco e ausência de IntersectionObserver têm fallback visível. Preferência de movimento reduzido continua respeitada; reveals GSAP também terminam ao focar um elemento interativo, sem trocar a arte/animações aprovadas.
5. **Sobreposições:** blogs, central, podcast e preferências de cookies passam a reservar corretamente a altura do cabeçalho fixo. Aviso de cookies tem altura rolável e posição acima do lançador/CTA móvel, não disputa com drawer ou mini EVA. Não foi aplicado zoom global nem overflow-x:hidden global para mascarar defeitos.
6. **EVA:** cartão mini não modal continua com acesso por Tab; painel expandido usa dialog nativo, foco inicial e retorno ao acionador, isolamento real de fundo, Escape/fechamento pelo mesmo caminho que cancela a conexão e limpa chat; sem chamadas a CRM. Bloqueio de rolagem compartilhado por drawer, demonstração, EVA e episódio do podcast, inclusive quando fecham fora de ordem. Nenhuma mudança de credenciais, checkout ou transmissão de dados.
7. **Narração:** Escape atua no painel focado e não fecha outro componente aberto; ao mover o foco para fora, o painel fecha. Mantida reprodução por clique explícito, player, transcrição e coordenação do SITE13. Nenhum áudio foi substituído.
8. **Demonstração:** foco retorna a um controle visível quando o acionador desaparece (drawer ou oferta); não apresenta oferta de saída sobre diálogo ou drawer ativo.

## Verificação técnica da reconstrução

- Base SITE19 reconstruída a partir do arquivo SITE12 e patches previamente entregues, com a configuração FIX01 que preserva os diretórios Next. A validação dos patches foi executada com git apply --check.
- Testes novos SITE20: sete (bloqueio de rolagem, fallback de reveal, isolamento, seleção de tab stops, associação do megamenu, skip em todos os templates e modal EVA). Suíte focada 116/116. O teste antigo de Escape da EVA foi atualizado para verificar o comportamento equivalente dos dois painéis e o mesmo cancelamento de conexão. A proteção sem CRM não foi removida.
- Suíte integral SITE19: 551/611, 60 falhas. SITE20: 558/618, as mesmas 60 falhas, sem teste histórico excluído; comparação por nomes. Permanecem expectativas anteriores V104–V132 e contratos de módulos antigos que precisam ser diferenciados do layout ativo. Ainda não é uma suíte integral verde.
- Auditoria SITE19: 126 fontes de páginas públicas, 74 aliases + /app, 25 artigos, 40 materiais, 613 mídias por hash, 30 downloads, 10 podcasts, 2550 referências verificadas, zero erros.
- Neste ambiente não estão disponíveis a instalação completa do Next/React nem um binário Chromium utilizável. Os testes de configuração usam as constantes de fase Next correspondentes. O build real e os testes de navegador do novo patch **não foram executados aqui**. O script recebeu verificação de sintaxe, rota de inventário e rejeição de URL externa. Não há validação de screenshots/pixel a pixel, contraste, leitores de tela ou compatibilidade de navegadores concluída.

## Aplicação e teste local

```bash
cd ~/UPDATE-SITE-DR-TASKS/drtasks-institutional-site
PATCH="$HOME/Downloads/DRTASKS_SITE20_ACESSIBILIDADE_RESPONSIVIDADE_SEM_CRM.patch"
git apply --check "$PATCH" && git apply "$PATCH"
```

```bash
node scripts/site19-audit.mjs
node --experimental-strip-types --test \
  src/lib/{site20,headerMegaMenu,siteV82Motion,evaV82Voice,evaV82Launcher,site13Details,site18,site19,site17,site12Foundation,site14Intake,demoForm,januaryCampaign,v82Extra,v82Final,evaSite16Widget,site15Checkout}.test.ts
npm run build
```

Se houver um servidor de produção anterior ativo na porta 3099, pare-o antes de testar o novo build. Terminal 1:

```bash
npm run start -- --hostname 127.0.0.1 --port 3099
```

Terminal 2:
```bash
node scripts/site19-smoke.mjs http://127.0.0.1:3099
npm install --no-save --package-lock=false playwright
npx playwright install chromium
node scripts/site20-browser.mjs http://127.0.0.1:3099 --all --screenshots
```

Playwright é uma dependência opcional do ambiente de homologação: não alteramos package.json nem package-lock.json. Se já estiver instalado, pule a instalação. Caso o navegador não consiga iniciar, confira as dependências do sistema. Não executar o script contra produção.

## Cobertura do teste browser

- Padrão: 22 URLs em 320, 390, 768, 1280, 1440 px (110 combinações) + 8 fluxos; modo --all: 126 páginas em 320 e 1440 px mais amostras nas outras larguras (318 combinações) + 8 fluxos = 326 verificações planejadas.
- Layout: presença de main, H1 e skip link, overflow horizontal, título sob cabeçalho e erros JS.
- Fluxos: skip e disclosure desktop, drawer com entrada/saída de foco, preferências/lançador sem sobreposição, aviso em paisagem, mini/modal EVA sem chamadas a serviços, podcast modal sem reprodução, narração local e página de contato sem JavaScript.
- O script usa navegador local em modo headless e bloqueia requisições externas e APIs. Registra falhas em site20-browser-results/report.json; --screenshots grava a janela das falhas. Não confirma estética, contraste, mídia completa, leitores de tela ou todas as interações dos módulos. Nenhuma API de pagamentos ou chat é acionada. Não digitar dados privados.
- Rodar uma conferência manual vista por vista com a referência: cabeçalho, animações, conteúdo das telas de produto, responsividade em dispositivos reais, controles de mídia, contraste, navegação teclado e itens comerciais/legal pendentes de SITE19.

**Situação:** candidato SITE20 com testes estáticos e direcionados aprovados. A aprovação do build e da navegação real depende da execução local. O CRM continua fora do escopo.
