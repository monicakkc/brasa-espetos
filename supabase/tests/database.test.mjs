import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { PGlite } from "@electric-sql/pglite";

/**
 * Teste de integração do banco (schema + seed + RLS + triggers + funções).
 *
 * Usa PGlite (PostgreSQL em WASM) e simula o mínimo do ambiente Supabase:
 * schema auth, tabela auth.users e função auth.uid(). A extensão pgcrypto é
 * removida porque gen_random_uuid() já é nativo no PostgreSQL usado pelo PGlite.
 *
 * Execute com: npm run test:db
 */

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const schemaPath = path.join(__dirname, "..", "schema.sql");
const seedPath = path.join(__dirname, "..", "seed.sql");

const C1 = "11111111-1111-4111-8111-111111111111";
const C2 = "22222222-2222-4222-8222-222222222222";
const ADMIN = "33333333-3333-4333-8333-333333333333";
const C4 = "44444444-4444-4444-8444-444444444444";

const db = new PGlite();
const results = [];

function ok(name, detail = "") {
  results.push({ name, detail });
  console.log(`OK   ${name}${detail ? ` — ${detail}` : ""}`);
}

function assert(condition, message) {
  if (!condition) throw new Error(`ASSERT: ${message}`);
}

function approx(actual, expected, message) {
  assert(
    Math.abs(Number(actual) - Number(expected)) < 0.005,
    `${message}: esperado ${expected}, recebido ${actual}`,
  );
}

async function q(sql, params) {
  const res = await db.query(sql, params);
  return res.rows;
}

async function one(sql, params) {
  const rows = await q(sql, params);
  return rows[0];
}

async function clearUser() {
  await db.exec("reset role;");
  await db.exec("select set_config('request.jwt.claim.sub', '', false);");
}

async function as(uid, role, fn) {
  await db.exec(
    `select set_config('request.jwt.claim.sub', ${uid ? `'${uid}'` : "''"}, false);`,
  );
  await db.exec(`set role ${role};`);
  try {
    return await fn();
  } finally {
    await db.exec("reset role;");
  }
}

async function expectError(fn, includes, label) {
  try {
    await fn();
  } catch (error) {
    const message = String(error.message || error);
    assert(
      message.toLowerCase().includes(includes.toLowerCase()),
      `${label}: mensagem inesperada: ${message}`,
    );
    ok(label);
    return;
  }
  throw new Error(`ASSERT: ${label} deveria ter falhado`);
}

(async () => {
  // --------------------------------------------------------------------------
  // Preparação do ambiente Supabase simulado
  // --------------------------------------------------------------------------
  await db.exec(`
    create schema if not exists auth;
    create table if not exists auth.users (
      id uuid primary key,
      email text,
      raw_user_meta_data jsonb default '{}'::jsonb,
      created_at timestamptz not null default now()
    );
    create or replace function auth.uid()
    returns uuid
    language sql
    stable
    as $$
      select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
    $$;
    create role anon nologin;
    create role authenticated nologin;
  `);
  ok("Ambiente Supabase simulado (auth.users, auth.uid, roles)");

  // --------------------------------------------------------------------------
  // Schema + seed
  // --------------------------------------------------------------------------
  let schema = fs.readFileSync(schemaPath, "utf8");
  schema = schema.replace(/create extension if not exists pgcrypto;/i, "");
  await db.exec(schema);
  ok("schema.sql executado sem erros");

  const seed = fs.readFileSync(seedPath, "utf8");
  await db.exec(seed);
  ok("seed.sql executado sem erros");

  const counts = await one(`
    select
      (select count(*) from public.categories)::int as categorias,
      (select count(*) from public.products)::int as produtos,
      (select count(*) from public.addons)::int as adicionais,
      (select count(*) from public.product_addons)::int as vinculos,
      (select count(*) from public.delivery_settings)::int as configuracoes
  `);
  assert(counts.categorias === 4, "4 categorias");
  assert(counts.produtos === 20, "20 produtos");
  assert(counts.adicionais === 5, "5 adicionais");
  assert(counts.configuracoes === 1, "1 configuração");
  ok("Seed carregado", JSON.stringify(counts));

  // Idempotência do seed
  await db.exec(seed);
  const afterSeed = await one(
    "select (select count(*) from public.products)::int as produtos",
  );
  assert(afterSeed.produtos === 20, "seed idempotente");
  ok("Seed idempotente (20 produtos após reexecução)");

  // --------------------------------------------------------------------------
  // Cardápio público (anon)
  // --------------------------------------------------------------------------
  const menuAnon = await as(null, "anon", async () => {
    const row = await one("select public.get_public_menu() as menu");
    return row.menu;
  });
  assert(Array.isArray(menuAnon), "menu é array");
  assert(menuAnon.length === 4, "4 categorias no menu público");
  const totalProdutos = menuAnon.reduce((acc, c) => acc + c.produtos.length, 0);
  assert(totalProdutos === 20, "20 produtos no menu público");
  const picanhaMenu = menuAnon
    .flatMap((c) => c.produtos)
    .find((p) => p.slug === "esp-picanha");
  assert(picanhaMenu, "picanha no menu");
  assert(picanhaMenu.adicionais.length === 3, "picanha com 3 adicionais");
  approx(picanhaMenu.preco, 14.9, "preço da picanha");
  ok("RLS pública permite ler o cardápio", `${menuAnon.length} categorias / ${totalProdutos} produtos`);

  // Produto inativo some do menu
  await db.exec(
    "update public.products set ativo = false where slug = 'esp-camarao'",
  );
  const menuSemCamarao = await as(null, "anon", async () => {
    const row = await one("select public.get_public_menu() as menu");
    return row.menu;
  });
  const totalSemCamarao = menuSemCamarao.reduce(
    (acc, c) => acc + c.produtos.length,
    0,
  );
  assert(totalSemCamarao === 19, "produto inativo oculto");
  await db.exec(
    "update public.products set ativo = true where slug = 'esp-camarao'",
  );
  ok("Produto inativo não aparece no cardápio público");

  // Categoria inativa some com seus produtos
  await db.exec(
    "update public.categories set ativo = false where slug = 'bebidas'",
  );
  const menuSemBebidas = await as(null, "anon", async () => {
    const row = await one("select public.get_public_menu() as menu");
    return row.menu;
  });
  assert(menuSemBebidas.length === 3, "categoria inativa oculta");
  await db.exec(
    "update public.categories set ativo = true where slug = 'bebidas'",
  );
  ok("Categoria inativa não aparece no cardápio público");

  // --------------------------------------------------------------------------
  // Perfis e trigger de cadastro
  // --------------------------------------------------------------------------
  await db.exec(`
    insert into auth.users (id, email, raw_user_meta_data) values
      ('${C1}', 'cliente1@teste.com', '{"nome":"Cliente Um","telefone":"11911112222","whatsapp":"11911112222","cep":"04538132","endereco":"Rua Teste","numero":"10","bairro":"Vila Andrade","cidade":"São Paulo","estado":"SP"}'::jsonb),
      ('${C2}', 'cliente2@teste.com', '{"nome":"Cliente Dois"}'::jsonb),
      ('${ADMIN}', 'admin@teste.com', '{"nome":"Admin Teste"}'::jsonb),
      ('${C4}', 'cliente4@teste.com', '{"nome":"Cliente Quatro"}'::jsonb);
  `);
  const perfis = await q(
    "select id, nome, role, telefone, bairro from public.profiles order by email",
  );
  assert(perfis.length === 4, "trigger criou 4 perfis");
  assert(perfis.every((p) => p.role === "cliente"), "todos começam como cliente");
  const c1Profile = perfis.find((p) => p.id === C1);
  assert(c1Profile.nome === "Cliente Um", "nome do metadata");
  assert(c1Profile.telefone === "11911112222", "telefone do metadata");
  assert(c1Profile.bairro === "Vila Andrade", "bairro do metadata");
  ok("Trigger handle_new_user cria perfil completo");

  // Promoção manual (service role / SQL Editor)
  await db.exec(
    `update public.profiles set role = 'admin' where id = '${ADMIN}'`,
  );
  const adminRole = await one(
    `select role from public.profiles where id = '${ADMIN}'`,
  );
  assert(adminRole.role === "admin", "admin promovido");
  ok("Promoção manual a administrador funciona");

  // Cliente não consegue se promover via UPDATE
  await as(C1, "authenticated", async () => {
    await db.query(
      `update public.profiles set role = 'admin' where id = '${C1}'`,
    );
  });
  const c1After = await one(
    `select role from public.profiles where id = '${C1}'`,
  );
  assert(c1After.role === "cliente", "role protegido no update");
  ok("Cliente não consegue se promover via UPDATE");

  // Cliente só vê o próprio perfil
  const visibleProfiles = await as(C1, "authenticated", () =>
    one("select count(*)::int as total from public.profiles"),
  );
  assert(visibleProfiles.total === 1, "cliente vê 1 perfil");
  const adminVisibleProfiles = await as(ADMIN, "authenticated", () =>
    one("select count(*)::int as total from public.profiles"),
  );
  assert(adminVisibleProfiles.total === 4, "admin vê 4 perfis");
  ok("RLS de perfis: cliente vê o próprio; admin vê todos");

  // Cliente não consegue inserir perfil com role admin
  await db.exec(`delete from public.profiles where id = '${C4}'`);
  await expectError(
    () =>
      as(C4, "authenticated", async () => {
        await db.query(
          `insert into public.profiles (id, nome, email, role) values ('${C4}', 'Hacker', 'cliente4@teste.com', 'admin')`,
        );
      }),
    "row-level security",
    "INSERT com role admin bloqueado pela RLS",
  );
  await as(C4, "authenticated", async () => {
    await db.query(
      `insert into public.profiles (id, nome, email, role) values ('${C4}', 'Cliente Quatro', 'cliente4@teste.com', 'cliente')`,
    );
  });
  const c4 = await one(
    `select role from public.profiles where id = '${C4}'`,
  );
  assert(c4.role === "cliente", "insert cliente permitido");
  ok("Cliente pode criar o próprio perfil apenas como cliente");

  // --------------------------------------------------------------------------
  // Criação de pedidos
  // --------------------------------------------------------------------------
  const picanha = await one(
    "select id, preco from public.products where slug = 'esp-picanha'",
  );
  const farofa = await one(
    "select id, preco from public.addons where slug = 'farofa-extra'",
  );

  const orderPayload = {
    tipo: "delivery",
    forma_pagamento: "pix",
    observacoes: "Sem cebola",
    endereco: {
      cep: "04538-132",
      endereco: "Rua Itapaiúna",
      numero: "250",
      complemento: "Apto 71",
      bairro: "Vila Andrade",
      cidade: "São Paulo",
      estado: "SP",
    },
    itens: [
      {
        produto_id: picanha.id,
        quantidade: 2,
        adicionais: [farofa.id],
        observacao: "Bem passado",
      },
    ],
  };

  const orderAResult = await as(C1, "authenticated", async () =>
    one("select public.create_order($1::jsonb) as result", [
      JSON.stringify(orderPayload),
    ]),
  );
  const orderA = orderAResult.result;
  approx(orderA.subtotal, 37.6, "subtotal do pedido A");
  approx(orderA.taxa_entrega, 7.9, "taxa da Vila Andrade");
  approx(orderA.total, 45.5, "total do pedido A");
  assert(orderA.previsao_max === 55, "prazo máximo da zona");
  ok("create_order calcula preços, adicional e taxa por bairro");

  const orderAItems = await as(C1, "authenticated", () =>
    q("select * from public.order_items where order_id = $1", [orderA.pedido_id]),
  );
  assert(orderAItems.length === 1, "1 item no pedido A");
  approx(orderAItems[0].total, 37.6, "total do item");
  approx(orderAItems[0].total_adicionais, 7.8, "total de adicionais");
  assert(orderAItems[0].adicionais.length === 1, "snapshot de adicional");
  assert(orderAItems[0].observacao === "Bem passado", "observação do item");
  ok("Itens do pedido guardam preço, adicionais e observação");

  const historyA = await as(C1, "authenticated", () =>
    q(
      "select status, alterado_por from public.order_status_history where order_id = $1 order by created_at",
      [orderA.pedido_id],
    ),
  );
  assert(historyA.length === 1, "1 registro de histórico");
  assert(historyA[0].status === "novo", "status inicial novo");
  assert(historyA[0].alterado_por === C1, "histórico registra o cliente");
  ok("Histórico inicial registrado automaticamente");

  // Pedido abaixo do mínimo falha
  await expectError(
    () =>
      as(C1, "authenticated", async () => {
        await db.query("select public.create_order($1::jsonb)", [
          JSON.stringify({
            tipo: "delivery",
            forma_pagamento: "pix",
            endereco: orderPayload.endereco,
            itens: [{ produto_id: picanha.id, quantidade: 1 }],
          }),
        ]);
      }),
    "Pedido mínimo",
    "Pedido abaixo do mínimo é recusado",
  );

  // Retirada não cobra taxa nem exige endereço
  const pickupResult = await as(C1, "authenticated", async () =>
    one("select public.create_order($1::jsonb) as result", [
      JSON.stringify({
        tipo: "retirada",
        forma_pagamento: "dinheiro",
        troco_para: 50,
        itens: [{ produto_id: picanha.id, quantidade: 1 }],
      }),
    ]),
  );
  approx(pickupResult.result.taxa_entrega, 0, "taxa de retirada");
  approx(pickupResult.result.total, 14.9, "total de retirada");
  const pickupRow = await as(C1, "authenticated", () =>
    one("select tipo, endereco_entrega, troco_para from public.orders where id = $1", [
      pickupResult.result.pedido_id,
    ]),
  );
  assert(pickupRow.tipo === "retirada", "tipo retirada");
  assert(pickupRow.endereco_entrega === null, "sem endereço na retirada");
  approx(pickupRow.troco_para, 50, "troco gravado");
  ok("Pedido de retirada não cobra taxa e dispensa endereço");

  // --------------------------------------------------------------------------
  // Privacidade dos pedidos
  // --------------------------------------------------------------------------
  const c1Orders = await as(C1, "authenticated", () =>
    one("select count(*)::int as total from public.orders"),
  );
  assert(c1Orders.total === 2, "cliente 1 vê 2 pedidos");
  const c2Orders = await as(C2, "authenticated", () =>
    one("select count(*)::int as total from public.orders"),
  );
  assert(c2Orders.total === 0, "cliente 2 não vê pedidos alheios");
  const c2Items = await as(C2, "authenticated", () =>
    one("select count(*)::int as total from public.order_items"),
  );
  assert(c2Items.total === 0, "cliente 2 não vê itens alheios");
  const c2History = await as(C2, "authenticated", () =>
    one("select count(*)::int as total from public.order_status_history"),
  );
  assert(c2History.total === 0, "cliente 2 não vê histórico alheio");
  const adminOrders = await as(ADMIN, "authenticated", () =>
    one("select count(*)::int as total from public.orders"),
  );
  assert(adminOrders.total === 2, "admin vê os 2 pedidos");
  ok("RLS de pedidos: cliente vê apenas os próprios; admin vê todos");

  // --------------------------------------------------------------------------
  // Kanban / transições de status
  // --------------------------------------------------------------------------
  await as(ADMIN, "authenticated", async () => {
    await db.query("select public.set_order_status($1, 'preparando')", [
      orderA.pedido_id,
    ]);
  });
  let statusA = await one("select status from public.orders where id = $1", [
    orderA.pedido_id,
  ]);
  assert(statusA.status === "preparando", "status preparando");
  await expectError(
    () =>
      as(ADMIN, "authenticated", async () => {
        await db.query("select public.set_order_status($1, 'entregue')", [
          orderA.pedido_id,
        ]);
      }),
    "Transição de status inválida",
    "Transição novo/preparando → entregue é bloqueada",
  );
  await as(ADMIN, "authenticated", async () => {
    await db.query("select public.set_order_status($1, 'saindo')", [
      orderA.pedido_id,
    ]);
    await db.query("select public.set_order_status($1, 'entregue')", [
      orderA.pedido_id,
    ]);
  });
  const delivered = await one(
    "select status, saiu_em, entregue_em from public.orders where id = $1",
    [orderA.pedido_id],
  );
  assert(delivered.status === "entregue", "status entregue");
  assert(delivered.saiu_em && delivered.entregue_em, "timestamps preenchidos");
  const historyDelivered = await as(C1, "authenticated", () =>
    q(
      "select status from public.order_status_history where order_id = $1 order by created_at",
      [orderA.pedido_id],
    ),
  );
  assert(historyDelivered.length === 4, "4 registros de histórico");
  ok("Kanban: preparando → saindo → entregue + histórico e timestamps");

  await expectError(
    () =>
      as(ADMIN, "authenticated", async () => {
        await db.query("select public.set_order_status($1, 'preparando')", [
          orderA.pedido_id,
        ]);
      }),
    "já finalizado",
    "Pedido entregue não volta atrás",
  );

  await expectError(
    () =>
      as(C1, "authenticated", async () => {
        await db.query("select public.set_order_status($1, 'cancelado')", [
          orderA.pedido_id,
        ]);
      }),
    "Apenas administradores",
    "Cliente não altera status pelo Kanban",
  );

  // --------------------------------------------------------------------------
  // Cancelamento
  // --------------------------------------------------------------------------
  await as(C1, "authenticated", async () => {
    await db.query("select public.cancel_order($1, 'Desisti')", [
      pickupResult.result.pedido_id,
    ]);
  });
  const cancelledB = await one(
    "select status, cancelado_motivo, cancelado_em from public.orders where id = $1",
    [pickupResult.result.pedido_id],
  );
  assert(cancelledB.status === "cancelado", "status cancelado");
  assert(cancelledB.cancelado_motivo === "Desisti", "motivo gravado");
  assert(cancelledB.cancelado_em, "timestamp de cancelamento");
  ok("Cliente cancela o próprio pedido enquanto permitido");

  // Pedido C: preparando e cancelado pelo cliente
  const orderCResult = await as(C1, "authenticated", async () =>
    one("select public.create_order($1::jsonb) as result", [
      JSON.stringify({
        tipo: "delivery",
        forma_pagamento: "cartao",
        endereco: orderPayload.endereco,
        itens: [{ produto_id: picanha.id, quantidade: 3 }],
      }),
    ]),
  );
  const orderC = orderCResult.result;
  await as(ADMIN, "authenticated", async () => {
    await db.query("select public.set_order_status($1, 'preparando')", [
      orderC.pedido_id,
    ]);
  });
  const cancelC = await as(C1, "authenticated", async () =>
    one("select public.cancel_order($1) as ok", [orderC.pedido_id]),
  );
  assert(cancelC.ok === true, "cancelamento em preparando");
  const cancelledC = await one(
    "select status, cancelado_motivo from public.orders where id = $1",
    [orderC.pedido_id],
  );
  assert(cancelledC.status === "cancelado", "pedido C cancelado");
  assert(
    cancelledC.cancelado_motivo === "Cancelado pelo cliente",
    "motivo padrão",
  );
  ok("Cliente cancela pedido em preparando");

  // Pedido D: saindo não pode ser cancelado pelo cliente
  const orderDResult = await as(C1, "authenticated", async () =>
    one("select public.create_order($1::jsonb) as result", [
      JSON.stringify({
        tipo: "delivery",
        forma_pagamento: "pix",
        endereco: orderPayload.endereco,
        itens: [{ produto_id: picanha.id, quantidade: 3 }],
      }),
    ]),
  );
  const orderD = orderDResult.result;
  await as(ADMIN, "authenticated", async () => {
    await db.query("select public.set_order_status($1, 'preparando')", [
      orderD.pedido_id,
    ]);
    await db.query("select public.set_order_status($1, 'saindo')", [
      orderD.pedido_id,
    ]);
  });
  await expectError(
    () =>
      as(C1, "authenticated", async () => {
        await db.query("select public.cancel_order($1)", [orderD.pedido_id]);
      }),
    "não pode mais ser cancelado",
    "Pedido em rota não pode ser cancelado",
  );

  // --------------------------------------------------------------------------
  // Métricas do admin
  // --------------------------------------------------------------------------
  const metrics = await as(ADMIN, "authenticated", async () => {
    const row = await one("select public.admin_metrics() as metrics");
    return row.metrics;
  });
  assert(Number(metrics.pedidos) === 4, "4 pedidos no período");
  approx(metrics.faturamento, 98.1, "faturamento sem cancelados");
  approx(metrics.ticket_medio, 49.05, "ticket médio");
  assert(Number(metrics.em_andamento) === 1, "1 em andamento");
  assert(Number(metrics.concluidos) === 1, "1 concluído");
  assert(Number(metrics.cancelados) === 2, "2 cancelados");
  ok("admin_metrics agrega pedidos, faturamento, ticket e status");

  await expectError(
    () =>
      as(C1, "authenticated", async () => {
        await db.query("select public.admin_metrics()");
      }),
    "restrito a administradores",
    "Cliente não acessa métricas do admin",
  );

  // --------------------------------------------------------------------------
  // Regras finais
  // --------------------------------------------------------------------------
  const deliverySettings = await one(
    "select pedido_minimo, taxa_entrega_padrao, tempo_entrega_min, tempo_entrega_max, aceitar_pedidos from public.delivery_settings where id = 1",
  );
  approx(deliverySettings.pedido_minimo, 30, "pedido mínimo");
  approx(deliverySettings.taxa_entrega_padrao, 7.9, "taxa padrão");
  assert(deliverySettings.aceitar_pedidos === true, "aceitando pedidos");
  ok("Configuração de delivery carregada corretamente");

  await expectError(
    () =>
      as(ADMIN, "authenticated", async () => {
        await db.query("select public.delete_my_account()");
      }),
    "Contas administrativas",
    "Administrador não pode excluir a conta por esta função",
  );

  await as(C1, "authenticated", async () => {
    await db.query("select public.delete_my_account()");
  });
  const deletedAccount = await one(
    `select
       (select count(*)::int from auth.users where id = '${C1}') as auth_users,
       (select count(*)::int from public.profiles where id = '${C1}') as profiles,
       (select count(*)::int from public.orders where cliente_id = '${C1}') as orders,
       (select count(*)::int from public.order_items oi join public.orders o on o.id = oi.order_id where o.cliente_id = '${C1}') as items`,
  );
  assert(
    deletedAccount.auth_users === 0 &&
      deletedAccount.profiles === 0 &&
      deletedAccount.orders === 0 &&
      deletedAccount.items === 0,
    "conta, perfil, pedidos e itens foram removidos em cascata",
  );
  ok("Cliente exclui a própria conta e os pedidos associados");

  console.log("\n============================================================");
  console.log(`✅ ${results.length} verificações passaram.`);
  console.log("============================================================");
  await db.close();
})().catch(async (error) => {
  console.error("\n❌ FALHA NO TESTE");
  console.error(error);
  try {
    await db.close();
  } catch {}
  process.exit(1);
});
