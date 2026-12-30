# SITE01 — Fundação institucional v82

Origem: `index.html` e diretórios `img`, `vid` e `fonts` de `Dr Tasks Site v82.zip`. A entrega substitui somente o cabeçalho e rodapé compartilhados; a Home e as páginas de conteúdo continuam existentes. O CSS novo usa prefixo `v82-` e tokens `--v82-*` para não importar os resets globais do protótipo. O logotipo tipográfico segue o protótipo. A rota de demonstração e a EVA não são alteradas.

## Instalação

Após aplicar o patch, execute a partir da raiz do repositório:

```sh
python3 scripts/import-site-v82.py "$HOME/Downloads/Dr Tasks Site v82.zip"
npm ci
npm run build
```

O importador confere SHA-256 de todos os 331 arquivos antes da escrita, preserva mídias antigas, rejeita sobrescritas divergentes e é idempotente. Não importa HTML executável ou bibliotecas JS do protótipo. Os arquivos ficam em `public/v82/{img,vid,fonts}`; devem acompanhar o deploy. O ZIP original é necessário; as mídias não estão embutidas no patch.

## Navegação progressiva

`src/lib/siteV82.ts` centraliza os rótulos e destinos do protótipo. Destinos que ainda não existem são exibidos como indisponíveis, sem navegação para páginas 404. Os módulos já existentes usam rotas ou âncoras atuais; IA aponta à seção atual da Home e Preço mantém `/planos` (redirecionamento existente à demonstração). Nas fases seguintes, atualizar o mapa para as páginas dedicadas, em vez de duplicar o menu. O botão de WhatsApp usa a mesma variável pública da EVA (`NEXT_PUBLIC_EVA_WHATSAPP_NUMBER`); sem número configurado, oferece Contato. Dados legais fictícios não são publicados.

## Validação

```sh
node --experimental-strip-types --test src/lib/headerMegaMenu.test.ts src/lib/homeResponsiveFramingV127.test.ts src/lib/heroHoverV41.test.ts src/lib/heroPolishV40.test.ts
npm run test:unit
npm run build
```

Testes específicos são verificações de contratos e estrutura, não testes de navegador. Comparar visualmente menu fechado/aberto, foco de teclado, Escape, navegação móvel, CTA e rodapé em 1440, 1024, 768 e 390 px. Conferir também as rotas existentes e a EVA. A migração da Home, módulos, segmentos, comercial, parceiros e autenticação continua fora desta etapa.
