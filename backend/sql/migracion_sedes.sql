-- UniAvisos UDABOL · migración: sedes y oferta académica
-- Para una base de datos que YA tiene las tablas anteriores. Pégalo en Supabase > SQL Editor > Run.
-- Ejecútalo ANTES de iniciar el backend nuevo. Es seguro correrlo más de una vez.
begin;

create table if not exists sedes (
  id uuid primary key default gen_random_uuid(),
  nombre varchar(100) not null unique,
  creado_en timestamptz default now()
);

create table if not exists oferta_academica (
  id uuid primary key default gen_random_uuid(),
  sede_id uuid not null references sedes(id) on delete cascade,
  carrera_id uuid not null references carreras(id) on delete cascade,
  creado_en timestamptz default now(),
  constraint uq_oferta_sede_carrera unique (sede_id, carrera_id)
);
create index if not exists ix_oferta_carrera on oferta_academica(carrera_id);

alter table usuarios add column if not exists sede_id uuid references sedes(id) on delete set null;
alter table anuncios add column if not exists sede_id uuid references sedes(id) on delete set null;
create index if not exists ix_anuncios_sede on anuncios(sede_id);

alter table sedes enable row level security;
alter table oferta_academica enable row level security;

commit;
