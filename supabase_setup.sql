-- =========================================================================
-- REPORTES DENTALES ONLINE — CONFIGURACIÓN DE BASE DE DATOS (SUPABASE)
-- Copia y pega todo este script en: Supabase -> SQL Editor -> New Query -> Run
-- =========================================================================

-- 1. Tabla de Perfiles y Roles (Admin / Doctor)
create table if not exists public.profiles (
    id uuid primary key references auth.users(id) on delete cascade,
    email text not null,
    full_name text default '',
    role text not null default 'doctor' check (role in ('admin', 'doctor')),
    title_prefix text not null default 'Doctor',
    clinic_name text default '',
    office_number text default '',
    accent_color text default '#4F46E5',
    is_active boolean not null default true,
    created_at timestamptz not null default now()
);

-- 2. Tabla de Datos Privados de cada Profesional (pacientes, turnos, config)
create table if not exists public.user_app_data (
    user_id uuid primary key references auth.users(id) on delete cascade,
    state jsonb not null default '{}'::jsonb,
    updated_at timestamptz not null default now()
);

-- 3. Funciones auxiliares seguras (evitan recursión en RLS)
create or replace function public.is_admin()
returns boolean
language sql
security definer
set search_path = public
as $$
    select exists (
        select 1 from public.profiles
        where id = auth.uid()
          and role = 'admin'
          and is_active = true
    );
$$;

create or replace function public.is_active_user()
returns boolean
language sql
security definer
set search_path = public
as $$
    select exists (
        select 1 from public.profiles
        where id = auth.uid()
          and is_active = true
    );
$$;

-- 4. Protección contra auto-elevación de rol (un usuario normal no puede hacerse admin)
create or replace function public.prevent_self_privilege_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
    if not public.is_admin() then
        new.role := old.role;
        new.is_active := old.is_active;
    end if;
    return new;
end;
$$;

drop trigger if exists trg_prevent_self_privilege_change on public.profiles;
create trigger trg_prevent_self_privilege_change
    before update on public.profiles
    for each row
    execute function public.prevent_self_privilege_change();

-- 5. Trigger automático al crear un usuario en Supabase Auth
--    El PRIMER usuario del proyecto se convierte automáticamente en ADMIN.
--    Los siguientes entran como 'doctor' (y el Admin puede cambiar su rol si desea).
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
    existing_count integer;
    assigned_role text;
    v_name text;
    v_title text;
    v_clinic text;
    v_office text;
    v_color text;
begin
    select count(*) into existing_count from public.profiles;
    if existing_count = 0 then
        assigned_role := 'admin';
    else
        assigned_role := 'doctor';
    end if;

    v_name   := coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1));
    v_title  := coalesce(new.raw_user_meta_data->>'title_prefix', 'Doctor');
    v_clinic := coalesce(new.raw_user_meta_data->>'clinic_name', '');
    v_office := coalesce(new.raw_user_meta_data->>'office_number', '');
    v_color  := coalesce(new.raw_user_meta_data->>'accent_color', '#4F46E5');

    insert into public.profiles (id, email, full_name, role, title_prefix, clinic_name, office_number, accent_color, is_active)
    values (new.id, new.email, v_name, assigned_role, v_title, v_clinic, v_office, v_color, true)
    on conflict (id) do nothing;

    insert into public.user_app_data (user_id, state)
    values (
        new.id,
        jsonb_build_object(
            'config', jsonb_build_object(
                'doctorTitle', v_title,
                'doctorName', v_name,
                'clinicName', v_clinic,
                'officeNumber', v_office,
                'accentColor', v_color
            ),
            'records', '[]'::jsonb,
            'shifts', '[]'::jsonb,
            'completedCycles', '[]'::jsonb
        )
    )
    on conflict (user_id) do nothing;

    return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
    after insert on auth.users
    for each row
    execute function public.handle_new_user();

-- 6. Activar Row Level Security (Seguridad estricta por usuario)
alter table public.profiles enable row level security;
alter table public.user_app_data enable row level security;

-- Políticas de profiles
drop policy if exists "Ver propio perfil o todos si es admin" on public.profiles;
create policy "Ver propio perfil o todos si es admin"
    on public.profiles for select
    using (auth.uid() = id or public.is_admin());

drop policy if exists "Admin inserta perfiles" on public.profiles;
create policy "Admin inserta perfiles"
    on public.profiles for insert
    with check (public.is_admin());

drop policy if exists "Actualizar propio perfil o cualquiera si es admin" on public.profiles;
create policy "Actualizar propio perfil o cualquiera si es admin"
    on public.profiles for update
    using (auth.uid() = id or public.is_admin())
    with check (auth.uid() = id or public.is_admin());

-- Políticas de user_app_data (100% PRIVADO por profesional)
drop policy if exists "Leer propios datos" on public.user_app_data;
create policy "Leer propios datos"
    on public.user_app_data for select
    using (auth.uid() = user_id and public.is_active_user());

drop policy if exists "Insertar propios datos" on public.user_app_data;
create policy "Insertar propios datos"
    on public.user_app_data for insert
    with check (auth.uid() = user_id and public.is_active_user());

drop policy if exists "Actualizar propios datos" on public.user_app_data;
create policy "Actualizar propios datos"
    on public.user_app_data for update
    using (auth.uid() = user_id and public.is_active_user())
    with check (auth.uid() = user_id and public.is_active_user());

drop policy if exists "Eliminar propios datos" on public.user_app_data;
create policy "Eliminar propios datos"
    on public.user_app_data for delete
    using (auth.uid() = user_id and public.is_active_user());
