# SITE02 — Homepage v82

Pré-requisito: SITE01 aplicado e mídias importadas (`python3 scripts/import-site-v82.py '/caminho/Dr Tasks Site v82.zip'`). A página `/` utiliza os componentes `src/components/home-v82`, com estilos limitados à nova Home. As páginas antigas e integrações permanecem no projeto.

O conteúdo segue as 11 seções do `index.html` do ZIP original, com seus recursos locais. As interações usam React, IntersectionObserver e Web Animations, sem copiar os scripts globais do protótipo. A redução de movimento do sistema é respeitada.

Os CTAs de demonstração reutilizam `DemoForm` e sua configuração real, incluindo os campos existentes. O atendimento e os destinos ainda não migrados seguem a configuração e o registro de rotas do SITE01. A oferta de dois meses gratuitos e as alegações de economia devem ser aprovadas comercialmente antes de ativar, respectivamente, `NEXT_PUBLIC_V82_LAUNCH_OFFER=true` e `NEXT_PUBLIC_V82_VERIFIED_SAVINGS=true`. Revisar também indicadores, depoimentos e conteúdo dos vídeos antes de publicar.

## Validação

```sh
node --experimental-strip-types --test src/lib/homeV82.test.ts src/lib/demoForm.test.ts src/lib/headerMegaMenu.test.ts
npm run test:unit
npm run build
npm run dev
```

Os testes estáticos que exigiam a montagem da composição anterior foram adaptados à nova Home. A suíte unitária mantém as 62 falhas preexistentes do SITE01 (mesmos nomes). Não houve execução completa do Next.js no ambiente de preparação, que não possui suas dependências. Homologar no navegador as dimensões, animações, links, formulário real e responsividade antes do deploy.
