-- =============================================================================
-- Bateria dos alimentos da nutricionista (0112):
--   * a nutricionista grava, atualiza (mesmo id) e apaga;
--   * a paciente não lê nem escreve;
--   * visitante não chega na tabela;
--   * dados precisa ser um objeto.
-- =============================================================================

truncate resultados_teste;

insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000fa101', 'meus-a@paciente.test');
insert into pacientes (email, nome, plano_id, data_inicio, data_fim) values
  ('meus-a@paciente.test', 'Mia Alimentos', 'mensal', hoje_sp() - 5, hoje_sp() + 25);
create or replace function meus_total() returns integer language sql stable security definer as $$
  select count(*)::integer from alimentos_da_nutri $$;
grant execute on function meus_total() to anon, authenticated;

-- A nutricionista grava, atualiza e apaga.
begin;
set local role authenticated;
set local search_path = public;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000a1', true);
insert into alimentos_da_nutri (id, dados) values
  ('meu-1', '{"id":"meu-1","nome":"Whey da marca X","energia_kcal":400,"medidas":[{"nome":"scoop","gramas":30}]}'),
  ('meu-2', '{"id":"meu-2","nome":"Pão da padaria","energia_kcal":280}');
select teste('a nutricionista grava', (select count(*) from alimentos_da_nutri) = 2);
insert into alimentos_da_nutri (id, dados) values ('meu-1', '{"id":"meu-1","nome":"Whey da marca X","energia_kcal":390}')
  on conflict (id) do update set dados = excluded.dados, atualizado_em = now();
select teste('e atualiza pelo mesmo id', (select (dados ->> 'energia_kcal')::numeric from alimentos_da_nutri where id = 'meu-1') = 390);
delete from alimentos_da_nutri where id = 'meu-2';
select teste('e apaga', (select count(*) from alimentos_da_nutri) = 1);
select teste('dados precisa ser objeto',
  estado_de($q$insert into alimentos_da_nutri (id, dados) values ('meu-3', '[1,2]')$q$) = '23514');
commit;

-- A paciente não vê nem escreve.
begin;
set local role authenticated;
set local search_path = public;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000fa101', true);
select teste('a paciente nao ve os alimentos da nutricionista', (select count(*) from alimentos_da_nutri) = 0);
select teste('a paciente nao grava',
  estado_de($q$insert into alimentos_da_nutri (id, dados) values ('meu-9', '{"nome":"x"}')$q$) = '42501');
delete from alimentos_da_nutri;
update alimentos_da_nutri set dados = '{"nome":"mexido"}';
commit;
select teste('e o apagar e o mudar da paciente nao fizeram nada',
  meus_total() = 1 and (select dados ->> 'nome' from alimentos_da_nutri where id = 'meu-1') = 'Whey da marca X');

-- Visitante não chega na tabela.
begin;
set local role anon;
set local search_path = public;
do $$
declare v_erro boolean := false;
begin
  begin perform count(*) from alimentos_da_nutri; exception when others then v_erro := true; end;
  perform teste('visitante nao le', v_erro);
end;
$$;
commit;

select case when bool_and(passou) then count(*) || '/' || count(*) || ' verificacoes dos alimentos da nutricionista passaram'
            else (count(*) filter (where not passou)) || ' verificacoes dos alimentos da nutricionista falharam' end
    as resultado
from resultados_teste;

do $$
declare v_falhas integer;
begin
  select count(*) into v_falhas from resultados_teste where not passou;
  if v_falhas > 0 then
    raise exception '% verificacao(oes) dos alimentos da nutricionista falharam', v_falhas;
  end if;
end;
$$;
