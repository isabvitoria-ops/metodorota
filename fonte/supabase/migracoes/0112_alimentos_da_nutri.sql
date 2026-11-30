-- 0112 — Os alimentos que ela cadastra no Cálculos passam a morar na conta
-- (juntar Cálculos e Protocolo, etapa 3; tabela nova aprovada por ela em
-- 30/11/2026, pelas imagens da etapa 3).
--
-- Até aqui eles ficavam só no navegador (localStorage): outro aparelho não
-- via, e limpar o navegador apagava. Agora cada alimento é uma linha, com o
-- MESMO id que já tinha no navegador ("meu-…"), para fichas e protocolos que
-- já usam esse código continuarem achando o alimento. O conteúdo (nome,
-- valores por 100 g, medidas) vai inteiro em `dados`, do jeito que o
-- Cálculos já grava: nada é convertido nem recalculado.
--
-- Só a nutricionista lê e escreve. A paciente nunca vê esta tabela (o
-- protocolo dela leva só nome e quantidade, como sempre). Nenhuma tabela
-- existente muda.

create table if not exists public.alimentos_da_nutri (
  id text primary key check (length(id) between 1 and 120),
  dados jsonb not null check (jsonb_typeof(dados) = 'object' and length(dados::text) <= 20000),
  atualizado_em timestamptz not null default now()
);

alter table public.alimentos_da_nutri enable row level security;
revoke all on public.alimentos_da_nutri from anon, authenticated;
grant select, insert, update, delete on public.alimentos_da_nutri to authenticated;
drop policy if exists alimentos_da_nutri_admin on public.alimentos_da_nutri;
create policy alimentos_da_nutri_admin on public.alimentos_da_nutri
  for all to authenticated using (e_admin()) with check (e_admin());
