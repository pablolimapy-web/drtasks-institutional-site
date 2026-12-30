# SITE16 — EVA institucional sem CRM

## Aplicação

Requer SITE12, campanha de janeiro, SITE13, FIX01 do áudio e SITE15. Compatível também com o SITE14 institucional já aplicado. Não requer instalação ou execução do CRM. Nenhum pacote NPM novo.

`npm run dev` para desenvolvimento. `npm run build` antes de publicar.

`node --experimental-strip-types --test src/lib/eva*.test.ts src/lib/site13Details.test.ts` para testar a EVA e a continuidade da audiodescrição. `npm run test:unit` para toda a suíte.

## Variáveis e configuração segura

Mesclar, sem substituir o .env.local, as variáveis relevantes de .env.site16.example. Não enviar o arquivo real ao Git nem expor a chave privada no cliente.

- Sem configuração: guia institucional por texto (identificado como resposta predefinida), demonstrações públicas, planos e contato comercial.
- IA de texto: VAPI_PRIVATE_API_KEY (servidor), VAPI_ASSISTANT_ID (servidor), EVA_PUBLIC_CHAT_ENABLED=true e EVA_PUBLIC_ORIGIN (origem pública exata; em homologação, http://localhost:3000). A chave privada nunca usa NEXT_PUBLIC.
- Voz: NEXT_PUBLIC_VAPI_PUBLIC_KEY, NEXT_PUBLIC_VAPI_ASSISTANT_ID, NEXT_PUBLIC_EVA_VOICE_ENABLED=true. O identificador deve apontar a uma assistente comercial, não a uma agente operacional autenticada. HTTPS/localhost, dispositivo e permissão do microfone são necessários.
- WhatsApp: NEXT_PUBLIC_EVA_WHATSAPP_NUMBER conforme configuração existente. Se ausente, o contato usa /demo. Nenhum dado de conversa é inserido no link.
- Alterações de NEXT_PUBLIC exigem reiniciar a aplicação no desenvolvimento e novo build na implantação.

**Antes de ativar em produção**, confira no painel da Vapi a assistente exclusivamente pública, instruções, fontes, limites de duração, orçamento, origens permitidas, ferramentas e retenção de dados. Desative ferramentas de CRM, captação, criação de agendamento, acesso ERP e chamadas/consultas com dados internos. O frontend só reage a mostrar_modulo e encaminhar_whatsapp (sugestão de contato, clique do visitante obrigatório); isso não controla ferramentas hospedadas no provedor. A limitação por processo da API não substitui proteção antiabuso distribuída no proxy/provedor (quota e limites por IP). Não habilitar sem essa configuração. Rever a minuta de privacidade com a empresa e confirmar tratamento/retenção efetivos do provedor e informações da empresa antes da publicação; o patch não valida requisitos legais ou termos do provedor.

## Contratos

POST /api/eva/chat: {input, previousChatId?}, máximo 4.000 caracteres, corpo até 24 KB; previousChatId é token assinado de 30 minutos devolvido pela própria API, não ID bruto do provedor. A API fixa tenant institucional, não usa tenant/assistant/tools enviados pelo cliente, aplica limite por processo e timeout no upstream. Erros externos não são repassados. POST /api/eva/lead: 410, sem repasse, mesmo com as antigas variáveis definidas.

O guia de contingência não se apresenta como IA. O próprio widget não grava transcrição em armazenamento persistente nem encaminha dados ao CRM; o provedor pode processar e reter informações conforme suas configurações. Fechar o widget cancela a requisição e limpa a sessão local; reduzir o painel conserva a sessão. O Vapi SDK controla as chamadas, com estados baseados nos seus eventos. O limite local de dez minutos é complementar ao limite no provedor, não uma garantia de encerramento remoto.

## Homologação manual

1. Desabilitado: abra a EVA pelo launcher e pela home. Não deve abrir microfone sozinho. Digite "Me mostra o financeiro"; demonstração deve abrir e a resposta deve indicar guia predefinido. Teste a navegação para planos e contato, com e sem WhatsApp configurado.
2. Texto habilitado: envie duas perguntas distintas e confirme respostas e continuidade. Simule erro do provedor e confirme fallback explícito. Feche durante a resposta; nenhuma resposta deve reabrir a janela. Reabra, confira conversa nova.
3. Voz habilitada: negue a permissão do microfone e confirme opção de texto. Depois permita, teste chamada, silenciar/reativar microfone, transcrição e onda sonora; "Ao vivo" somente quando o SDK confirma conexão. Feche antes de conectar e verifique se o microfone é desligado; teste encerrar, iniciar outra chamada e expiração de tempo.
4. Durante voz, tente iniciar a audiodescrição; não deve sobrepor a voz. Após encerrar, deve poder reproduzi-la novamente. Confirmar desktop e mobile, teclado, redução de movimento e saída de página.
5. Confirme no Network que nenhuma chamada para /api/eva/lead, endpoint de CRM, ou envio de transcrição ao WhatsApp acontece. Verifique /api/eva/lead retorna 410. Confirme no provedor que nenhuma ferramenta privada ou de CRM é acionada.
