-- 0113 — Começar um novo rastreio sem perder o antigo (aprovado por ela em
-- 06/12/2026, pelas imagens: "aprovo, sim, sim").
--
-- Algumas pacientes passam pelo rastreio mais de uma vez. "Começar de novo"
-- guarda o rastreio de agora INTEIRO numa linha desta tabela (o mesmo JSON
-- que a tela da nutricionista já lê, `reintroducao_do_paciente`) e só depois
-- limpa o que ela pediu. Nada se perde: o rastreio anterior abre com as
-- mesmas telas, e ela compara o 1º com o 2º.
--
-- O que sempre zera: o diário (registros). Opcional, escolhido na janela:
-- status dos alimentos de volta a "não iniciado" (vem marcado), apagar a lista
-- de alimentos e apagar o recado (vêm desmarcados). As restrições marcadas por
-- causa do rastreio NÃO mudam (decisão dela). Nenhuma tabela existente muda.
--
-- Só a nutricionista lê e escreve. A paciente nunca vê esta tabela.

create table if not exists public.reintroducao_rodadas (
  id uuid primary key default gen_random_uuid(),
  paciente_id uuid not null references pacientes (id) on delete cascade,
  numero integer not null check (numero >= 1),
  inicio date,
  fim date not null,
  registros integer not null default 0,
  classificados integer not null default 0,
  -- Exatamente o que `reintroducao_do_paciente` devolvia no momento.
  dados jsonb not null check (jsonb_typeof(dados) = 'object'),
  criado_em timestamptz not null default now(),
  unique (paciente_id, numero)
);

create index if not exists reintroducao_rodadas_paciente_idx
  on public.reintroducao_rodadas (paciente_id, numero desc);

alter table public.reintroducao_rodadas enable row level security;
revoke all on public.reintroducao_rodadas from anon, authenticated;
grant select on public.reintroducao_rodadas to authenticated;
drop policy if exists reintroducao_rodadas_admin on public.reintroducao_rodadas;
create policy reintroducao_rodadas_admin on public.reintroducao_rodadas
  for select to authenticated using (e_admin());

-- Tudo numa transação só: ou guarda e zera, ou não faz nada.
create or replace function public.recomecar_rastreio(
  p_paciente uuid,
  p_inicio date,
  p_zerar_status boolean default true,
  p_apagar_lista boolean default false,
  p_apagar_recado boolean default false
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_dados jsonb;
  v_numero integer;
  v_inicio date;
  v_registros integer;
  v_classificados integer;
  v_id uuid;
begin
  if not e_admin() then
    raise exception 'Só a nutricionista começa um novo rastreio.' using errcode = '42501';
  end if;
  if p_inicio is null then
    raise exception 'Escolha a data de início do novo rastreio.' using errcode = '22023';
  end if;
  if not exists (select 1 from pacientes where id = p_paciente) then
    raise exception 'Paciente não encontrada.' using errcode = 'P0002';
  end if;

  -- Uma de cada vez para a mesma paciente (dois cliques não viram duas rodadas).
  perform pg_advisory_xact_lock(hashtext('recomecar_rastreio:' || p_paciente::text));

  v_dados := jsonb_build_object(
    'orientacao', (select orientacao from reintroducao_acompanhamento where paciente_id = p_paciente)
  ) || reintroducao_json(p_paciente, false);

  select count(*) into v_registros from reintroducao_registros where paciente_id = p_paciente;
  select count(*) into v_classificados from reintroducao_itens
   where paciente_id = p_paciente and status not in ('nao_iniciado', 'em_teste');
  select coalesce(
           (select inicio from reintroducao_acompanhamento where paciente_id = p_paciente),
           (select min(data) from reintroducao_registros where paciente_id = p_paciente))
    into v_inicio;
  select coalesce(max(numero), 0) + 1 into v_numero
    from reintroducao_rodadas where paciente_id = p_paciente;

  insert into reintroducao_rodadas (paciente_id, numero, inicio, fim, registros, classificados, dados)
  values (p_paciente, v_numero, v_inicio, hoje_sp(), v_registros, v_classificados, v_dados)
  returning id into v_id;

  delete from reintroducao_registros where paciente_id = p_paciente;

  if p_apagar_lista then
    delete from reintroducao_itens where paciente_id = p_paciente;
  elsif p_zerar_status then
    update reintroducao_itens set status = 'nao_iniciado'
     where paciente_id = p_paciente and status <> 'nao_iniciado';
  end if;

  insert into reintroducao_acompanhamento (paciente_id, inicio, orientacao)
  values (p_paciente, p_inicio, null)
  on conflict (paciente_id) do update
    set inicio = excluded.inicio,
        orientacao = case when p_apagar_recado then null else reintroducao_acompanhamento.orientacao end;

  return jsonb_build_object('id', v_id, 'numero', v_numero, 'registros', v_registros);
end;
$$;

revoke all on function public.recomecar_rastreio(uuid, date, boolean, boolean, boolean) from anon, public;
grant execute on function public.recomecar_rastreio(uuid, date, boolean, boolean, boolean) to authenticated;
