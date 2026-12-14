-- ============================================================================
-- Brasa & Corte — Seed inicial (Parte 2)
-- Execute DEPOIS de supabase/schema.sql, no SQL Editor do Supabase.
--
-- O script é idempotente: usa os slugs como chave e atualiza os registros
-- existentes. Ele NÃO cria usuários (os perfis nascem do Auth) e NÃO cria
-- pedidos de exemplo.
-- ============================================================================

-- ============================================================================
-- 1. CATEGORIAS
-- ============================================================================
insert into public.categories (slug, nome, descricao, emoji, ordem, ativo)
values
  (
    'espetinhos',
    'Espetinhos',
    'Cortes selecionados, tempero da casa e aquele toque de carvão.',
    '🍢',
    1,
    true
  ),
  (
    'combos',
    'Combos',
    'Mais espeto, mais gente, mais brasa. Economia para dividir.',
    '🔥',
    2,
    true
  ),
  (
    'acompanhamentos',
    'Acompanhamentos',
    'Os parceiros certos para completar o prato.',
    '🍟',
    3,
    true
  ),
  (
    'bebidas',
    'Bebidas',
    'Geladas, triviais e sem complicação.',
    '🥤',
    4,
    true
  )
on conflict (slug) do update set
  nome = excluded.nome,
  descricao = excluded.descricao,
  emoji = excluded.emoji,
  ordem = excluded.ordem,
  ativo = true;

-- ============================================================================
-- 2. PRODUTOS
-- ============================================================================
with product_data (
  categoria,
  slug,
  nome,
  descricao,
  preco,
  imagem_url,
  emoji,
  destaque,
  tag,
  ordem
) as (
  values
    -- Espetinhos
    ('espetinhos', 'esp-picanha', 'Espetinho de Picanha',
     'Cubos de picanha, sal grosso e farofa da casa. O clássico da brasa.',
     14.90, 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=800&q=70',
     '🥩', true, 'Mais pedido', 1),
    ('espetinhos', 'esp-contrafile', 'Espetinho de Contra-filé',
     'Contra-filé macio temperado no alho e ervas, grelhado no ponto.',
     12.90, 'https://images.unsplash.com/photo-1558030006-450675393462?auto=format&fit=crop&w=800&q=70',
     '🍢', false, null, 2),
    ('espetinhos', 'esp-frango-bacon', 'Frango com Bacon',
     'Frango marinado, bacon crocante e melado de pimenta na finalização.',
     11.90, 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=800&q=70',
     '🍗', true, 'Favorito', 3),
    ('espetinhos', 'esp-linguica', 'Linguiça Artesanal',
     'Linguiça de porco artesanal, levemente defumada, com vinagrete.',
     10.90, 'https://images.unsplash.com/photo-1603360946369-dc9bb6258143?auto=format&fit=crop&w=800&q=70',
     '🌭', false, null, 4),
    ('espetinhos', 'esp-queijo', 'Queijo Coalho',
     'Queijo coalho na brasa com melaço de cana e orégano.',
     9.90, 'https://images.unsplash.com/photo-1559847844-5315695dadae?auto=format&fit=crop&w=800&q=70',
     '🧀', false, 'Vegetariano', 5),
    ('espetinhos', 'esp-legumes', 'Legumes na Brasa',
     'Abobrinha, berinjela, pimentão e cebola com azeite e ervas.',
     8.90, 'https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=800&q=70',
     '🥦', false, 'Vegano', 6),
    ('espetinhos', 'esp-camarao', 'Camarão na Brasa',
     'Camarões marinados no limão e alho, finalizados com manteiga de ervas.',
     16.90, 'https://images.unsplash.com/photo-1600891964092-4316c288032e?auto=format&fit=crop&w=800&q=70',
     '🍤', false, 'Premium', 7),

    -- Combos
    ('combos', 'combo-casal', 'Combo Brasa para 2',
     '6 espetinhos à escolha + 2 acompanhamentos + 2 bebidas.',
     79.90, 'https://images.unsplash.com/photo-1529193591184-b1d58069ecdd?auto=format&fit=crop&w=800&q=70',
     '🔥', true, 'Economize R$ 18', 1),
    ('combos', 'combo-familia', 'Combo Família',
     '12 espetinhos à escolha + 3 acompanhamentos + refrigerante 2L.',
     149.90, 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=800&q=70',
     '👨‍👩‍👧‍👦', false, 'Serve 4 a 5', 2),
    ('combos', 'combo-churrasqueiro', 'Combo do Churrasqueiro',
     '3 espetinhos + farofa + pão de alho + cerveja long neck.',
     49.90, 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=800&q=70',
     '🍺', false, null, 3),

    -- Acompanhamentos
    ('acompanhamentos', 'acomp-farofa', 'Farofa da Casa',
     'Farofa crocante com bacon, cebola e cheiro-verde.',
     5.90, 'https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=800&q=70',
     '🥣', false, null, 1),
    ('acompanhamentos', 'acomp-vinagrete', 'Vinagrete',
     'Tomate, cebola e pimentão frescos com azeite e vinagre.',
     4.90, 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=800&q=70',
     '🍅', false, null, 2),
    ('acompanhamentos', 'acomp-pao-alho', 'Pão de Alho',
     'Pão artesanal com creme de alho e queijo gratinado na brasa.',
     7.90, 'https://images.unsplash.com/photo-1573140247632-f8fd74997d5c?auto=format&fit=crop&w=800&q=70',
     '🧄', true, null, 3),
    ('acompanhamentos', 'acomp-mandioca', 'Mandioca Frita',
     'Mandioca crocante por fora e macia por dentro, com maionese da casa.',
     12.90, 'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?auto=format&fit=crop&w=800&q=70',
     '🍟', false, null, 4),
    ('acompanhamentos', 'acomp-arroz', 'Arroz Branco',
     'Arroz soltinho preparado na casa. Porção individual.',
     6.90, 'https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=800&q=70',
     '🍚', false, null, 5),

    -- Bebidas
    ('bebidas', 'beb-guarana', 'Guaraná Antarctica 2L',
     'Garrafa de 2 litros bem gelada, para dividir.',
     10.90, 'https://images.unsplash.com/photo-1629203851122-3726ecdf080e?auto=format&fit=crop&w=800&q=70',
     '🥤', false, null, 1),
    ('bebidas', 'beb-coca', 'Coca-Cola Lata 350ml',
     'Lata gelada, o clássico que nunca falha.',
     6.90, 'https://images.unsplash.com/photo-1629203851122-3726ecdf080e?auto=format&fit=crop&w=800&q=70',
     '🥤', false, null, 2),
    ('bebidas', 'beb-cerveja', 'Heineken Long Neck',
     '330ml, servida na temperatura ideal.',
     9.90, 'https://images.unsplash.com/photo-1546171753-97d7676e4602?auto=format&fit=crop&w=800&q=70',
     '🍺', true, null, 3),
    ('bebidas', 'beb-suco', 'Suco de Laranja 500ml',
     'Laranja espremida na hora, sem açúcar.',
     8.90, 'https://images.unsplash.com/photo-1600271886742-f049cd451bba?auto=format&fit=crop&w=800&q=70',
     '🍊', false, null, 4),
    ('bebidas', 'beb-agua', 'Água com Gás 500ml',
     'Uma opção leve e gelada para acompanhar.',
     4.50, 'https://images.unsplash.com/photo-1548839140-29a749e1cf4d?auto=format&fit=crop&w=800&q=70',
     '💧', false, null, 5)
)
insert into public.products (
  category_id,
  slug,
  nome,
  descricao,
  preco,
  imagem_url,
  emoji,
  destaque,
  tag,
  ordem,
  ativo
)
select
  c.id,
  d.slug,
  d.nome,
  d.descricao,
  d.preco,
  d.imagem_url,
  d.emoji,
  d.destaque,
  d.tag,
  d.ordem,
  true
from product_data d
join public.categories c on c.slug = d.categoria
on conflict (slug) do update set
  category_id = excluded.category_id,
  nome = excluded.nome,
  descricao = excluded.descricao,
  preco = excluded.preco,
  imagem_url = excluded.imagem_url,
  emoji = excluded.emoji,
  destaque = excluded.destaque,
  tag = excluded.tag,
  ordem = excluded.ordem,
  ativo = true,
  updated_at = now();

-- ============================================================================
-- 3. ADICIONAIS
-- ============================================================================
insert into public.addons (slug, nome, descricao, preco, max_por_item, ordem, ativo)
values
  ('farofa-extra', 'Farofa extra', 'Porção extra da farofa crocante da casa.', 3.90, 3, 1, true),
  ('vinagrete-extra', 'Vinagrete extra', 'Porção extra de vinagrete fresco.', 2.50, 3, 2, true),
  ('pao-alho-extra', 'Pão de alho extra', 'Unidade extra de pão de alho gratinado.', 4.90, 2, 3, true),
  ('queijo-extra', 'Queijo coalho extra', 'Espetinho extra de queijo coalho.', 5.90, 2, 4, true),
  ('molho-brasa', 'Molho da brasa', 'Molho especial defumado da casa.', 2.00, 2, 5, true)
on conflict (slug) do update set
  nome = excluded.nome,
  descricao = excluded.descricao,
  preco = excluded.preco,
  max_por_item = excluded.max_por_item,
  ordem = excluded.ordem,
  ativo = true,
  updated_at = now();

-- ============================================================================
-- 4. VÍNCULOS PRODUTO × ADICIONAL
-- ============================================================================
-- Espetinhos aceitam farofa, vinagrete e molho.
insert into public.product_addons (product_id, addon_id, ativo)
select p.id, a.id, true
from public.products p
join public.categories c on c.id = p.category_id
join public.addons a on a.slug in ('farofa-extra', 'vinagrete-extra', 'molho-brasa')
where c.slug = 'espetinhos'
on conflict (product_id, addon_id) do update set ativo = true;

-- Combos aceitam pão de alho, queijo e molho.
insert into public.product_addons (product_id, addon_id, ativo)
select p.id, a.id, true
from public.products p
join public.categories c on c.id = p.category_id
join public.addons a on a.slug in ('pao-alho-extra', 'queijo-extra', 'molho-brasa')
where c.slug = 'combos'
on conflict (product_id, addon_id) do update set ativo = true;

-- Acompanhamentos aceitam molho extra.
insert into public.product_addons (product_id, addon_id, ativo)
select p.id, a.id, true
from public.products p
join public.categories c on c.id = p.category_id
join public.addons a on a.slug = 'molho-brasa'
where c.slug = 'acompanhamentos'
on conflict (product_id, addon_id) do update set ativo = true;

-- ============================================================================
-- 5. CONFIGURAÇÕES DE DELIVERY (linha única, id = 1)
-- ============================================================================
insert into public.delivery_settings (
  id,
  nome_restaurante,
  whatsapp,
  telefone,
  endereco,
  aceitar_pedidos,
  pedido_minimo,
  taxa_entrega_padrao,
  tempo_entrega_min,
  tempo_entrega_max,
  formas_pagamento,
  horarios,
  zonas_entrega,
  pix_chave,
  observacoes
)
values (
  1,
  'Brasa & Corte',
  '5511999990000',
  '5511999990000',
  'Av. Paulista, 1000 — Bela Vista, São Paulo/SP',
  true,
  30.00,
  7.90,
  40,
  55,
  '["pix", "cartao", "dinheiro"]'::jsonb,
  '{
    "seg": null,
    "ter": {"abre": "18:00", "fecha": "23:00"},
    "qua": {"abre": "18:00", "fecha": "23:00"},
    "qui": {"abre": "18:00", "fecha": "23:00"},
    "sex": {"abre": "18:00", "fecha": "23:30"},
    "sab": {"abre": "18:00", "fecha": "23:30"},
    "dom": {"abre": "18:00", "fecha": "22:30"}
  }'::jsonb,
  '[
    {"bairro": "Vila Andrade", "taxa": 7.90, "tempo_min": 40, "tempo_max": 55},
    {"bairro": "Bela Vista", "taxa": 5.90, "tempo_min": 30, "tempo_max": 45},
    {"bairro": "Jardins", "taxa": 6.90, "tempo_min": 35, "tempo_max": 50},
    {"bairro": "Moema", "taxa": 8.90, "tempo_min": 40, "tempo_max": 60},
    {"bairro": "Pinheiros", "taxa": 7.90, "tempo_min": 35, "tempo_max": 50}
  ]'::jsonb,
  'pix@brasaecorte.com.br',
  'Pedidos confirmados pelo WhatsApp. Taxa e prazo podem variar conforme a região.'
)
on conflict (id) do update set
  nome_restaurante = excluded.nome_restaurante,
  whatsapp = excluded.whatsapp,
  telefone = excluded.telefone,
  endereco = excluded.endereco,
  aceitar_pedidos = excluded.aceitar_pedidos,
  pedido_minimo = excluded.pedido_minimo,
  taxa_entrega_padrao = excluded.taxa_entrega_padrao,
  tempo_entrega_min = excluded.tempo_entrega_min,
  tempo_entrega_max = excluded.tempo_entrega_max,
  formas_pagamento = excluded.formas_pagamento,
  horarios = excluded.horarios,
  zonas_entrega = excluded.zonas_entrega,
  pix_chave = excluded.pix_chave,
  observacoes = excluded.observacoes,
  updated_at = now();

-- ============================================================================
-- 6. CONFERÊNCIA RÁPIDA
-- Esperado: 4 categorias, 20 produtos, 5 adicionais, 1 configuração.
-- ============================================================================
-- select
--   (select count(*) from public.categories) as categorias,
--   (select count(*) from public.products) as produtos,
--   (select count(*) from public.addons) as adicionais,
--   (select count(*) from public.product_addons) as vinculos,
--   (select count(*) from public.delivery_settings) as configuracoes;
