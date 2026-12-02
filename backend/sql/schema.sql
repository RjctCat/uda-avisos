-- UniAvisos UDABOL · esquema completo (opcional)
-- El backend ya crea estas tablas solo al iniciar (create_all). Usa este script únicamente
-- si prefieres crearlas a mano en Supabase > SQL Editor. Es seguro ejecutarlo varias veces.

create table if not exists sedes (
  id uuid primary key default gen_random_uuid(),
  nombre varchar(100) not null unique,
  creado_en timestamptz default now()
);

create table if not exists facultades (
  id uuid primary key default gen_random_uuid(),
  nombre varchar(150) not null unique,
  creado_en timestamptz default now()
);

create table if not exists carreras (
  id uuid primary key default gen_random_uuid(),
  facultad_id uuid not null references facultades(id) on delete restrict,
  nombre varchar(150) not null,
  creado_en timestamptz default now(),
  constraint uq_carrera_facultad_nombre unique (facultad_id, nombre)
);

-- Qué carreras se dictan en cada sede (una carrera puede estar en varias)
create table if not exists oferta_academica (
  id uuid primary key default gen_random_uuid(),
  sede_id uuid not null references sedes(id) on delete cascade,
  carrera_id uuid not null references carreras(id) on delete cascade,
  creado_en timestamptz default now(),
  constraint uq_oferta_sede_carrera unique (sede_id, carrera_id)
);
create index if not exists ix_oferta_carrera on oferta_academica(carrera_id);

create table if not exists usuarios (
  id uuid primary key default gen_random_uuid(),
  nombre varchar(150) not null,
  correo varchar(150) not null unique,
  password_hash varchar(255) not null,
  rol varchar(30) not null default 'estudiante',
  sede_id uuid references sedes(id) on delete set null,
  facultad_id uuid references facultades(id) on delete set null,
  carrera_id uuid references carreras(id) on delete set null,
  preferencias jsonb not null default '{}'::jsonb,
  creado_en timestamptz default now()
);

create table if not exists categorias (
  id uuid primary key default gen_random_uuid(),
  nombre varchar(100) not null unique,
  descripcion text,
  creado_en timestamptz default now()
);

create table if not exists anuncios (
  id uuid primary key default gen_random_uuid(),
  titulo varchar(200) not null,
  resumen text,
  contenido text not null,
  categoria_id uuid not null references categorias(id),
  usuario_id uuid not null references usuarios(id),
  sede_id uuid references sedes(id) on delete set null,
  facultad_id uuid references facultades(id) on delete set null,
  carrera_id uuid references carreras(id) on delete set null,
  importancia varchar(20) default 'normal',
  imagen_url text,
  archivo_url text,
  fecha_publicacion timestamptz default now(),
  fecha_vencimiento timestamptz,
  creado_en timestamptz default now(),
  tipo varchar(20) not null default 'note',
  pin varchar(20) not null default 'pin-red',
  pos_x integer,
  pos_y integer,
  rotacion integer not null default 0,
  z_index integer not null default 1,
  destacado boolean not null default false,
  extra jsonb not null default '{}'::jsonb
);
create index if not exists ix_anuncios_sede on anuncios(sede_id);
create index if not exists ix_anuncios_facultad on anuncios(facultad_id);
create index if not exists ix_anuncios_carrera on anuncios(carrera_id);
create index if not exists ix_anuncios_fecha on anuncios(fecha_publicacion desc);

create table if not exists favoritos (
  usuario_id uuid not null references usuarios(id) on delete cascade,
  anuncio_id uuid not null references anuncios(id) on delete cascade,
  creado_en timestamptz not null default now(),
  primary key (usuario_id, anuncio_id)
);
create index if not exists ix_favoritos_anuncio on favoritos(anuncio_id);

-- La API pública de Supabase (anon key) no debe leer estas tablas; tu backend entra como dueño.
alter table sedes enable row level security;
alter table oferta_academica enable row level security;
alter table facultades enable row level security;
alter table carreras   enable row level security;
alter table usuarios   enable row level security;
alter table categorias enable row level security;
alter table anuncios   enable row level security;
alter table favoritos  enable row level security;
