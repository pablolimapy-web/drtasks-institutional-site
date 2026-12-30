# SITE17 — Blog e Central de Inteligência sem CRM

## Aplicar e validar

Requer a base em que SITE12, SITE13 + FIX01, SITE15 e SITE16 foram aplicados, com os 488 ativos SITE12 já importados. Compatível também com SITE14 institucional. Não aplicar o patch CRM. FIX01 é o patch completo, substitui SITE17 original não aplicado, e preserva a função de configuração por fase, .next-dev e .next. Os redirecionamentos do registro SITE12 são integrados à configuração local.

Na raiz do projeto institucional:

```bash
PATCH="$HOME/Downloads/DRTASKS_SITE17_FIX01_BLOG_CENTRAL_REBASE.patch"
git apply --check "$PATCH" && git apply "$PATCH"

python3 scripts/import-site12-assets.py --check
node --experimental-strip-types --test src/lib/site17.test.ts src/lib/site12Foundation.test.ts
npm run test:unit
npm run build
npm run dev
```

Se os ativos não estiverem presentes, executar `python3 scripts/import-site12-assets.py "$HOME/Downloads/Site_Dr_Tasks_completo_2026-12-22.zip"` e conferir novamente.

## Rotas e conteúdo

- /blog, 25 páginas /blog/[slug] (12 comparativos, 5 guias para engenheiros, 4 para arquitetos e 4 para estudantes).
- /materiais-gratuitos, 40 páginas /materiais-gratuitos/[slug] (8 calculadoras, 2 diagnósticos, 14 modelos de planilha, 5 guias, 3 checklists, 2 modelos de documento, 6 kits).
- 67 rotas estáticas indexáveis, canônicas, Open Graph, navegação de rodapé e menu móvel. Slugs não catalogados retornam 404. URLs antigas dos artigos e dos dois índices redirecionam para as páginas novas via registro SITE12. Os hashes legados da Central são resolvidos por slug conhecido e NUNCA como URL arbitrária.
- Busca sem acento, por múltiplos termos, filtros combináveis, contagem e estado vazio.
- Preservação do texto dos artigos, tabelas, FAQ, links de fonte, imagens, vídeos e os áudios fornecidos para blog/artigos. As animações ornamentais e scripts antigos não são executados. O visual foi adaptado às páginas Next, não é cópia pixel a pixel. Os áudios usam o botão de narração existente; não foram transcritos nem regravados.
- Seis simuladores de preço nos comparativos a partir dos dados de referência de 18/12/2026; resultados identificados como estimativa histórica, não cotação. Conferir planos, preços de terceiros e claims legais/financeiros antes de publicar.
- Calculadoras e diagnósticos locais: nenhuma requisição de cadastro, nenhum envio de entradas/resultado por e-mail, nenhum CRM. Imprimir/salvar resultado em PDF pelo navegador.

## Downloads

A referência não contém os PDF, DOCX ou XLSX originais. Para viabilizar os fluxos sem falsificar os formatos, disponibilizamos 30 arquivos iniciais: 14 CSV com estrutura editável e sem fórmulas nem abas, 10 HTML para ler/imprimir/salvar em PDF, 6 ZIP com os respectivos membros alternativos. A tela faz a distinção explícita. Alguns guias/modelos correspondem à prévia editorial fornecida, não à versão final completa. Os arquivos oficiais precisam ser entregues, revisados e substituídos na Central antes de anunciar PDF preenchível, Excel com fórmulas, Word etc. Não há desbloqueio por e-mail nem captação.

Os downloads são públicos e estáticos, com Content-Disposition attachment, noindex, nosniff e CSP restritiva. O site não usa srcdoc, iframe ou execução dos scripts comprimidos originais. O importador reprodutível `scripts/import-site17-editorial.py` usa a referência ZIP e lxml para extrair e limpar apenas o conteúdo estático. O ZIP de entrada não é distribuído pelo site. A aplicação em produção não depende do importador nem de lxml.

## Homologação manual em desktop e celular

1. Visitar /blog. Filtrar categoria e buscar "orcamento"; limpar filtros; abrir um artigo de cada público. Confirmar leitura completa, links, vídeo sob ação do visitante, voltar ao índice e áudio no header.
2. Nos seis comparativos com simulador, variar número de pessoas, obras e recursos; testar restrições. Conferir aviso de referência histórica e link para /planos.
3. Visitar /materiais-gratuitos. Usar filtros/contagem e abrir os 40 detalhes, conferir capas, links para módulos, relacionados e as seis composições de kit. Testar URL /materiais-gratuitos.html#page=calculadora-bdi.html.
4. Testar cada calculadora com exemplo inicial, valores válidos, campos vazios, texto inválido e denominador zero. Nos diagnósticos, deixar uma pergunta sem resposta e preencher todas. Conferir recomendações, restaurar exemplo, imprimir resultado. Confirmar ausência de requisições para CRM/provedor de IA/resultados.
5. Baixar CSV, HTML e ZIP; conferir conteúdo/formatos e membros, abrir HTML/PDF via impressão. Confirmar não haver promessas de arquivos originais inexistentes.
6. Verificar /sitemap.xml, canônicas e OG, páginas legadas, 404 para slug inexistente, acessibilidade teclado, redução de movimento, dimensões móveis, tabelas e navegação.
7. Conferir regressões no header, checkout, áudio e EVA. Enquanto a chamada EVA estiver ativa, vídeo do blog com áudio não deve se sobrepor.

## Resultados

Testes específicos SITE17: 19/19. Suíte SITE16 sem SITE14: 500/562; com SITE17: 519/581. Com SITE14: 504/566; com SITE17: 523/585. Mesmos 62 nomes de falha antes/depois nas duas bases. O build completo do Next e a renderização em navegador NÃO puderam ser executados no executor: dependências não instaladas e Next ausente. Validar localmente antes de publicar.
