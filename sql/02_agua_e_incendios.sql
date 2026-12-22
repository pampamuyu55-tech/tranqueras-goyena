-- Fuentes de agua (las cargan productores sin cuenta, o bomberos) e incendios compartidos entre bomberos.

create table public.aguas (
  id uuid primary key default gen_random_uuid(),
  tipo text not null check (tipo in ('molino','tanque','represa','otro')),
  notas text not null default '' check (char_length(notas) <= 600),
  lat double precision not null check (lat between -90 and 90),
  lng double precision not null check (lng between -180 and 180),
  origen text not null default 'bombero' check (origen in ('bombero','productor')),
  verificada boolean not null default false,
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.incendios (
  id uuid primary key default gen_random_uuid(),
  lat double precision not null check (lat between -90 and 90),
  lng double precision not null check (lng between -180 and 180),
  activo boolean not null default true,
  creado_por text not null default '' check (char_length(creado_por) <= 80),
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  cerrado_at timestamptz
);

alter table public.aguas enable row level security;
alter table public.incendios enable row level security;

-- Bomberos aprobados: todo
create policy "miembros ven agua" on public.aguas for select to authenticated using ((select private.es_miembro()));
create policy "miembros cargan agua" on public.aguas for insert to authenticated with check ((select private.es_miembro()));
create policy "miembros editan agua" on public.aguas for update to authenticated using ((select private.es_miembro())) with check ((select private.es_miembro()));
create policy "miembros borran agua" on public.aguas for delete to authenticated using ((select private.es_miembro()));

create policy "miembros ven incendios" on public.incendios for select to authenticated using ((select private.es_miembro()));
create policy "miembros marcan incendios" on public.incendios for insert to authenticated with check ((select private.es_miembro()));
create policy "miembros cierran incendios" on public.incendios for update to authenticated using ((select private.es_miembro())) with check ((select private.es_miembro()));

-- Productores sin cuenta: solo pueden ENVIAR una fuente de agua dentro de la zona, sin ver nada
create policy "productores envian agua" on public.aguas for insert to anon
  with check (origen = 'productor' and verificada = false
    and lat between -38.30 and -37.10 and lng between -63.30 and -61.90);

revoke all on public.aguas, public.incendios from anon;
grant insert (tipo, notas, lat, lng, origen) on public.aguas to anon;
grant select, insert, update, delete on public.aguas to authenticated;
grant select, insert, update on public.incendios to authenticated;
