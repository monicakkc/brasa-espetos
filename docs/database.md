# 🗄️ Banco de dados — Brasa & Corte

Documentação do esquema criado na **Parte 2** e do storage da **Parte 3**. Todo o SQL
está em [`supabase/schema.sql`](../supabase/schema.sql), os dados iniciais em
[`supabase/seed.sql`](../supabase/seed.sql) e o bucket de fotos em
[`supabase/storage.sql`](../supabase/storage.sql).

---

## 1. Como aplicar

No **SQL Editor** do Supabase, nesta ordem:

1. Execute `supabase/schema.sql` — tabelas, tipos, funções, triggers e RLS.
2. Execute `supabase/seed.sql` — cardápio inicial, adicionais e configuração de delivery.
3. Execute `supabase/storage.sql` — bucket público `product-images` e permissões de
   upload/exclusão restritas a administradores.

Os três scripts são idempotentes e podem ser executados novamente. O seed
**sobrescreve** os dados de cardápio/configuração com os valores de demonstração.

---

## 2. Visão geral do modelo

```mermaid
erDiagram
  profiles ||--o{ orders : "faz"
  profiles ||--o{ order_status_history : "altera"
  categories ||--o{ products : "agrupa"
  products ||--o{ product_addons : "oferece"
  addons ||--o{ product_addons : "vinculado"
  orders ||--|{ order_items : "contém"
  orders ||--o{ order_status_history : "histórico"
  products ||--o{ order_items : "referência"

  profiles {
    uuid id PK
    text nome
    text email
    user_role role
    text telefone
    text whatsapp
    text cep
    text endereco
    text numero
    text bairro
    text cidade
    text estado
  }

  categories {
    uuid id PK
    text slug UK
    text nome
    text emoji
    int ordem
    bool ativo
  }

  products {
    uuid id PK
    uuid category_id FK
    text slug UK
    text nome
    numeric preco
    numeric preco_promocional
    text imagem_url
    bool destaque
    bool ativo
  }

  addons {
    uuid id PK
    text slug UK
    text nome
    numeric preco
    int max_por_item
    bool ativo
  }

  product_addons {
    uuid product_id PK,FK
    uuid addon_id PK,FK
    numeric preco_personalizado
    bool ativo
  }

  delivery_settings {
    smallint id PK
    bool aceitar_pedidos
    numeric pedido_minimo
    numeric taxa_entrega_padrao
    int tempo_entrega_min
    int tempo_entrega_max
    jsonb formas_pagamento
    jsonb zonas_entrega
  }

  orders {
    uuid id PK
    bigint numero UK
    uuid cliente_id FK
    order_status status
    order_type tipo
    payment_status status_pagamento
    payment_method forma_pagamento
    numeric subtotal
    numeric taxa_entrega
    numeric desconto
    numeric total
    text cliente_nome
    jsonb endereco_entrega
    timestamptz previsao_entrega
  }

  order_items {
    uuid id PK
    uuid order_id FK
    uuid product_id FK
    text nome_produto
    numeric preco_unitario
    int quantidade
    jsonb adicionais
    numeric total
  }

  order_status_history {
    uuid id PK
    uuid order_id FK
    order_status status
    uuid alterado_por FK
    text observacao
  }
```

### Tabelas (9)

| Tabela | Papel |
| --- | --- |
| `profiles` | Perfil 1:1 com `auth.users` (nome, contato, endereço e `role`). |
| `categories` | Categorias do cardápio, com ordem, emoji e ativação. |
| `products` | Produtos, preço, preço promocional, imagem, destaque e ativação. |
| `addons` | Adicionais reutilizáveis (farofa, vinagrete, molho...). |
| `product_addons` | Relação N:N entre produtos e adicionais, com preço opcional. |
| `delivery_settings` | Linha única de configuração: taxa, prazo, zonas, horários e pagamento. |
| `orders` | Pedido com status, valores, snapshot do cliente e endereço. |
| `order_items` | Itens do pedido com preço e adicionais “congelados”. |
| `order_status_history` | Auditoria de cada mudança de status. |

### Decisões importantes

- **Snapshots:** `orders.cliente_nome`, `cliente_telefone`, `cliente_whatsapp`,
  `endereco_entrega` e os campos de `order_items` guardam o estado no momento do
  pedido. Alterar o perfil ou o produto depois não reescreve o histórico.
- **Preço no servidor:** a função `create_order` ignora preços enviados pelo
  cliente e busca `preco`/`preco_promocional` no banco.
- **Endereço por zona:** `delivery_settings.zonas_entrega` permite taxa e prazo
  diferentes por bairro; sem zona cadastrada, usa a taxa e o prazo padrão.
- **Retirada:** pedidos `retirada` não exigem endereço e não cobram taxa.

---

## 3. Row Level Security (RLS)

Todas as tabelas têm RLS ativado. Resumo das políticas:

| Tabela | `anon` | Cliente autenticado | Admin |
| --- | --- | --- | --- |
| `categories` | Lê apenas ativas | Lê apenas ativas | CRUD completo |
| `products` | Lê ativos de categorias ativas | Lê ativos de categorias ativas | CRUD completo |
| `addons` | Lê apenas ativos | Lê apenas ativos | CRUD completo |
| `product_addons` | Lê vínculos ativos de produtos ativos | Lê vínculos ativos | CRUD completo |
| `delivery_settings` | Lê | Lê | CRUD completo |
| `profiles` | — | Lê e edita apenas o próprio | Lê todos, edita todos |
| `orders` | — | Lê apenas os próprios | Lê e gerencia todos |
| `order_items` | — | Lê itens dos próprios pedidos | CRUD completo |
| `order_status_history` | — | Lê histórico dos próprios pedidos | CRUD completo |

**Regras adicionais**

- O cliente **não insere** em `orders` diretamente. A criação acontece pela RPC
  `create_order`, que calcula valores e grava os itens de forma atômica.
- O cliente **não insere** em `order_status_history`; o trigger
  `orders_log_status` grava o histórico com `security definer`.
- O `role` do perfil é protegido pelo trigger `protect_profile_role`: um cliente
  não consegue se promover a admin nem chamando a API diretamente.
- A promoção do primeiro admin é feita manualmente no SQL Editor (com
  `auth.uid()` nulo), conforme o README.

---

## 4. Triggers

| Trigger | Tabela | Função |
| --- | --- | --- |
| `on_auth_user_created` | `auth.users` | Cria o perfil automaticamente no cadastro. |
| `protect_profile_role` | `profiles` | Impede escalada de privilégio e atualiza `updated_at`. |
| `set_updated_at_*` | várias | Mantém `updated_at` sincronizado. |
| `orders_status_guard` | `orders` | Valida a máquina de estados e preenche timestamps. |
| `orders_log_status` | `orders` | Registra o histórico a cada criação/mudança de status. |

### Máquina de estados

```text
novo ──► preparando ──► saindo ──► entregue
  │           │            │
  └───────────┴────────────┴──────► cancelado
```

- `entregue` e `cancelado` são estados finais.
- `saiu_em`, `entregue_em` e `cancelado_em` são preenchidos pelo trigger.
- O cliente pode cancelar apenas enquanto o pedido está em `novo` ou `preparando`
  (função `cancel_order`).

---

## 5. Funções (RPC)

| Função | Quem pode chamar | O que faz |
| --- | --- | --- |
| `is_admin()` | `anon`, `authenticated` | Retorna se o usuário atual é admin. |
| `get_public_menu()` | `anon`, `authenticated` | Cardápio completo em um único JSON (categorias + produtos + adicionais). |
| `create_order(p_payload jsonb)` | `authenticated` | Cria o pedido com preços do banco, validações e cálculo de taxa/total. |
| `cancel_order(p_order_id, p_motivo)` | `authenticated` | Cancela o próprio pedido (cliente) ou qualquer pedido elegível (admin). |
| `set_order_status(...)` | admin | Move o pedido no Kanban e registra histórico. |
| `admin_metrics(p_from, p_to)` | admin | Agrega pedidos, faturamento, ticket médio e andamento. |

### Payload de `create_order`

```json
{
  "tipo": "delivery",
  "forma_pagamento": "pix",
  "observacoes": "Sem cebola, por favor",
  "troco_para": 100,
  "endereco": {
    "cep": "04538-132",
    "endereco": "Rua Itapaiúna",
    "numero": "250",
    "complemento": "Apto 71",
    "bairro": "Vila Andrade",
    "cidade": "São Paulo",
    "estado": "SP"
  },
  "itens": [
    {
      "produto_id": "UUID-DO-PRODUTO",
      "quantidade": 2,
      "adicionais": ["UUID-DO-ADICIONAL"],
      "observacao": "Bem passado"
    }
  ]
}
```

Retorno:

```json
{
  "pedido_id": "uuid",
  "numero": 1,
  "subtotal": 79.8,
  "taxa_entrega": 7.9,
  "total": 87.7,
  "previsao_min": 40,
  "previsao_max": 55
}
```

### Exemplo de métricas

```sql
select public.admin_metrics(current_date - 7, current_date);
```

---

## 6. Realtime

As tabelas `orders` e `order_status_history` são adicionadas à publicação
`supabase_realtime` (quando ela existe). Isso permite que o app acompanhe o
status do pedido e o Kanban administrativo sem recarregar a página nas próximas
etapas.

---

## 7. Consultas de verificação

```sql
-- Contagem do seed
select
  (select count(*) from public.categories) as categorias,
  (select count(*) from public.products) as produtos,
  (select count(*) from public.addons) as adicionais,
  (select count(*) from public.product_addons) as vinculos,
  (select count(*) from public.delivery_settings) as configuracoes;

-- Cardápio público (funciona até com a anon key)
select jsonb_pretty(public.get_public_menu());

-- Políticas por tabela
select schemaname, tablename, policyname, cmd, roles
from pg_policies
where schemaname = 'public'
order by tablename, policyname;
```

---

## 8. Testes automatizados

O projeto inclui um teste de integração do banco usando **PGlite** (PostgreSQL em
WASM), sem precisar de Docker ou de um projeto Supabase:

```bash
npm run test:db
```

O teste simula `auth.users`, `auth.uid()` e os papéis `anon`/`authenticated`,
executa `schema.sql` + `seed.sql` e valida 30 comportamentos, entre eles:

- cardápio público e ocultação de produtos/categorias inativos;
- criação automática de perfil e proteção contra escalada de `role`;
- isolamento dos pedidos por cliente;
- cálculo de preço, adicional, taxa por bairro, pedido mínimo e retirada;
- transições do Kanban, timestamps e histórico;
- cancelamento e permissões;
- métricas agregadas do admin.

> O harness substitui apenas o mínimo do ambiente Supabase (Auth). O schema real
> continua sendo aplicado integralmente no Supabase.

---

## 9. Storage de imagens

O bucket `product-images` é criado por [`supabase/storage.sql`](../supabase/storage.sql):

- leitura pública (o cardápio precisa exibir as fotos para visitantes);
- upload, substituição e exclusão apenas para usuários com `public.is_admin()`;
- limite de 5 MB e tipos `image/jpeg`, `image/png`, `image/webp` e `image/avif`.

O app otimiza a imagem no navegador (máx. 1200 px, WebP) antes do upload. No modo
demonstração, a imagem otimizada é salva como data URL no `localStorage`.

---

## 10. Segurança

- A `anon key` pode ficar no front-end; a proteção real vem da RLS.
- Funções `security definer` usam `set search_path = public` e têm execução
  revogada de `public` e concedida apenas aos papéis necessários.
- O cliente nunca define preço, taxa, total ou status inicial.
- O histórico e os itens são gravados por funções/triggers do sistema.
- O bucket de fotos permite leitura pública, mas escrita somente de administradores.
- Para produção, mantenha o **email confirmation** do Supabase ativo e nunca
  use o modo demo.
