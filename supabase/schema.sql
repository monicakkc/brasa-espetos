-- ============================================================================
-- Brasa & Corte — Schema completo (Parte 2)
-- Banco de dados, relacionamentos, RLS, triggers e funções de admin.
--
-- Como aplicar:
--   1. Abra o SQL Editor do Supabase.
--   2. Execute este arquivo inteiro.
--   3. Execute supabase/seed.sql para carregar cardápio e configurações demo.
--
-- O script é idempotente: pode ser executado novamente em um projeto que já
-- tenha a Parte 1 aplicada.
-- ============================================================================

create extension if not exists pgcrypto;

-- ============================================================================
-- 1. TIPOS
-- ============================================================================
do $$
begin
  create type public.user_role as enum ('admin', 'cliente');
exception when duplicate_object then null;
end $$;

do $$
begin
  create type public.order_status as enum (
    'novo',
    'preparando',
    'saindo',
    'entregue',
    'cancelado'
  );
exception when duplicate_object then null;
end $$;

do $$
begin
  create type public.order_type as enum ('delivery', 'retirada');
exception when duplicate_object then null;
end $$;

do $$
begin
  create type public.payment_method as enum ('pix', 'cartao', 'dinheiro');
exception when duplicate_object then null;
end $$;

do $$
begin
  create type public.payment_status as enum ('pendente', 'pago', 'estornado');
exception when duplicate_object then null;
end $$;

-- ============================================================================
-- 2. PERFIS (auth.users 1:1)
-- ============================================================================
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  nome text not null,
  email text not null,
  role public.user_role not null default 'cliente',
  telefone text,
  whatsapp text,
  cep text,
  endereco text,
  numero text,
  complemento text,
  bairro text,
  cidade text,
  estado text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_nome_minimo check (char_length(trim(nome)) >= 2)
);

create index if not exists profiles_role_idx on public.profiles (role);
create index if not exists profiles_email_idx on public.profiles (lower(email));

alter table public.profiles enable row level security;

-- ============================================================================
-- 3. FUNÇÕES UTILITÁRIAS E DE ADMIN
-- ============================================================================

-- Retorna true quando o usuário autenticado é administrador.
-- SECURITY DEFINER evita recursão de RLS ao consultar profiles.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'admin'
  );
$$;

grant execute on function public.is_admin() to authenticated, anon;

-- Atualiza updated_at em qualquer tabela que tenha essa coluna.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- Impede que um cliente altere o próprio role. O SQL Editor/service_role
-- (auth.uid() nulo) continua podendo promover administradores.
create or replace function public.protect_profile_role()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.role is distinct from old.role
     and auth.uid() is not null
     and not public.is_admin() then
    new.role := old.role;
  end if;

  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists protect_profile_role on public.profiles;
create trigger protect_profile_role
  before update on public.profiles
  for each row
  execute function public.protect_profile_role();

-- Cria o perfil automaticamente quando um usuário se cadastra no Auth.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (
    id, nome, email, telefone, whatsapp, cep, endereco, numero,
    complemento, bairro, cidade, estado, role
  )
  values (
    new.id,
    case
      when char_length(trim(coalesce(new.raw_user_meta_data ->> 'nome', ''))) >= 2
        then trim(new.raw_user_meta_data ->> 'nome')
      when char_length(split_part(coalesce(new.email, ''), '@', 1)) >= 2
        then split_part(new.email, '@', 1)
      else 'Cliente'
    end,
    coalesce(new.email, ''),
    nullif(new.raw_user_meta_data ->> 'telefone', ''),
    nullif(new.raw_user_meta_data ->> 'whatsapp', ''),
    nullif(new.raw_user_meta_data ->> 'cep', ''),
    nullif(new.raw_user_meta_data ->> 'endereco', ''),
    nullif(new.raw_user_meta_data ->> 'numero', ''),
    nullif(new.raw_user_meta_data ->> 'complemento', ''),
    nullif(new.raw_user_meta_data ->> 'bairro', ''),
    nullif(new.raw_user_meta_data ->> 'cidade', ''),
    nullif(new.raw_user_meta_data ->> 'estado', ''),
    'cliente'
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();

-- ============================================================================
-- 4. CARDÁPIO
-- ============================================================================

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  nome text not null,
  descricao text,
  emoji text not null default '🍢',
  ordem integer not null default 0,
  ativo boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint categories_slug_formato check (slug ~ '^[a-z0-9-]+$')
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.categories (id) on delete restrict,
  nome text not null,
  slug text not null unique,
  descricao text,
  preco numeric(10, 2) not null check (preco >= 0),
  preco_promocional numeric(10, 2)
    check (preco_promocional is null or (preco_promocional >= 0 and preco_promocional < preco)),
  imagem_url text,
  emoji text not null default '🍢',
  destaque boolean not null default false,
  tag text,
  ativo boolean not null default true,
  ordem integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint products_slug_formato check (slug ~ '^[a-z0-9-]+$'),
  constraint products_nome_minimo check (char_length(trim(nome)) >= 2)
);

create table if not exists public.addons (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  nome text not null,
  descricao text,
  preco numeric(10, 2) not null default 0 check (preco >= 0),
  max_por_item integer not null default 1 check (max_por_item between 1 and 10),
  ativo boolean not null default true,
  ordem integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint addons_slug_formato check (slug ~ '^[a-z0-9-]+$')
);

create table if not exists public.product_addons (
  product_id uuid not null references public.products (id) on delete cascade,
  addon_id uuid not null references public.addons (id) on delete cascade,
  preco_personalizado numeric(10, 2)
    check (preco_personalizado is null or preco_personalizado >= 0),
  ativo boolean not null default true,
  primary key (product_id, addon_id)
);

create index if not exists categories_active_idx on public.categories (ativo) where ativo;
create index if not exists products_category_idx on public.products (category_id);
create index if not exists products_active_idx on public.products (ativo) where ativo;
create index if not exists products_featured_idx on public.products (destaque) where destaque;
create index if not exists addons_active_idx on public.addons (ativo) where ativo;
create index if not exists product_addons_addon_idx on public.product_addons (addon_id);

-- ============================================================================
-- 5. CONFIGURAÇÕES DE DELIVERY (linha única)
-- ============================================================================
create table if not exists public.delivery_settings (
  id smallint primary key default 1 check (id = 1),
  nome_restaurante text not null default 'Brasa & Corte',
  whatsapp text,
  telefone text,
  endereco text,
  aceitar_pedidos boolean not null default true,
  pedido_minimo numeric(10, 2) not null default 0 check (pedido_minimo >= 0),
  taxa_entrega_padrao numeric(10, 2) not null default 0 check (taxa_entrega_padrao >= 0),
  tempo_entrega_min integer not null default 30 check (tempo_entrega_min > 0),
  tempo_entrega_max integer not null default 45,
  formas_pagamento jsonb not null default '["pix","cartao","dinheiro"]'::jsonb,
  horarios jsonb not null default '{}'::jsonb,
  zonas_entrega jsonb not null default '[]'::jsonb,
  pix_chave text,
  observacoes text,
  updated_at timestamptz not null default now(),
  constraint delivery_settings_tempo_valido check (tempo_entrega_max >= tempo_entrega_min)
);

-- ============================================================================
-- 6. PEDIDOS
-- ============================================================================
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  numero bigint generated by default as identity unique,
  cliente_id uuid not null references public.profiles (id) on delete restrict,
  status public.order_status not null default 'novo',
  tipo public.order_type not null default 'delivery',
  status_pagamento public.payment_status not null default 'pendente',
  forma_pagamento public.payment_method not null default 'pix',
  subtotal numeric(10, 2) not null default 0 check (subtotal >= 0),
  taxa_entrega numeric(10, 2) not null default 0 check (taxa_entrega >= 0),
  desconto numeric(10, 2) not null default 0 check (desconto >= 0),
  total numeric(10, 2) not null default 0 check (total >= 0),
  troco_para numeric(10, 2) check (troco_para is null or troco_para >= 0),
  observacoes text,
  -- snapshots do cliente no momento do pedido (histórico imutável)
  cliente_nome text not null,
  cliente_telefone text,
  cliente_whatsapp text,
  -- snapshot do endereço de entrega
  endereco_entrega jsonb,
  previsao_entrega timestamptz,
  cancelado_motivo text,
  saiu_em timestamptz,
  entregue_em timestamptz,
  cancelado_em timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Ao excluir uma conta, seus pedidos e respectivos itens/históricos também
-- são removidos (orders_cliente_id_fkey → cascade e relações filhas em cascade).
alter table public.orders
  drop constraint if exists orders_cliente_id_fkey;
alter table public.orders
  add constraint orders_cliente_id_fkey
  foreign key (cliente_id) references public.profiles (id) on delete cascade;

-- Exclusão segura da conta autenticada: o cliente não informa IDs e só pode
-- excluir a própria conta. O vínculo em cascata remove o perfil e os pedidos.
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'É necessário estar autenticado para excluir a conta.';
  end if;

  if exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'admin'
  ) then
    raise exception 'Contas administrativas não podem ser excluídas por esta tela.';
  end if;

  delete from auth.users
  where id = auth.uid();

  if not found then
    raise exception 'Não foi possível localizar a conta autenticada.';
  end if;
end;
$$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  product_id uuid references public.products (id) on delete set null,
  nome_produto text not null,
  preco_unitario numeric(10, 2) not null check (preco_unitario >= 0),
  quantidade integer not null check (quantidade > 0),
  -- snapshot dos adicionais: [{id, nome, preco}]
  adicionais jsonb not null default '[]'::jsonb,
  total_adicionais numeric(10, 2) not null default 0 check (total_adicionais >= 0),
  total numeric(10, 2) not null check (total >= 0),
  observacao text,
  created_at timestamptz not null default now()
);

create table if not exists public.order_status_history (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  status public.order_status not null,
  alterado_por uuid references public.profiles (id) on delete set null,
  observacao text,
  created_at timestamptz not null default clock_timestamp()
);

create index if not exists orders_cliente_idx on public.orders (cliente_id);
create index if not exists orders_status_idx on public.orders (status);
create index if not exists orders_created_at_idx on public.orders (created_at desc);
create index if not exists order_items_order_idx on public.order_items (order_id);
create index if not exists order_items_product_idx on public.order_items (product_id);
create index if not exists order_status_history_order_idx
  on public.order_status_history (order_id, created_at desc);

-- ============================================================================
-- 7. TRIGGERS DE updated_at
-- ============================================================================
drop trigger if exists set_updated_at_categories on public.categories;
create trigger set_updated_at_categories
  before update on public.categories
  for each row execute function public.set_updated_at();

drop trigger if exists set_updated_at_products on public.products;
create trigger set_updated_at_products
  before update on public.products
  for each row execute function public.set_updated_at();

drop trigger if exists set_updated_at_addons on public.addons;
create trigger set_updated_at_addons
  before update on public.addons
  for each row execute function public.set_updated_at();

drop trigger if exists set_updated_at_orders on public.orders;
create trigger set_updated_at_orders
  before update on public.orders
  for each row execute function public.set_updated_at();

drop trigger if exists set_updated_at_delivery_settings on public.delivery_settings;
create trigger set_updated_at_delivery_settings
  before update on public.delivery_settings
  for each row execute function public.set_updated_at();

-- ============================================================================
-- 8. TRIGGERS DE PEDIDO
-- ============================================================================

-- Valida a máquina de estados e marca timestamps de saída/entrega/cancelamento.
create or replace function public.orders_status_guard()
returns trigger
language plpgsql
as $$
begin
  if new.status is distinct from old.status then
    if old.status in ('entregue', 'cancelado') then
      raise exception 'Pedido já finalizado não pode mudar de status.';
    end if;

    if not (
      (old.status = 'novo'       and new.status in ('preparando', 'cancelado')) or
      (old.status = 'preparando' and new.status in ('saindo', 'cancelado')) or
      (old.status = 'saindo'     and new.status in ('entregue', 'cancelado'))
    ) then
      raise exception 'Transição de status inválida: % → %.', old.status, new.status;
    end if;

    if new.status = 'saindo' then
      new.saiu_em := now();
    elsif new.status = 'entregue' then
      new.entregue_em := now();
    elsif new.status = 'cancelado' then
      new.cancelado_em := now();
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists orders_status_guard on public.orders;
create trigger orders_status_guard
  before update of status on public.orders
  for each row
  execute function public.orders_status_guard();

-- Registra automaticamente o histórico de status.
-- SECURITY DEFINER porque order_status_history não tem policy de insert
-- para clientes: só funções/triggers do sistema gravam ali.
create or replace function public.log_order_status()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.order_status_history (order_id, status, alterado_por, observacao)
    values (new.id, new.status, auth.uid(), 'Pedido criado');
  elsif new.status is distinct from old.status then
    insert into public.order_status_history (order_id, status, alterado_por)
    values (new.id, new.status, auth.uid());
  end if;

  return new;
end;
$$;

drop trigger if exists orders_log_status on public.orders;
create trigger orders_log_status
  after insert or update of status on public.orders
  for each row
  execute function public.log_order_status();

-- ============================================================================
-- 9. RLS — PERFIS
-- ============================================================================
-- Remove políticas antigas das tabelas gerenciadas por este schema. Isso
-- garante que uma reexecução (ou uma versão anterior) não deixe policies
-- permissivas órfãs. O schema é a fonte única de verdade para RLS.
do $$
declare
  pol record;
begin
  for pol in
    select policyname, tablename
    from pg_policies
    where schemaname = 'public'
      and tablename in (
        'profiles',
        'categories',
        'products',
        'addons',
        'product_addons',
        'delivery_settings',
        'orders',
        'order_items',
        'order_status_history'
      )
  loop
    execute format(
      'drop policy if exists %I on public.%I',
      pol.policyname,
      pol.tablename
    );
  end loop;
end $$;

drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own"
  on public.profiles for select to authenticated
  using (auth.uid() = id);

drop policy if exists "profiles_select_admin" on public.profiles;
create policy "profiles_select_admin"
  on public.profiles for select to authenticated
  using (public.is_admin());

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
  on public.profiles for insert to authenticated
  with check (
    auth.uid() = id
    and (role = 'cliente' or public.is_admin())
  );

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles for update to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

drop policy if exists "profiles_update_admin" on public.profiles;
create policy "profiles_update_admin"
  on public.profiles for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

grant select, insert, update on public.profiles to authenticated;

-- ============================================================================
-- 10. RLS — CARDÁPIO (leitura pública, escrita só admin)
-- ============================================================================
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.addons enable row level security;
alter table public.product_addons enable row level security;

-- categories
drop policy if exists "categories_public_read" on public.categories;
create policy "categories_public_read"
  on public.categories for select to anon, authenticated
  using (ativo = true);

drop policy if exists "categories_admin_all" on public.categories;
create policy "categories_admin_all"
  on public.categories for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- products
drop policy if exists "products_public_read" on public.products;
create policy "products_public_read"
  on public.products for select to anon, authenticated
  using (
    ativo = true
    and exists (
      select 1 from public.categories c
      where c.id = products.category_id and c.ativo = true
    )
  );

drop policy if exists "products_admin_all" on public.products;
create policy "products_admin_all"
  on public.products for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- addons
drop policy if exists "addons_public_read" on public.addons;
create policy "addons_public_read"
  on public.addons for select to anon, authenticated
  using (ativo = true);

drop policy if exists "addons_admin_all" on public.addons;
create policy "addons_admin_all"
  on public.addons for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- product_addons
drop policy if exists "product_addons_public_read" on public.product_addons;
create policy "product_addons_public_read"
  on public.product_addons for select to anon, authenticated
  using (
    ativo = true
    and exists (
      select 1 from public.products p
      where p.id = product_addons.product_id and p.ativo = true
    )
  );

drop policy if exists "product_addons_admin_all" on public.product_addons;
create policy "product_addons_admin_all"
  on public.product_addons for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

revoke all on public.categories, public.products, public.addons, public.product_addons
  from anon;
grant select on public.categories, public.products, public.addons, public.product_addons
  to anon;
grant select, insert, update, delete
  on public.categories, public.products, public.addons, public.product_addons
  to authenticated;

-- ============================================================================
-- 11. RLS — CONFIGURAÇÕES DE DELIVERY
-- ============================================================================
alter table public.delivery_settings enable row level security;

drop policy if exists "delivery_settings_public_read" on public.delivery_settings;
create policy "delivery_settings_public_read"
  on public.delivery_settings for select to anon, authenticated
  using (true);

drop policy if exists "delivery_settings_admin_all" on public.delivery_settings;
create policy "delivery_settings_admin_all"
  on public.delivery_settings for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

revoke all on public.delivery_settings from anon;
grant select on public.delivery_settings to anon;
grant select, insert, update, delete on public.delivery_settings to authenticated;

-- ============================================================================
-- 12. RLS — PEDIDOS (privados)
-- ============================================================================
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.order_status_history enable row level security;

-- O cliente lê apenas os próprios pedidos; o admin lê todos.
drop policy if exists "orders_select_own" on public.orders;
create policy "orders_select_own"
  on public.orders for select to authenticated
  using (cliente_id = auth.uid());

drop policy if exists "orders_select_admin" on public.orders;
create policy "orders_select_admin"
  on public.orders for select to authenticated
  using (public.is_admin());

drop policy if exists "orders_insert_admin" on public.orders;
create policy "orders_insert_admin"
  on public.orders for insert to authenticated
  with check (public.is_admin());

drop policy if exists "orders_update_admin" on public.orders;
create policy "orders_update_admin"
  on public.orders for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "orders_delete_admin" on public.orders;
create policy "orders_delete_admin"
  on public.orders for delete to authenticated
  using (public.is_admin());

-- Itens: visíveis junto com o pedido.
drop policy if exists "order_items_select_own" on public.order_items;
create policy "order_items_select_own"
  on public.order_items for select to authenticated
  using (
    exists (
      select 1 from public.orders o
      where o.id = order_items.order_id and o.cliente_id = auth.uid()
    )
  );

drop policy if exists "order_items_select_admin" on public.order_items;
create policy "order_items_select_admin"
  on public.order_items for select to authenticated
  using (public.is_admin());

drop policy if exists "order_items_admin_all" on public.order_items;
create policy "order_items_admin_all"
  on public.order_items for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- Histórico: visível junto com o pedido.
drop policy if exists "order_status_history_select_own" on public.order_status_history;
create policy "order_status_history_select_own"
  on public.order_status_history for select to authenticated
  using (
    exists (
      select 1 from public.orders o
      where o.id = order_status_history.order_id and o.cliente_id = auth.uid()
    )
  );

drop policy if exists "order_status_history_select_admin" on public.order_status_history;
create policy "order_status_history_select_admin"
  on public.order_status_history for select to authenticated
  using (public.is_admin());

drop policy if exists "order_status_history_admin_all" on public.order_status_history;
create policy "order_status_history_admin_all"
  on public.order_status_history for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

revoke all on public.orders, public.order_items, public.order_status_history from anon;
grant select, insert, update, delete
  on public.orders, public.order_items, public.order_status_history
  to authenticated;

-- ============================================================================
-- 13. FUNÇÕES DE NEGÓCIO
-- ============================================================================

-- Cria o pedido de forma atômica e segura:
--   * ignora preços enviados pelo cliente;
--   * busca preços e adicionais no banco;
--   * calcula subtotal, taxa e total no servidor;
--   * valida pedido mínimo, disponibilidade e forma de pagamento;
--   * grava snapshot de endereço, cliente e adicionais.
--
-- Payload esperado:
-- {
--   "tipo": "delivery" | "retirada",
--   "forma_pagamento": "pix" | "cartao" | "dinheiro",
--   "observacoes": "...",
--   "troco_para": 100.00,
--   "endereco": { "cep": "...", "endereco": "...", "numero": "...",
--                 "complemento": "...", "bairro": "...", "cidade": "...", "estado": "..." },
--   "itens": [
--     { "produto_id": "uuid", "quantidade": 2, "adicionais": ["uuid"], "observacao": "..." }
--   ]
-- }
create or replace function public.create_order(p_payload jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_profile public.profiles%rowtype;
  v_settings public.delivery_settings%rowtype;
  v_order_id uuid;
  v_numero bigint;
  v_tipo public.order_type;
  v_forma public.payment_method;
  v_status_pag public.payment_status := 'pendente';
  v_endereco jsonb;
  v_obs text;
  v_troco numeric(10, 2);
  v_subtotal numeric(10, 2) := 0;
  v_taxa numeric(10, 2) := 0;
  v_total numeric(10, 2);
  v_tempo_min integer;
  v_tempo_max integer;
  v_formas jsonb;
  v_bairro text;
  v_zona jsonb;
  v_item jsonb;
  v_product public.products%rowtype;
  v_preco numeric(10, 2);
  v_qtd integer;
  v_addon_id uuid;
  v_preco_addon numeric(10, 2);
  v_addon_json jsonb;
  v_addons_json jsonb;
  v_addons_total numeric(10, 2);
  v_item_total numeric(10, 2);
begin
  if v_uid is null then
    raise exception 'É necessário estar autenticado para criar um pedido.';
  end if;

  select * into v_profile from public.profiles where id = v_uid;
  if not found then
    raise exception 'Perfil do cliente não encontrado.';
  end if;

  if p_payload is null
     or p_payload -> 'itens' is null
     or jsonb_typeof(p_payload -> 'itens') <> 'array'
     or jsonb_array_length(p_payload -> 'itens') = 0 then
    raise exception 'O pedido precisa ter pelo menos um item.';
  end if;

  v_tipo := coalesce((p_payload ->> 'tipo')::public.order_type, 'delivery');
  v_forma := coalesce((p_payload ->> 'forma_pagamento')::public.payment_method, 'pix');
  v_obs := nullif(trim(p_payload ->> 'observacoes'), '');
  v_endereco := p_payload -> 'endereco';
  v_troco := nullif(p_payload ->> 'troco_para', '')::numeric;

  select * into v_settings from public.delivery_settings where id = 1;
  if not found then
    raise exception 'Configurações de delivery não cadastradas.';
  end if;

  if not v_settings.aceitar_pedidos then
    raise exception 'O restaurante não está aceitando pedidos neste momento.';
  end if;

  v_formas := coalesce(
    v_settings.formas_pagamento,
    '["pix","cartao","dinheiro"]'::jsonb
  );
  if not (v_formas ? v_forma::text) then
    raise exception 'Forma de pagamento indisponível.';
  end if;

  if v_forma <> 'dinheiro' then
    v_troco := null;
  end if;

  if v_tipo = 'delivery' then
    if v_endereco is null
       or nullif(trim(v_endereco ->> 'endereco'), '') is null
       or nullif(trim(v_endereco ->> 'numero'), '') is null
       or nullif(trim(v_endereco ->> 'bairro'), '') is null
       or nullif(trim(v_endereco ->> 'cidade'), '') is null
       or nullif(trim(v_endereco ->> 'cep'), '') is null then
      raise exception 'Endereço de entrega incompleto.';
    end if;

    v_bairro := trim(v_endereco ->> 'bairro');

    select z.zona into v_zona
    from jsonb_array_elements(coalesce(v_settings.zonas_entrega, '[]'::jsonb)) as z(zona)
    where lower(trim(z.zona ->> 'bairro')) = lower(v_bairro)
    limit 1;

    if v_zona is not null then
      v_taxa := coalesce((v_zona ->> 'taxa')::numeric, v_settings.taxa_entrega_padrao);
      v_tempo_min := coalesce((v_zona ->> 'tempo_min')::integer, v_settings.tempo_entrega_min);
      v_tempo_max := coalesce((v_zona ->> 'tempo_max')::integer, v_settings.tempo_entrega_max);
    else
      v_taxa := v_settings.taxa_entrega_padrao;
      v_tempo_min := v_settings.tempo_entrega_min;
      v_tempo_max := v_settings.tempo_entrega_max;
    end if;
  else
    v_taxa := 0;
    v_tempo_min := v_settings.tempo_entrega_min;
    v_tempo_max := v_settings.tempo_entrega_max;
  end if;

  insert into public.orders (
    cliente_id, status, tipo, status_pagamento, forma_pagamento,
    subtotal, taxa_entrega, desconto, total, troco_para, observacoes,
    cliente_nome, cliente_telefone, cliente_whatsapp, endereco_entrega,
    previsao_entrega
  )
  values (
    v_uid, 'novo', v_tipo, v_status_pag, v_forma,
    0, v_taxa, 0, 0, v_troco, v_obs,
    v_profile.nome, v_profile.telefone, v_profile.whatsapp,
    case when v_tipo = 'delivery' then coalesce(v_endereco, '{}'::jsonb) else null end,
    now() + make_interval(mins => v_tempo_max)
  )
  returning id, numero into v_order_id, v_numero;

  for v_item in select * from jsonb_array_elements(p_payload -> 'itens')
  loop
    v_qtd := coalesce((v_item ->> 'quantidade')::integer, 0);
    if v_qtd < 1 or v_qtd > 50 then
      raise exception 'Quantidade inválida para o item.';
    end if;

    if nullif(v_item ->> 'produto_id', '') is null then
      raise exception 'Produto inválido no pedido.';
    end if;

    select p.* into v_product
    from public.products p
    join public.categories c on c.id = p.category_id
    where p.id = (v_item ->> 'produto_id')::uuid
      and p.ativo = true
      and c.ativo = true;

    if not found then
      raise exception 'Produto indisponível no cardápio.';
    end if;

    v_preco := coalesce(v_product.preco_promocional, v_product.preco);
    v_addons_json := '[]'::jsonb;
    v_addons_total := 0;

    if v_item ? 'adicionais'
       and jsonb_typeof(v_item -> 'adicionais') = 'array' then
      for v_addon_id in
        select (a.value #>> '{}')::uuid
        from jsonb_array_elements(v_item -> 'adicionais') as a(value)
      loop
        select
          coalesce(pa.preco_personalizado, ad.preco),
          jsonb_build_object(
            'id', ad.id,
            'nome', ad.nome,
            'preco', coalesce(pa.preco_personalizado, ad.preco)
          )
        into v_preco_addon, v_addon_json
        from public.product_addons pa
        join public.addons ad on ad.id = pa.addon_id
        where pa.product_id = v_product.id
          and pa.addon_id = v_addon_id
          and pa.ativo = true
          and ad.ativo = true;

        if not found then
          raise exception 'Adicional indisponível para o produto selecionado.';
        end if;

        v_addons_json := v_addons_json || jsonb_build_array(v_addon_json);
        v_addons_total := v_addons_total + v_preco_addon;
      end loop;
    end if;

    v_item_total := (v_preco + v_addons_total) * v_qtd;

    insert into public.order_items (
      order_id, product_id, nome_produto, preco_unitario, quantidade,
      adicionais, total_adicionais, total, observacao
    )
    values (
      v_order_id, v_product.id, v_product.nome, v_preco, v_qtd,
      v_addons_json, v_addons_total * v_qtd, v_item_total,
      nullif(trim(v_item ->> 'observacao'), '')
    );

    v_subtotal := v_subtotal + v_item_total;
  end loop;

  if v_tipo = 'delivery' and v_subtotal < v_settings.pedido_minimo then
    raise exception 'Pedido mínimo de R$ % não atingido.', v_settings.pedido_minimo;
  end if;

  v_total := v_subtotal + v_taxa;

  update public.orders
  set subtotal = v_subtotal,
      total = v_total,
      previsao_entrega = now() + make_interval(mins => v_tempo_max)
  where id = v_order_id;

  return jsonb_build_object(
    'pedido_id', v_order_id,
    'numero', v_numero,
    'subtotal', v_subtotal,
    'taxa_entrega', v_taxa,
    'total', v_total,
    'previsao_min', v_tempo_min,
    'previsao_max', v_tempo_max
  );
end;
$$;

revoke all on function public.create_order(jsonb) from public;
grant execute on function public.create_order(jsonb) to authenticated;

-- Cancela um pedido: cliente pode cancelar o próprio pedido enquanto
-- ainda está em "novo" ou "preparando"; admin pode cancelar nesses estados.
create or replace function public.cancel_order(p_order_id uuid, p_motivo text default null)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.orders%rowtype;
begin
  select * into v_order from public.orders where id = p_order_id for update;
  if not found then
    raise exception 'Pedido não encontrado.';
  end if;

  if not (v_order.cliente_id = auth.uid() or public.is_admin()) then
    raise exception 'Sem permissão para cancelar este pedido.';
  end if;

  if v_order.status not in ('novo', 'preparando') then
    raise exception 'Este pedido não pode mais ser cancelado.';
  end if;

  update public.orders
  set status = 'cancelado',
      cancelado_motivo = coalesce(nullif(trim(p_motivo), ''), 'Cancelado pelo cliente')
  where id = p_order_id;

  return true;
end;
$$;

revoke all on function public.cancel_order(uuid, text) from public;
grant execute on function public.cancel_order(uuid, text) to authenticated;

-- Move o pedido no Kanban (somente admin). A validação da transição fica
-- no trigger orders_status_guard; o histórico é gravado automaticamente.
create or replace function public.set_order_status(
  p_order_id uuid,
  p_status public.order_status,
  p_observacao text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.orders%rowtype;
begin
  if not public.is_admin() then
    raise exception 'Apenas administradores podem alterar o status do pedido.';
  end if;

  update public.orders
  set status = p_status
  where id = p_order_id
  returning * into v_order;

  if not found then
    raise exception 'Pedido não encontrado.';
  end if;

  if nullif(trim(p_observacao), '') is not null then
    update public.order_status_history
    set observacao = trim(p_observacao)
    where id = (
      select id from public.order_status_history
      where order_id = p_order_id
      order by created_at desc
      limit 1
    );
  end if;

  return jsonb_build_object(
    'pedido_id', v_order.id,
    'numero', v_order.numero,
    'status', v_order.status
  );
end;
$$;

revoke all on function public.set_order_status(uuid, public.order_status, text) from public;
grant execute on function public.set_order_status(uuid, public.order_status, text) to authenticated;

-- Métricas do dashboard (somente admin).
create or replace function public.admin_metrics(
  p_from date default (current_date - 7),
  p_to date default current_date
)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_result jsonb;
begin
  if not public.is_admin() then
    raise exception 'Acesso restrito a administradores.';
  end if;

  select jsonb_build_object(
    'periodo_inicio', p_from,
    'periodo_fim', p_to,
    'pedidos', count(*),
    'faturamento', coalesce(sum(total) filter (where status <> 'cancelado'), 0),
    'ticket_medio', coalesce(round(avg(total) filter (where status <> 'cancelado'), 2), 0),
    'em_andamento', count(*) filter (where status in ('novo', 'preparando', 'saindo')),
    'concluidos', count(*) filter (where status = 'entregue'),
    'cancelados', count(*) filter (where status = 'cancelado')
  )
  into v_result
  from public.orders
  where created_at::date between p_from and p_to;

  return v_result;
end;
$$;

revoke all on function public.admin_metrics(date, date) from public;
grant execute on function public.admin_metrics(date, date) to authenticated;

-- Menu público em uma única chamada (categorias + produtos + adicionais).
-- SECURITY INVOKER: as políticas de RLS do chamador continuam valendo.
create or replace function public.get_public_menu()
returns jsonb
language sql
stable
security invoker
set search_path = public
as $$
  select coalesce(
    jsonb_agg(cat_json order by cat_ordem, cat_nome),
    '[]'::jsonb
  )
  from (
    select
      c.ordem as cat_ordem,
      c.nome as cat_nome,
      jsonb_build_object(
        'id', c.id,
        'slug', c.slug,
        'nome', c.nome,
        'descricao', c.descricao,
        'emoji', c.emoji,
        'ordem', c.ordem,
        'produtos', coalesce((
          select jsonb_agg(
            jsonb_build_object(
              'id', p.id,
              'slug', p.slug,
              'nome', p.nome,
              'descricao', p.descricao,
              'preco', coalesce(p.preco_promocional, p.preco),
              'preco_original', p.preco,
              'imagem_url', p.imagem_url,
              'emoji', p.emoji,
              'destaque', p.destaque,
              'tag', p.tag,
              'adicionais', coalesce((
                select jsonb_agg(
                  jsonb_build_object(
                    'id', a.id,
                    'nome', a.nome,
                    'descricao', a.descricao,
                    'preco', coalesce(pa.preco_personalizado, a.preco),
                    'max_por_item', a.max_por_item
                  )
                  order by a.ordem, a.nome
                )
                from public.product_addons pa
                join public.addons a on a.id = pa.addon_id
                where pa.product_id = p.id
                  and pa.ativo = true
                  and a.ativo = true
              ), '[]'::jsonb)
            )
            order by p.destaque desc, p.ordem, p.nome
          )
          from public.products p
          where p.category_id = c.id
            and p.ativo = true
        ), '[]'::jsonb)
      ) as cat_json
    from public.categories c
    where c.ativo = true
      and exists (
        select 1 from public.products p
        where p.category_id = c.id and p.ativo = true
      )
  ) sub;
$$;

revoke all on function public.get_public_menu() from public;
grant execute on function public.get_public_menu() to anon, authenticated;

-- ============================================================================
-- 14. REALTIME (acompanhamento de pedidos)
-- ============================================================================
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = 'orders'
    ) then
      execute 'alter publication supabase_realtime add table public.orders';
    end if;

    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = 'order_status_history'
    ) then
      execute 'alter publication supabase_realtime add table public.order_status_history';
    end if;
  end if;
end $$;

-- ============================================================================
-- 15. PROMOVER ADMINISTRADOR
-- Execute no SQL Editor, trocando o e-mail. Depois saia e entre no app
-- novamente para recarregar o perfil.
-- ============================================================================
-- update public.profiles set role = 'admin' where email = 'seu-email@exemplo.com';

-- ============================================================================
-- FIM DO SCHEMA
-- ============================================================================
