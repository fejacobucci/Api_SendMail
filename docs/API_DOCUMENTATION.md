# API de Disparo Automático de E-mails — Documentação de Integração

> **Este documento é a fonte de verdade para integrar esta API a um site/aplicação construído com o Lovable AI (ou qualquer outro backend).**
> Ele foi escrito para ser consumido tanto por desenvolvedores humanos quanto por uma IA de integração (ex.: Lovable AI gerando uma Edge Function).

---

## 1. O que esta API faz

Sempre que um usuário finaliza uma compra na plataforma do cliente, o backend do site deve chamar esta API para disparar automaticamente um e-mail transacional (ex.: confirmação de compra) para o e-mail do comprador.

Características principais:

- **Remetente 100% configurável via JSON** (`config/email.config.json`): servidor SMTP, credenciais, nome/e-mail de exibição do remetente e template padrão. Nada disso fica fixo no código-fonte.
- **Conteúdo do e-mail configurável por requisição**: assunto, corpo (HTML/texto) e variáveis podem ser sobrescritos a cada chamada, ou usar o template padrão definido no JSON.
- **O único campo obrigatoriamente fixo é o destinatário**: sempre o e-mail do usuário que fez a compra (`destinatario` no corpo da requisição).
- **Autenticação simples via chave de API** (header `X-API-Key`), pensada para ser chamada a partir de um backend/edge function — nunca diretamente do navegador do usuário final.

---

## 2. Arquitetura e fluxo

```
Usuário compra no site (Lovable)
        │
        ▼
Backend do site / Supabase Edge Function
  (recebe confirmação de pagamento)
        │  POST /api/v1/send-purchase-email
        │  Header: X-API-Key: <chave secreta>
        ▼
   Esta API (Node.js + Express)
        │
        ├─ Lê config/email.config.json (remetente, SMTP, template padrão)
        ├─ Aplica variáveis {{nomeCliente}}, {{nomeProduto}}, etc.
        ├─ Envia via SMTP (Nodemailer)
        └─ Registra log em logs/emails.log
        │
        ▼
   E-mail chega na caixa de entrada do comprador
```

**Importante:** esta API deve ser chamada a partir de um ambiente server-side (Edge Function do Supabase, backend do site, webhook de gateway de pagamento, etc.), nunca diretamente do código JavaScript que roda no navegador do cliente — isso exporia a `API_KEY` publicamente.

---

## 3. Instalação e execução local

```bash
npm install
cp .env.example .env        # preencher as variáveis (ver seção 4)
cp config/email.config.example.json config/email.config.json  # já vem pronto com placeholders
npm run dev                 # ambiente de desenvolvimento (hot reload)

# produção:
npm run build
npm start
```

Requisitos: Node.js 18 ou superior.

---

## 4. Variáveis de ambiente (`.env`)

| Variável | Obrigatória | Descrição |
|---|---|---|
| `PORT` | Não (padrão `3000`) | Porta HTTP da API. |
| `API_KEY` | **Sim** | Chave secreta que deve ser enviada no header `X-API-Key` em toda requisição autenticada. Gere um valor forte, ex.: `openssl rand -hex 32`. |
| `EMAIL_CONFIG_PATH` | Não (padrão `config/email.config.json`) | Caminho do arquivo JSON de configuração do e-mail. Permite ter arquivos diferentes por ambiente (staging/produção). |
| `SMTP_USER` | Sim (usada pelo JSON) | Usuário/e-mail de autenticação no servidor SMTP. Referenciado dentro do JSON como `"${SMTP_USER}"`. |
| `SMTP_PASS` | Sim (usada pelo JSON) | Senha (ou senha de app) do servidor SMTP. Referenciado dentro do JSON como `"${SMTP_PASS}"`. |
| `RATE_LIMIT_MAX_PER_MINUTE` | Não (padrão `60`) | Limite de requisições por minuto por processo, proteção simples contra abuso. |

Nunca commitar o arquivo `.env` real — apenas `.env.example`.

---

## 5. Configuração do e-mail de origem (`config/email.config.json`)

Todo o comportamento do **remetente** e o **template padrão** de e-mail ficam neste arquivo JSON — nada fica hardcoded no código. Segredos (usuário/senha SMTP) não devem ser escritos em texto puro no JSON: use a sintaxe `"${NOME_DA_VARIAVEL}"`, que é resolvida automaticamente a partir das variáveis de ambiente em tempo de execução.

```json
{
  "smtp": {
    "host": "smtp.gmail.com",
    "port": 587,
    "secure": false,
    "auth": {
      "user": "${SMTP_USER}",
      "pass": "${SMTP_PASS}"
    }
  },
  "from": {
    "name": "Minha Loja",
    "email": "contato@minhaloja.com.br"
  },
  "replyTo": null,
  "defaultTemplate": {
    "subject": "Recebemos sua compra, {{nomeCliente}}!",
    "bodyHtml": "<h2>Obrigado pela sua compra, {{nomeCliente}}!</h2><p>Produto: {{nomeProduto}}</p><p>Valor: R$ {{valor}}</p>",
    "bodyText": "Obrigado pela sua compra, {{nomeCliente}}! Produto: {{nomeProduto}} - Valor: R$ {{valor}}"
  }
}
```

### Campos

| Campo | Tipo | Descrição |
|---|---|---|
| `smtp.host` | string | Servidor SMTP (ex.: `smtp.gmail.com`, `smtp.sendgrid.net`, `email-smtp.us-east-1.amazonaws.com`). |
| `smtp.port` | number | Porta SMTP (`587` para TLS, `465` para SSL). |
| `smtp.secure` | boolean | `true` para porta 465 (SSL direto), `false` para 587 (STARTTLS). |
| `smtp.auth.user` / `smtp.auth.pass` | string | Credenciais SMTP. Recomendado usar `"${SMTP_USER}"` / `"${SMTP_PASS}"`. |
| `from.name` | string | Nome de exibição do remetente. |
| `from.email` | string | E-mail do remetente. |
| `replyTo` | string \| null | E-mail padrão de resposta (opcional). Pode ser sobrescrito por requisição. |
| `defaultTemplate.subject` | string | Assunto padrão, aceita variáveis `{{nome}}`. |
| `defaultTemplate.bodyHtml` | string | Corpo HTML padrão do e-mail. |
| `defaultTemplate.bodyText` | string (opcional) | Versão em texto puro (fallback para clientes de e-mail sem suporte a HTML). |

Trocar de provedor SMTP (Gmail, SendGrid, Amazon SES, Mailtrap, servidor próprio, etc.) é feito **apenas editando este JSON**, sem alterar código.

---

## 6. Autenticação

Todas as rotas, exceto `GET /api/v1/health`, exigem o header:

```
X-API-Key: <valor da variável de ambiente API_KEY>
```

Requisições sem o header ou com valor incorreto recebem `401 Unauthorized`.

---

## 7. Endpoints

Base URL: `https://<seu-dominio-ou-host>/api/v1`

### 7.1. `GET /health`

Verifica se a API está no ar. Não exige autenticação.

```bash
curl https://sua-api.com/api/v1/health
```

```json
{ "success": true, "status": "ok", "timestamp": "2026-08-05T21:00:00.000Z" }
```

---

### 7.2. `POST /send-purchase-email`

Endpoint principal: dispara o e-mail transacional para o comprador.

**Headers**

```
Content-Type: application/json
X-API-Key: <sua chave>
```

**Corpo da requisição**

| Campo | Tipo | Obrigatório | Descrição |
|---|---|---|---|
| `destinatario` | string (e-mail) | **Sim** | E-mail do usuário que fez a compra. É sempre o único destino do e-mail. |
| `variaveis` | objeto `{ [chave]: string \| number }` | Não | Valores usados para substituir `{{chave}}` no assunto/corpo do template (padrão ou sobrescrito). |
| `template.subject` | string | Não | Sobrescreve o assunto padrão só para esta chamada. |
| `template.bodyHtml` | string | Não | Sobrescreve o corpo HTML padrão só para esta chamada. |
| `template.bodyText` | string | Não | Sobrescreve o corpo em texto padrão só para esta chamada. |
| `anexos` | array de anexos (máx. 10) | Não | Ver formato abaixo. |
| `replyTo` | string (e-mail) | Não | Sobrescreve o `replyTo` padrão só para esta chamada. |

Formato de cada item de `anexos`:

```json
{
  "filename": "recibo.pdf",
  "content": "<conteúdo em base64>",
  "encoding": "base64",
  "contentType": "application/pdf"
}
```

**Exemplo — usando apenas o template padrão do JSON, passando só as variáveis:**

```bash
curl -X POST https://sua-api.com/api/v1/send-purchase-email \
  -H "Content-Type: application/json" \
  -H "X-API-Key: SUA_CHAVE_SECRETA" \
  -d '{
    "destinatario": "comprador@example.com",
    "variaveis": {
      "nomeCliente": "Maria Silva",
      "nomeProduto": "Curso de Marketing Digital",
      "valor": "197,00",
      "dataCompra": "05/08/2026"
    }
  }'
```

**Exemplo — sobrescrevendo o template inteiro nesta chamada:**

```json
{
  "destinatario": "comprador@example.com",
  "variaveis": { "nomeCliente": "Maria Silva" },
  "template": {
    "subject": "Bem-vinda, {{nomeCliente}}!",
    "bodyHtml": "<p>Olá {{nomeCliente}}, seu acesso já está liberado.</p>"
  }
}
```

**Resposta de sucesso (`200 OK`):**

```json
{
  "success": true,
  "messageId": "<mensagem-id-gerado-pelo-smtp>",
  "destinatario": "comprador@example.com",
  "subject": "Recebemos sua compra, Maria Silva!",
  "timestamp": "2026-08-05T21:00:00.000Z"
}
```

**Respostas de erro:**

| Status | `error` | Quando ocorre |
|---|---|---|
| `400` | `validation_error` | Corpo da requisição inválido (ex.: `destinatario` não é um e-mail válido). O campo `details` traz a lista de problemas. |
| `401` | `unauthorized` | Header `X-API-Key` ausente ou incorreto. |
| `429` | — | Limite de requisições por minuto excedido. |
| `502` | `email_send_failed` | Falha ao enviar via SMTP (credenciais inválidas, servidor fora do ar, etc.). |
| `500` | `internal_server_error` | Erro inesperado no servidor. |

---

### 7.3. `POST /test-connection`

Testa a conexão com o servidor SMTP configurado, sem enviar e-mail. Útil para validar as credenciais após editar `config/email.config.json` ou o `.env`.

```bash
curl -X POST https://sua-api.com/api/v1/test-connection \
  -H "X-API-Key: SUA_CHAVE_SECRETA"
```

```json
{ "success": true, "ok": true, "host": "smtp.gmail.com", "port": 587 }
```

---

## 8. Sistema de variáveis do template (`{{variavel}}`)

Qualquer texto de `defaultTemplate` (no JSON) ou de `template` (na requisição) pode conter placeholders no formato `{{nomeDaVariavel}}`. Eles são substituídos pelos valores enviados em `variaveis` no corpo da requisição.

- Nomes de variáveis aceitam letras, números e `_` (ex.: `{{nome_cliente}}`).
- Se uma variável usada no template não for enviada em `variaveis`, ela é substituída por texto vazio (não gera erro).
- Sugestão de variáveis comuns para e-commerce: `nomeCliente`, `nomeProduto`, `valor`, `dataCompra`, `numeroPedido`, `linkAcesso`.

---

## 9. Integração com Lovable AI

O Lovable normalmente usa **Supabase Edge Functions** (Deno/TypeScript) como camada de backend para manter segredos fora do frontend. O padrão recomendado é:

1. O checkout/gateway de pagamento confirma a compra (webhook de pagamento aprovado, ou inserção de registro na tabela `orders`/`pedidos` do Supabase).
2. Uma Edge Function é acionada (via chamada direta do frontend após confirmação do pagamento, via webhook do gateway, ou via Database Webhook do Supabase na tabela de pedidos).
3. Essa Edge Function chama esta API com `fetch`, usando a `API_KEY` guardada como **Supabase Secret** (nunca no código do frontend).

### Exemplo de Supabase Edge Function (`supabase/functions/send-purchase-email/index.ts`)

```typescript
// Secrets configurados via: supabase secrets set SEND_MAIL_API_URL=... SEND_MAIL_API_KEY=...
Deno.serve(async (req) => {
  try {
    const { email, nomeCliente, nomeProduto, valor, dataCompra } = await req.json();

    const apiUrl = Deno.env.get("SEND_MAIL_API_URL"); // ex.: https://sua-api.com/api/v1/send-purchase-email
    const apiKey = Deno.env.get("SEND_MAIL_API_KEY");

    const response = await fetch(apiUrl!, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-API-Key": apiKey!,
      },
      body: JSON.stringify({
        destinatario: email,
        variaveis: { nomeCliente, nomeProduto, valor, dataCompra },
      }),
    });

    const data = await response.json();

    return new Response(JSON.stringify(data), {
      status: response.status,
      headers: { "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(JSON.stringify({ success: false, error: String(err) }), { status: 500 });
  }
});
```

### Chamando a Edge Function a partir do frontend Lovable, após a confirmação da compra

```typescript
await supabase.functions.invoke("send-purchase-email", {
  body: {
    email: usuarioLogado.email,
    nomeCliente: usuarioLogado.nome,
    nomeProduto: produto.nome,
    valor: produto.precoFormatado,
    dataCompra: new Date().toLocaleDateString("pt-BR"),
  },
});
```

> A `API_KEY` desta API **nunca** deve aparecer em código que roda no navegador. Ela deve viver apenas como secret na Edge Function (ou equivalente no backend do site).

---

## 10. Segurança

- Sempre use **HTTPS** em produção (a chave de API trafega em texto no header).
- Trate `API_KEY` como segredo: nunca commitar em repositório, nunca expor no frontend.
- O rate limit (`RATE_LIMIT_MAX_PER_MINUTE`) protege contra uso indevido/abuso, mas não substitui a chave de API.
- `config/email.config.json` pode ser versionado com segurança, pois as credenciais SMTP ficam como referência `"${VAR}"`, resolvidas apenas em tempo de execução via variáveis de ambiente — nunca em texto puro no arquivo.

---

## 11. Logs

Cada envio (sucesso ou falha) é registrado em `logs/emails.log`, em formato JSON Lines (uma linha por evento), além de ser impresso no console. Exemplo de linha:

```json
{"timestamp":"2026-08-05T21:00:00.000Z","level":"info","message":"E-mail enviado com sucesso","destinatario":"comprador@example.com","subject":"Recebemos sua compra, Maria Silva!","messageId":"<id>"}
```

---

## 12. Deploy

A API é um serviço Node.js padrão (`npm run build && npm start`), compatível com qualquer host que suporte Node 18+ (Railway, Render, Fly.io, VPS próprio, etc.). Configure as variáveis de ambiente da seção 4 no painel do provedor escolhido, e garanta que `config/email.config.json` esteja presente no deploy (ele pode ser versionado, pois não contém segredos em texto puro).

---

## 13. Checklist rápido de integração

1. Subir a API em um host acessível publicamente via HTTPS.
2. Definir `API_KEY` forte nas variáveis de ambiente da API.
3. Preencher `SMTP_USER`/`SMTP_PASS` (ou outras credenciais do provedor de e-mail escolhido) nas variáveis de ambiente.
4. Ajustar `config/email.config.json` com o remetente e o template padrão desejados.
5. Testar com `POST /api/v1/test-connection`.
6. No backend do site (Edge Function do Supabase/Lovable), guardar a mesma `API_KEY` como secret.
7. Ao confirmar uma compra, chamar `POST /api/v1/send-purchase-email` passando `destinatario` = e-mail do comprador e as `variaveis` do pedido.
8. Validar o recebimento do e-mail e conferir `logs/emails.log` em caso de dúvida.
