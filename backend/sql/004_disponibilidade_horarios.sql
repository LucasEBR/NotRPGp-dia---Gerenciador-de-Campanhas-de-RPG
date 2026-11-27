-- Disponibilidade: além do dia da semana recorrente, permite marcar uma DATA específica
-- ("não posso no dia 24/12"). Cada linha usa um ou outro, nunca os dois.

alter table disponibilidades add column if not exists data date;
alter table disponibilidades alter column dia_semana drop not null;

-- exatamente um dos dois precisa estar preenchido
do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'disponibilidades_dia_ou_data'
  ) then
    alter table disponibilidades add constraint disponibilidades_dia_ou_data check (
      (dia_semana is not null and data is null)
      or (dia_semana is null and data is not null)
    );
  end if;
end $$;

-- a unique antiga não enxerga a coluna data, e no Postgres NULLs não colidem entre si:
-- trocamos por um índice único que normaliza os dois casos com coalesce.
do $$
declare
  nome text;
begin
  select conname into nome
  from pg_constraint
  where conrelid = 'disponibilidades'::regclass
    and contype = 'u'
    and conname like 'disponibilidades%';
  if nome is not null then
    execute format('alter table disponibilidades drop constraint %I', nome);
  end if;
end $$;

create unique index if not exists idx_disponibilidade_unica
  on disponibilidades (
    usuario_id, campanha_id,
    coalesce(dia_semana, -1),
    coalesce(data, date '1900-01-01'),
    hora_inicio, hora_fim
  );
