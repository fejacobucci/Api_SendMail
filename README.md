# Api_SendMail

API de disparo automático de e-mails transacionais (ex.: confirmação de compra), disparada assim que um usuário finaliza uma compra na plataforma. Toda a configuração do e-mail de origem (SMTP, remetente, template padrão) é parametrizável via JSON — nada fica fixo no código. O conteúdo enviado também é configurável por requisição; o único dado sempre fixo é o destinatário, que é o e-mail do comprador.

Pensada para ser integrada a sites construídos com **Lovable AI** (via Supabase Edge Functions ou qualquer backend server-side).

## Documentação completa

Toda a documentação de integração — endpoints, autenticação, formato de configuração, exemplos de código para Lovable/Supabase, deploy e segurança — está em:

[`docs/API_DOCUMENTATION.md`](./docs/API_DOCUMENTATION.md)

## Início rápido

```bash
npm install
cp .env.example .env               # preencha API_KEY, SMTP_USER, SMTP_PASS
npm run dev                        # http://localhost:3000
```

```bash
npm run build && npm start         # produção
```

## Estrutura

```
src/
  server.ts            # bootstrap
  app.ts                # configuração do Express (middlewares, rotas)
  routes/                # definição das rotas
  controllers/           # camada HTTP (validação, respostas)
  services/               # regra de negócio (envio de e-mail, template)
  middlewares/            # autenticação por API Key, tratamento de erros
  config/                 # carregamento/validação do JSON de configuração
  schemas/                # validação (zod) do corpo das requisições
  types/                  # tipos TypeScript compartilhados
config/
  email.config.json           # configuração do e-mail de origem (remetente, SMTP, template padrão)
  email.config.example.json   # modelo de referência
docs/
  API_DOCUMENTATION.md   # documentação completa de integração
```
