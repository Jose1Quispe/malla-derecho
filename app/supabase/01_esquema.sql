-- Pegar en Supabase > SQL Editor > New query > Run
create table if not exists materias (
  sigla     text primary key,
  nombre    text not null,
  anio      int  not null,
  periodo   text not null,
  creditos  int  not null,
  horas     int  not null,
  area      text check (area in ('P','C','E','I'))   -- null = licenciatura
);

create table if not exists prerequisitos (
  materia  text references materias(sigla) on delete cascade,
  requiere text references materias(sigla) on delete cascade,
  primary key (materia, requiere)
);

create table if not exists perfiles (
  id                uuid primary key references auth.users(id) on delete cascade,
  nombres           text,
  apellidos         text,
  ci                text,
  reg_univ          text,
  anio_ingreso      int,
  area_especialidad text check (area_especialidad in ('P','C','E','I'))
);

create table if not exists aprobadas (
  user_id uuid references auth.users(id) on delete cascade,
  materia text references materias(sigla) on delete cascade,
  fecha   timestamptz default now(),
  primary key (user_id, materia)
);

-- Seguridad: cada estudiante solo ve y cambia lo suyo
alter table materias      enable row level security;
alter table prerequisitos enable row level security;
alter table perfiles      enable row level security;
alter table aprobadas     enable row level security;

create policy "lectura publica materias"      on materias      for select using (true);
create policy "lectura publica prerequisitos" on prerequisitos for select using (true);
create policy "perfil propio"    on perfiles  for all using (auth.uid() = id)      with check (auth.uid() = id);
create policy "aprobadas propias" on aprobadas for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
