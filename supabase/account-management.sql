-- Migração para edição e exclusão da conta do cliente.
-- Execute no SQL Editor do Supabase em projetos já configurados.
-- A remoção da conta também remove pedidos, itens e histórico associados.

alter table public.orders
  drop constraint if exists orders_cliente_id_fkey;
alter table public.orders
  add constraint orders_cliente_id_fkey
  foreign key (cliente_id) references public.profiles (id) on delete cascade;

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
