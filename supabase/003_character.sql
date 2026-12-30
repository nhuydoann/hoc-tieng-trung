-- 003: Nhân vật của học viên (đã chạy trên Supabase ngày 31/12/2026)
create table public.characters (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  skin text not null default '#FFD9C2' check (skin in ('#FFD9C2','#F1C7A5','#D9A47C','#A8714F')),
  hair text not null default '#5B3A33' check (hair in ('#5B3A33','#2B2B2B','#B5713F','#E2B45A','#7D5BA6')),
  shirt text not null default '#F6ADC6' check (shirt in ('#F6ADC6','#9CCBF2','#A8DCAA','#FFD66B','#C7B3F0')),
  xp int not null default 0 check (xp >= 0),
  coins int not null default 0 check (coins >= 0),
  updated_at timestamptz not null default now()
);

alter table public.characters enable row level security;
revoke all on public.characters from anon, authenticated;
grant select on public.characters to authenticated;

create policy "xem nhan vat" on public.characters for select to authenticated using (
  public.is_teacher() or (user_id = auth.uid() and public.is_approved())
);

create function public.save_character(p_skin text, p_hair text, p_shirt text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.profiles where id = auth.uid() and role = 'student' and status = 'approved') then
    raise exception 'Chi hoc vien da duyet moi co nhan vat';
  end if;
  insert into public.characters (user_id, skin, hair, shirt) values (auth.uid(), p_skin, p_hair, p_shirt)
  on conflict (user_id) do update set skin = excluded.skin, hair = excluded.hair, shirt = excluded.shirt, updated_at = now();
end $$;

revoke execute on function public.save_character(text,text,text) from public, anon;
grant execute on function public.save_character(text,text,text) to authenticated;
