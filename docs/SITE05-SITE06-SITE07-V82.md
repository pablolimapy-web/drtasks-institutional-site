# SITE05–07 — páginas IA, comercial e institucional

Base: TAR atualizado do site + SITE03/SITE04. Referência: Dr Tasks Site v82.zip, HTMLs ia, precos, contratar, sobre, parceiros, carreiras, privacidade, termos, obrigado e 404. As rotas Next existentes /planos, /checkout, /sobre, /privacidade e /termos foram preservadas. /ia, /parceiros, /carreiras e /obrigado são novas; not-found.tsx trata erros 404. Nenhuma alteração no login nesta etapa.

## Interações
- IA: treze exemplos estáticos de dados fictícios, seleção via teclado, capturas e geometrias originais, ciclo quando visível, pausa em movimento reduzido. A EVA real continua no widget compartilhado.
- Preços e contratação: valores de referência (R$ 399 anual, R$ 499 mensal, oito extras, R$ 29 por usuário extra), comparação de ferramentas e resumo mensal. Não é oferta ativa. Sem integração Asaas, sem envio de dados, sem cobrança.
- Parceiros: simulador de comissão original; não é promessa de rendimento nem inscrição efetiva. Formulário apenas visual. Carreiras: vídeo com controles nativos e escolha de vaga, formulário e currículo desabilitados.
- Termos e privacidade: minutas v82, dados reais da pessoa jurídica e revisão pendentes. Comercial, carreiras e minutas sinalizados noindex e fora do sitemap. Não publicar como termos válidos.
- Obrigado: visita direta neutra; link após sucesso do transporte comercial existente, marcador de sessão temporário sem dados pessoais. Não é comprovante de pagamento. A tela 404 usa o mecanismo do Next.

## Homologação
`node --experimental-strip-types --test src/lib/v82Extra.test.ts src/lib/v82Pages.test.ts src/lib/headerMegaMenu.test.ts src/lib/homeV82.test.ts src/lib/demoForm.test.ts`

`npm run build` e conferência visual no navegador são necessários. Sem novas dependências. Antes de liberar aquisição real: aprovar condições e ofertas, integrar pagamento com preços validados no servidor, ligar endpoints de parceiros e recrutamento, conferir a política de dados, vagas e textos. Não usar scripts de formulário simulados do protótipo.
