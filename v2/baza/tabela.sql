-- „Mój plan”: tabela na wpisy, żeby telefon i laptop pokazywały to samo.
-- Wklej całość w Supabase: SQL Editor, potem Run. Można uruchomić drugi raz, niczego nie kasuje.

create table if not exists public.wpisy (
  uzytkownik uuid not null default auth.uid() references auth.users (id) on delete cascade,
  sciezka text not null,
  wartosc jsonb,
  usuniete boolean not null default false,
  czas bigint not null default 0,
  zapisano timestamptz not null default clock_timestamp(),
  primary key (uzytkownik, sciezka)
);
create index if not exists wpisy_od_kiedy on public.wpisy (uzytkownik, zapisano);

-- Każdy widzi i zmienia wyłącznie swoje wiersze. Bez zalogowania nie widać nic.
alter table public.wpisy enable row level security;
revoke all on table public.wpisy from anon, authenticated;
grant select, insert, update on table public.wpisy to authenticated;

do $$ begin
  create policy "czyta swoje" on public.wpisy for select to authenticated
    using ((select auth.uid()) = uzytkownik);
exception when duplicate_object then null; end $$;
do $$ begin
  create policy "dodaje swoje" on public.wpisy for insert to authenticated
    with check ((select auth.uid()) = uzytkownik);
exception when duplicate_object then null; end $$;
do $$ begin
  create policy "zmienia swoje" on public.wpisy for update to authenticated
    using ((select auth.uid()) = uzytkownik) with check ((select auth.uid()) = uzytkownik);
exception when duplicate_object then null; end $$;

-- Starsza zmiana nie nadpisuje nowszej, a czas zapisu ustala baza, nie urządzenie.
create or replace function public.wpisy_nowszy_wygrywa() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'UPDATE' and new.czas <= old.czas then
    return null;
  end if;
  new.zapisano := clock_timestamp();
  return new;
end $$;
revoke all on function public.wpisy_nowszy_wygrywa() from public, anon, authenticated;
create or replace trigger wpisy_nowszy_wygrywa before insert or update on public.wpisy
  for each row execute function public.wpisy_nowszy_wygrywa();
