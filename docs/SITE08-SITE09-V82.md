# SITE08–09 — acesso institucional e homologação técnica

Base: `DRTASKS_SITE_INSTITUCIONAL_BASE_ATUAL.tar(1).gz` com os patches SITE03/04 e SITE05/06/07. Referência visual: `entrar.html` do ZIP v82.

## Acesso
- `/login`: composição 38,2% / 61,8%, prancha SVG original, tema claro/escuro e animação finita com opção de pausa e respeito a movimento reduzido. O login de produção permanece no Laravel (rotas GET `/login` e `/forgot-password` confirmadas no TAR `DRTASKS_LOGIN_BASE_ATUAL.tar.gz`).
- Configure `NEXT_PUBLIC_APP_URL` com o endereço-base oficial da aplicação, sem parâmetros nem credenciais. Padrão do projeto: `https://app.drtasks.com.br`. HTTPS obrigatório, exceto localhost/loopback para desenvolvimento.
- O site não coleta credenciais, não replica autenticação, não cria sessão, não envia códigos, não declara sucesso de login. O fluxo real, incluindo 2FA, recuperação e CSRF, continua exclusivamente na aplicação. A página de acesso institucional não é uma cópia do formulário do protótipo. `/app` passa a encaminhar a `/login`.

## Homologação técnica
- A rota de prévia `/planos` não redireciona mais para `/demo`. Continua noindex e sinalizada como prévia, sem cobrança.
- Sitemap combina rotas públicas antigas e as 33 novas; login, checkout e páginas em minuta ficam fora. Não declara datas artificiais de modificação.
- Ajustes pontuais dos três avisos Autoprefixer (alinhamento flex). Sem alterações nas regras comerciais ou no dimensionamento das demais páginas.

```sh
node --experimental-strip-types --test src/lib/v82Final.test.ts src/lib/v82Extra.test.ts src/lib/v82Pages.test.ts src/lib/headerMegaMenu.test.ts src/lib/homeV82.test.ts src/lib/demoForm.test.ts src/lib/legacyRoutes.test.ts src/lib/seo.test.ts
npm run build
npm run start
# Em outro terminal, na raiz do site:
node scripts/verify-site-v82.mjs http://localhost:3000
```

O smoke test verifica as 45 páginas da referência (404 via rota inexistente) e sitemap: códigos HTTP, h1, noindex das prévias, ausência de campo de senha no institucional. Não envia formulários, não faz login e não substitui teste visual ou homologação de acessibilidade. A autenticação deve ser conferida no aplicativo real com uma conta autorizada.

## Pendências antes de publicar
- Build e smoke test no ambiente com dependências instaladas; comparação visual das páginas em desktop e mobile. Sem aprovação visual automática.
- Revisar oferta, preços, textos de economia, vagas e comissões; integrar Asaas, parceiros e carreiras, preencher e revisar documentos legais. Formulários sem integração permanecem desabilitados.
- A suíte histórica ainda contém 62 falhas preexistentes (principalmente estrutura antiga da Home e testes legados). Não remover testes ou ignorar falhas para simular aprovação global.
- Confirmar domínio oficial e fluxo de login/2FA/recuperação no Laravel em produção. Não foi realizado teste de autenticação real neste ambiente.
