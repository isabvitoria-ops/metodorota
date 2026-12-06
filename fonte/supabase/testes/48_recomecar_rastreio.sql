-- =============================================================================
-- Bateria do "Começar um novo rastreio" (0113):
--   * guarda o rastreio de agora inteiro antes de zerar;
--   * zera o diário sempre; o resto só o que ela escolheu;
--   * as restrições não mudam;
--   * a paciente não vê o histórico nem recomeça; visitante não chega.
-- =============================================================================

truncate resultados_teste;

insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000fb101', 'recomeca@paciente.test');
insert into pacientes (email, nome, plano_id, data_inicio, data_fim) values
  ('recomeca@paciente.test', 'Rita Recomeça', 'mensal', hoje_sp() - 60, hoje_sp() + 30);
select set_config('teste.rita', (select id::text from pacientes where email = 'recomeca@paciente.test'), false);

-- O rastreio de agora: três alimentos, dois classificados, três registros e um recado.
insert into reintroducao_acompanhamento (paciente_id, inicio, orientacao)
  values (current_setting('teste.rita')::uuid, hoje_sp() - 40, 'Teste um alimento por vez.');
insert into reintroducao_itens (paciente_id, alimento_id, status) values
  (current_setting('teste.rita')::uuid, 'abacate', 'bem_tolerado'),
  (current_setting('teste.rita')::uuid, 'pera', 'sintomas_observados');
insert into reintroducao_itens (paciente_id, nome_livre, status) values
  (current_setting('teste.rita')::uuid, 'Pão da padaria', 'em_teste');
insert into reintroducao_registros (item_id, paciente_id, data, sintomas, intensidade)
  select id, paciente_id, hoje_sp() - 10, '{}', 0 from reintroducao_itens where paciente_id = current_setting('teste.rita')::uuid;
create or replace function rita_conta(p text) returns integer language plpgsql stable security definer as $$
begin
  if p = 'registros' then return (select count(*) from reintroducao_registros where paciente_id = current_setting('teste.rita')::uuid); end if;
  if p = 'itens' then return (select count(*) from reintroducao_itens where paciente_id = current_setting('teste.rita')::uuid); end if;
  if p = 'rodadas' then return (select count(*) from reintroducao_rodadas where paciente_id = current_setting('teste.rita')::uuid); end if;
  return null;
end $$;
grant execute on function rita_conta(text) to anon, authenticated;

-- A paciente não recomeça e não vê o histórico.
begin;
set local role authenticated;
set local search_path = public;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000fb101', true);
select teste('a paciente nao recomeca o proprio rastreio',
  estado_de($q$select recomecar_rastreio(current_setting('teste.rita')::uuid, hoje_sp())$q$) = '42501');
commit;
select teste('e nada mudou', rita_conta('registros') = 3 and rita_conta('rodadas') = 0);

-- A nutricionista recomeça: padrão (zera status, mantém lista e recado).
begin;
set local role authenticated;
set local search_path = public;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000a1', true);
select teste('sem data de inicio nao recomeca',
  estado_de($q$select recomecar_rastreio(current_setting('teste.rita')::uuid, null)$q$) = '22023');
select teste('recomeca e devolve o numero 1',
  (recomecar_rastreio(current_setting('teste.rita')::uuid, hoje_sp()) ->> 'numero')::int = 1);
select teste('o rastreio antigo ficou guardado com 3 registros e 2 classificados',
  (select registros = 3 and classificados = 2 and inicio = hoje_sp() - 40 and fim = hoje_sp()
     from reintroducao_rodadas where paciente_id = current_setting('teste.rita')::uuid and numero = 1));
select teste('o guardado traz os registros, os itens e o recado',
  (select jsonb_array_length(dados -> 'registros') = 3 and jsonb_array_length(dados -> 'itens') = 3
          and dados ->> 'orientacao' = 'Teste um alimento por vez.'
     from reintroducao_rodadas where paciente_id = current_setting('teste.rita')::uuid and numero = 1));
commit;
select teste('o diario dela zerou', rita_conta('registros') = 0);
select teste('a lista continua', rita_conta('itens') = 3);
select teste('todos os alimentos voltaram para nao iniciado',
  not exists (select 1 from reintroducao_itens where paciente_id = current_setting('teste.rita')::uuid and status <> 'nao_iniciado'));
select teste('o recado continua e a data de inicio e a nova',
  (select orientacao = 'Teste um alimento por vez.' and inicio = hoje_sp()
     from reintroducao_acompanhamento where paciente_id = current_setting('teste.rita')::uuid));

-- Segunda vez, apagando lista e recado.
update reintroducao_itens set status = 'bem_tolerado' where paciente_id = current_setting('teste.rita')::uuid and alimento_id = 'abacate';
begin;
set local role authenticated;
set local search_path = public;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000a1', true);
select teste('a segunda vez vira o numero 2',
  (recomecar_rastreio(current_setting('teste.rita')::uuid, hoje_sp(), true, true, true) ->> 'numero')::int = 2);
select teste('a nutricionista ve os dois rastreios anteriores',
  (select count(*) from reintroducao_rodadas where paciente_id = current_setting('teste.rita')::uuid) = 2);
commit;
select teste('apagar a lista apagou os alimentos', rita_conta('itens') = 0);
select teste('apagar o recado apagou so o recado',
  (select orientacao is null and inicio = hoje_sp()
     from reintroducao_acompanhamento where paciente_id = current_setting('teste.rita')::uuid));
select teste('o primeiro rastreio continua guardado intacto',
  (select registros = 3 from reintroducao_rodadas where paciente_id = current_setting('teste.rita')::uuid and numero = 1));

-- A paciente não lê o histórico.
begin;
set local role authenticated;
set local search_path = public;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000fb101', true);
select teste('a paciente nao ve os rastreios anteriores', (select count(*) from reintroducao_rodadas) = 0);
select teste('a paciente nao grava no historico',
  estado_de($q$insert into reintroducao_rodadas (paciente_id, numero, fim, dados) values (current_setting('teste.rita')::uuid, 9, hoje_sp(), '{}')$q$) = '42501');
commit;

-- Visitante não chega.
begin;
set local role anon;
set local search_path = public;
do $$
declare v_erro boolean := false; v_erro2 boolean := false;
begin
  begin perform count(*) from reintroducao_rodadas; exception when others then v_erro := true; end;
  begin perform recomecar_rastreio(current_setting('teste.rita')::uuid, hoje_sp()); exception when others then v_erro2 := true; end;
  perform teste('visitante nao le o historico', v_erro);
  perform teste('visitante nao recomeca', v_erro2);
end;
$$;
commit;
select teste('e o historico continua com 2', rita_conta('rodadas') = 2);

select case when bool_and(passou) then count(*) || '/' || count(*) || ' verificacoes do recomecar rastreio passaram'
            else (count(*) filter (where not passou)) || ' verificacoes do recomecar rastreio falharam' end
    as resultado
from resultados_teste;

do $$
declare v_falhas integer;
begin
  select count(*) into v_falhas from resultados_teste where not passou;
  if v_falhas > 0 then
    raise exception '% verificacao(oes) do recomecar rastreio falharam', v_falhas;
  end if;
end;
$$;
