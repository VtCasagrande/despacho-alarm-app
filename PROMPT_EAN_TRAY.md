# Prompt para adicionar envio de EAN pelo app Windows (tray)

Quando quiser implementar no app Electron a opção de **abrir uma janela pelo tray, beepar um código EAN e enviar para a listagem "Produtos faltando EAN"**, use o texto abaixo como prompt para o assistente.

---

## Texto do prompt (copie e cole)

```
No app Electron (despacho-alarm-app), quero poder enviar EANs para a lista "Produtos faltando EAN" direto pelo tray:

1. **Menu do tray**: Adicionar um item no menu do tray (em tray.ts), por exemplo "Enviar EAN faltando", que abre uma janela pequena (ou a mesma janela principal em uma rota/query específica).

2. **Janela de envio de EAN**: Uma tela mínima onde:
   - O foco fica em um campo de texto (ou só escuta o leitor de código de barras, que simula teclado).
   - Ao receber um código (Enter ou algum trigger), envia o EAN para a API do Supabase.
   - A tabela no Supabase é `produtos_faltando_ean`. Campos para INSERT: `ean` (texto, só dígitos), `origem` = 'tray', `added_by_user_id` = opcional (se tiver usuário logado no app) ou null.
   - Usar o mesmo token de autenticação que o app já usa (getStoredSession) para chamar a API REST do Supabase: POST para a tabela ou usar o client JS do Supabase com a URL e a anon key do projeto, autenticado com o token.

3. **Fluxo**: Usuário clica no tray em "Enviar EAN faltando" → abre a janela → beepa o código no leitor → o app envia para `produtos_faltando_ean` com origem 'tray' → mostra feedback (toast ou mensagem) e pode fechar ou deixar aberto para beepar outro.

Referência do projeto web: a rota é /produtos-faltando-ean e a tabela já existe com colunas: id, ean, status, observacao, added_by_user_id, origem, created_at, updated_at. O app Windows só precisa fazer INSERT com ean e origem='tray'.
```

---

## Observações técnicas

- **Autenticação**: O app já guarda sessão em `store` (getStoredSession). Use o `access_token` no header `Authorization: Bearer <token>` nas requisições ao Supabase (REST API ou client).
- **URL do Supabase**: Usar a mesma `SUPABASE_URL` do `.env`. Para INSERT na tabela: `POST {SUPABASE_URL}/rest/v1/produtos_faltando_ean` com headers `apikey`, `Authorization`, `Content-Type: application/json`, `Prefer: return=minimal`.
- **Origem**: Sempre enviar `origem: 'tray'` para diferenciar dos itens cadastrados pela web.
