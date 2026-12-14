# 🔥 Brasa & Corte — Sistema de pedidos e delivery

Sistema web full-stack para um restaurante de espetinhos de churrasco, com área do
cliente e painel administrativo.

**Stack:** React 18 · TypeScript · Vite · Tailwind CSS · React Router · Supabase
(Auth + Postgres).

> **Etapa 5 de 5 — Integração simulada com WhatsApp e ajustes finais.**
> O app funciona em **modo demonstração** (localStorage) até você conectar o Supabase.
> O banco completo já está pronto em [`supabase/schema.sql`](./supabase/schema.sql) e o
> bucket de fotos em [`supabase/storage.sql`](./supabase/storage.sql).
> Para um Supabase já configurado, aplique também
> [`supabase/account-management.sql`](./supabase/account-management.sql) para habilitar
> a exclusão segura da conta.

---

## ✅ O que já está pronto

### Etapa 1 — Estrutura base e autenticação

- Layout público responsivo com cardápio demonstrativo, busca, filtros por categoria
  e carrinho lateral.
- Cadastro de cliente com validações:
  - **Nome:** somente letras/acentos, mínimo 2 caracteres, sem números ou símbolos.
  - **E-mail:** validação de formato.
  - **Telefone e WhatsApp:** DDD + número, WhatsApp armazenado apenas com dígitos.
  - **Endereço completo:** CEP (8 dígitos, sem consulta de veracidade), rua, número,
    complemento opcional, bairro, cidade e UF.
- Login, logout e sessão persistente.
- Área **Minha conta** com edição de dados de contato/endereço e exclusão permanente;
  a remoção também exclui pedidos e históricos associados. O e-mail de login não é
  editável nesta tela.
- Rotas protegidas por perfil:
  - `/minha-conta` e `/checkout` exigem login.
  - `/admin`, `/admin/pedidos`, `/admin/produtos`, `/admin/relatorios`,
    `/admin/whatsapp` e `/admin/configuracoes` exigem `role = "admin"`.
- Painel administrativo com visão geral, Kanban de pedidos, editor do cardápio,
  relatórios e configurações.
- Acesso negado (403) e página 404.

### Etapa 2 — Banco de dados e políticas de segurança

- **9 tabelas relacionais:** `profiles`, `categories`, `products`, `addons`,
  `product_addons`, `delivery_settings`, `orders`, `order_items` e
  `order_status_history`.
- **RLS em todas as tabelas**, com leitura pública apenas do cardápio ativo e
  isolamento dos pedidos por cliente.
- **Triggers automáticos:**
  - criação de perfil no cadastro (`handle_new_user`);
  - proteção contra escalada de `role`;
  - atualização de `updated_at`;
  - validação da máquina de estados do pedido;
  - registro automático do histórico de status.
- **Funções de admin e negócio:**
  - `is_admin()` — identifica administradores;
  - `get_public_menu()` — cardápio completo em um JSON;
  - `create_order()` — cria o pedido com preços do servidor, taxa por bairro e
    validações;
  - `cancel_order()` — cancelamento com regras de permissão;
  - `set_order_status()` — move o pedido no Kanban;
  - `admin_metrics()` — métricas agregadas do dashboard.
- **Seed** com 4 categorias, 20 produtos, 5 adicionais e configuração de delivery.
- **Realtime** habilitado para `orders` e `order_status_history`.
- Tipos TypeScript do banco em [`src/types/database.ts`](./src/types/database.ts).
- Documentação completa em [`docs/database.md`](./docs/database.md).

### Etapa 3 — Cardápio editável, fotos e experiência de compra

- **Editor do cardápio no admin** (`/admin/produtos`):
  - busca por nome/descrição/tag e filtros por categoria e status;
  - criar, editar, ativar/desativar e excluir produtos;
  - criar, editar, ativar/desativar e excluir adicionais;
  - vínculo de adicionais por produto, com preço e limite por item;
  - upload de foto com otimização automática (WebP até 1200 px).
- **Bucket público `product-images`** (`supabase/storage.sql`) com escrita restrita a
  administradores via RLS.
- **Catálogo integrado ao Supabase** (`categories`, `products`, `addons`,
  `product_addons`) com fallback local persistente no modo demo.
- **Experiência de compra**:
  - modal de produto com foto, descrição, quantidade, adicionais e observação;
  - preço promocional, selos e indicação de adicionais disponíveis;
  - carrinho com linhas personalizadas (produto + adicionais + observação);
  - checkout funcional via RPC `create_order` (preços e taxa calculados no servidor);
  - página de acompanhamento do pedido (`/pedido/:id`) com status e resumo.
- No modo demonstração, produtos, adicionais e pedidos ficam salvos no navegador.

### Etapa 4 — Kanban e relatórios em tempo real

- **Kanban de pedidos** (`/admin/pedidos`):
  - colunas **Pendente**, **Em preparo**, **Saiu para entrega** e **Entregue**;
  - **arrastar e soltar** os cartões respeitando a máquina de estados do banco;
  - botões de avanço rápido, busca por cliente/número/bairro e cancelamento com
    confirmação;
  - modal de detalhes com itens, adicionais, observações, endereço e contato;
  - atualização automática via **Supabase Realtime** (ou evento/localStorage no modo
    demo) e indicador “Tempo real”.
- **Atualização do pedido no cliente** (`/pedido/:id`): a página de acompanhamento
  recebe as mudanças de status automaticamente, sem recarregar.
- **Relatórios** (`/admin/relatorios`):
  - pedidos por dia e receita por dia (últimos 7, 14 ou 30 dias);
  - total de pedidos, receita bruta, ticket médio e taxa de cancelamento;
  - participação por categoria e produtos mais vendidos;
  - **exportação CSV compatível com Excel** (BOM UTF-8, separador `;`, decimal com
    vírgula e resumo do período);
  - painel do **status atual do Kanban** sincronizado em tempo real.
- **Dashboard** (`/admin`) com métricas do dia, pedidos recentes e atalho direto para o
  pedido no Kanban.
- **Modo demo:** botão para gerar pedidos de exemplo e exercitar o Kanban, os gráficos e
  o CSV sem precisar configurar o Supabase.

### Etapa 5 — WhatsApp simulado e ajustes finais

- **Integração simulada com WhatsApp** (`src/lib/whatsapp.ts`):
  - monta mensagens para **“Preparo iniciado”** (`preparando`), **“Saiu para entrega”**
    (`saindo`), **“Entregue”** e **“Cancelado”**;
  - `sendWhatsAppOrderStatus()` grava a mensagem localmente e
    `dispatchOrderStatusNotification()` é chamado automaticamente pela mudança de
    status (Kanban, modal de detalhes e ações rápidas);
  - no Supabase, após o RPC `set_order_status`, o pedido é consultado para obter nome,
    WhatsApp e previsão de entrega antes de registrar a mensagem;
  - histórico e atualizações em tempo real (evento customizado + `storage` entre abas).
- **Tela de simulação** (`/admin/whatsapp`):
  - celular do cliente com a conversa da loja em estilo WhatsApp;
  - lista de conversas por pedido, com contagem de mensagens;
  - botões para disparar manualmente cada gatilho de status;
  - indicador de mensagens registradas e limpeza do histórico.
- **Atalhos**: modal do pedido no Kanban linka para a conversa simulada; a configuração
  do admin exibe o status da integração.
- **Ajustes finais**: reset de dados demo inclui as notificações, textos de produção
  revisados e checklist do dashboard concluído.

### Checklist de produção

| Item | Status |
| --- | --- |
| Cardápio, carrinho, checkout e acompanhamento | ✅ |
| Banco, RLS, triggers e funções | ✅ |
| Kanban com arrastar e soltar + tempo real | ✅ |
| Relatórios, métricas e exportação CSV | ✅ |
| Notificações de status (simulação) | ✅ |
| WhatsApp Cloud API real + Edge Function | 🔜 |
| Deploy do front-end e domínio | 🔜 |

> Fluxo completo: cardápio → carrinho → checkout → acompanhamento em tempo real →
> Kanban administrativo → relatórios exportáveis → notificações simuladas no WhatsApp.

---

## 🚀 Como rodar

```bash
npm install
npm run dev
```

Abra `http://localhost:5173`.

### Contas de demonstração

| Perfil | E-mail | Senha |
| --- | --- | --- |
| Administrador | `admin@brasa.com` | `admin123` |
| Cliente | `cliente@brasa.com` | `cliente123` |

Os dados do modo demo ficam no `localStorage` do navegador. Em
**Admin → Configurações** há um botão para resetar os dados demo. No Kanban vazio,
use **“Gerar pedidos de exemplo”** para popular o painel, os gráficos e o CSV.

Abra **Admin → WhatsApp** (ou `/admin/whatsapp`) para acompanhar a conversa simulada
do cliente. As mensagens de status são criadas ao mover os pedidos no Kanban e também
podem ser disparadas manualmente na própria tela.

---

## 🔌 Conectar ao Supabase (produção)

1. Crie um projeto em [supabase.com](https://supabase.com).
2. Abra **SQL Editor** e execute o conteúdo de [`supabase/schema.sql`](./supabase/schema.sql).
3. Ainda no SQL Editor, execute [`supabase/seed.sql`](./supabase/seed.sql) para
   carregar categorias, produtos, adicionais e a configuração de delivery.
4. Execute [`supabase/storage.sql`](./supabase/storage.sql) para criar o bucket
   público `product-images` e as permissões de upload para administradores.
5. Copie `.env.example` para `.env.local` e preencha:

   ```env
   VITE_SUPABASE_URL=https://SEU-PROJETO.supabase.co
   VITE_SUPABASE_ANON_KEY=sua-anon-key
   ```

6. Reinicie o `npm run dev`.
7. Crie sua conta pelo app (`/cadastro`) e depois promova-a a admin no SQL Editor:

   ```sql
   update public.profiles
   set role = 'admin'
   where email = 'seu-email@exemplo.com';
   ```

8. Saia e entre novamente para recarregar o perfil com `role = admin`.

> Consulte [`docs/database.md`](./docs/database.md) para o diagrama das tabelas, a
> matriz de RLS, os triggers e os exemplos de chamada das funções.

### Configurações recomendadas no Supabase Auth

- **Email confirmation:** se ativado (padrão), o cadastro mostra a tela “Confirme seu
  e-mail” e o login só funciona após a confirmação.
- **Site URL:** `http://localhost:5173` (ou a porta exibida pelo Vite) em
  desenvolvimento e a URL de produção depois.

O trigger `handle_new_user` cria automaticamente o perfil a partir dos metadados do
cadastro. As políticas de RLS garantem que cada usuário lê/edita apenas o próprio
perfil, e administradores podem ler todos.

### WhatsApp em produção

A integração atual é **simulada no front-end** — nenhuma mensagem sai do navegador.
Para conectar o WhatsApp real:

1. Crie uma Edge Function no Supabase (por exemplo, `send-whatsapp`) que receba
   `{ orderId, status }`.
2. Guarde o token da WhatsApp Cloud API nos *secrets* do Supabase (nunca no front-end).
3. Configure um *database webhook* em `orders` (ou um trigger) para chamar a função
   quando o status mudar.
4. Substitua o corpo de `sendWhatsAppOrderStatus()` por uma chamada
   `supabase.functions.invoke("send-whatsapp", ...)`.
5. Mantenha a tela `/admin/whatsapp` para auditoria, alimentando-a com o histórico real.

---

## 🗺️ Rotas

| Rota | Acesso | Descrição |
| --- | --- | --- |
| `/` | Público | Cardápio, carrinho e informações de delivery |
| `/login` | Público | Login |
| `/cadastro` | Público | Cadastro completo do cliente |
| `/minha-conta` | Cliente autenticado | Dados, endereço e pedidos |
| `/checkout` | Cliente autenticado | Revisão e envio do pedido |
| `/pedido/:id` | Cliente autenticado | Acompanhamento do pedido em tempo real |
| `/admin` | Admin | Visão geral com métricas do dia |
| `/admin/pedidos` | Admin | Kanban com arrastar e soltar |
| `/admin/produtos` | Admin | Editor completo do cardápio |
| `/admin/relatorios` | Admin | Gráficos, métricas e exportação CSV |
| `/admin/whatsapp` | Admin | Simulador das notificações de status |
| `/admin/configuracoes` | Admin | Conta, conexão e permissões |

---

## 📁 Estrutura

```text
src/
  components/
    admin/          # cabeçalho, cards e modal de pedido do painel
    auth/           # guards de rota (login/admin)
    layout/         # layouts público, admin, auth, header, footer, carrinho
    menu/           # cards e imagens de produto
    ui/             # Button, Input, Select, Textarea, Badge, Logo...
  contexts/         # AuthContext, CartContext e CatalogContext
  data/             # cardápio demonstrativo e dados do restaurante
  hooks/            # useAdminOrders (feed do Kanban com tempo real)
  lib/              # supabase, pedidos, catálogo, WhatsApp simulado, validadores e utils
  pages/
    auth/           # login e cadastro
    client/         # conta, checkout e acompanhamento do pedido
    public/         # cardápio, 403, 404
    admin/          # dashboard, produtos, kanban, relatórios, whatsapp, configurações
  types/            # tipos compartilhados + tipos do banco (database.ts)
docs/
  database.md       # ERD, RLS, triggers e funções
supabase/
  schema.sql        # tabelas, enums, triggers, funções, RLS e policies
  seed.sql          # categorias, produtos, adicionais e delivery
  tests/
    database.test.mjs # testes de integração com PGlite (npm run test:db)
```

---

## 🧪 Scripts

```bash
npm run dev      # servidor de desenvolvimento
npm run build    # checagem TypeScript + build de produção
npm run preview  # prévia do build
npm run lint     # checagem de tipos (tsc --noEmit)
npm run test:db  # testes de schema, RLS, triggers e funções (PGlite)
```

---

## 🔐 Notas de segurança

- Em modo demo, as contas são armazenadas localmente **sem criptografia** — use apenas
  para testes. Nunca use o modo demo em produção.
- No Supabase, a `anon key` pode ficar no front-end; a segurança real vem das políticas
  de RLS.
- O campo `role` é protegido por trigger: um usuário comum não consegue se promover a
  administrador nem via chamada direta à API.
- Pedidos são privados: cada cliente lê apenas os próprios; o admin lê todos.
- A criação de pedidos passa pela função `create_order`, que ignora preços enviados
  pelo cliente e calcula subtotal, taxa e total no banco.
- Funções `security definer` têm `search_path` fixo e execução restrita aos papéis
  necessários.
- A integração com WhatsApp é **simulada**: as mensagens ficam no `localStorage` e
  nenhum dado do cliente é enviado para serviços externos. O token real da API deve
  ficar em uma Edge Function, nunca no código do front-end.
