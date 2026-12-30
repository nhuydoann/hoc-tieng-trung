-- 002: Bài tập về nhà (chạy 1 lần trong Supabase > SQL Editor)
begin;

create table public.assignments (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(trim(title)) between 1 and 200),
  instructions text not null default '',
  chapter int check (chapter > 0),
  lesson int check (lesson > 0),
  due_at timestamptz,
  created_by uuid not null default auth.uid() references public.profiles(id),
  created_at timestamptz not null default now()
);

create table public.assignment_students (
  assignment_id uuid not null references public.assignments(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'assigned' check (status in ('assigned','submitted','graded')),
  answer text not null default '',
  submitted_at timestamptz,
  score numeric(4,1) check (score between 0 and 10),
  feedback text not null default '',
  primary key (assignment_id, student_id)
);

create function public.is_approved() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = auth.uid() and status = 'approved');
$$;

alter table public.assignments enable row level security;
alter table public.assignment_students enable row level security;
revoke all on public.assignments, public.assignment_students from anon, authenticated;
grant select, delete on public.assignments to authenticated;
grant update (title, instructions, chapter, lesson, due_at) on public.assignments to authenticated;
grant select on public.assignment_students to authenticated;

create policy "xem bai" on public.assignments for select to authenticated using (
  public.is_teacher() or (public.is_approved() and exists (
    select 1 from public.assignment_students s where s.assignment_id = id and s.student_id = auth.uid()))
);
create policy "gv sua bai" on public.assignments for update to authenticated
  using (public.is_teacher()) with check (public.is_teacher());
create policy "gv xoa bai" on public.assignments for delete to authenticated using (public.is_teacher());
create policy "xem bai nop" on public.assignment_students for select to authenticated using (
  public.is_teacher() or (student_id = auth.uid() and public.is_approved())
);

-- Giao bài: chỉ giáo viên, chỉ giao cho học viên đã duyệt
create function public.create_assignment(
  p_title text, p_instructions text, p_chapter int, p_lesson int, p_due timestamptz, p_students uuid[]
) returns uuid language plpgsql security definer set search_path = '' as $$
declare new_id uuid; added int;
begin
  if not public.is_teacher() then raise exception 'Chi giao vien moi duoc giao bai'; end if;
  insert into public.assignments (title, instructions, chapter, lesson, due_at)
  values (trim(p_title), coalesce(p_instructions, ''), p_chapter, p_lesson, p_due)
  returning id into new_id;
  insert into public.assignment_students (assignment_id, student_id)
  select new_id, id from public.profiles
  where id = any(p_students) and role = 'student' and status = 'approved';
  get diagnostics added = row_count;
  if added = 0 then raise exception 'Chua chon hoc vien nao'; end if;
  return new_id;
end $$;

-- Nộp bài: học viên chỉ nộp bài của mình, chưa chấm thì được nộp lại
create function public.submit_assignment(p_assignment uuid, p_answer text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_approved() then raise exception 'Tai khoan chua duoc duyet'; end if;
  if length(trim(coalesce(p_answer, ''))) = 0 then raise exception 'Bai lam dang trong'; end if;
  if length(p_answer) > 10000 then raise exception 'Bai lam qua dai'; end if;
  update public.assignment_students
  set answer = p_answer, status = 'submitted', submitted_at = now()
  where assignment_id = p_assignment and student_id = auth.uid() and status <> 'graded';
  if not found then raise exception 'Khong nop duoc bai nay'; end if;
end $$;

-- Chấm bài: chỉ giáo viên, chỉ bài đã nộp
create function public.grade_assignment(p_assignment uuid, p_student uuid, p_score numeric, p_feedback text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_teacher() then raise exception 'Chi giao vien moi duoc cham'; end if;
  if p_score is null then raise exception 'Chua nhap diem'; end if;
  update public.assignment_students
  set score = p_score, feedback = coalesce(p_feedback, ''), status = 'graded'
  where assignment_id = p_assignment and student_id = p_student and status in ('submitted','graded');
  if not found then raise exception 'Hoc vien chua nop bai'; end if;
end $$;

revoke execute on function public.is_approved(), public.create_assignment(text,text,int,int,timestamptz,uuid[]),
  public.submit_assignment(uuid,text), public.grade_assignment(uuid,uuid,numeric,text) from public, anon;
grant execute on function public.is_approved(), public.create_assignment(text,text,int,int,timestamptz,uuid[]),
  public.submit_assignment(uuid,text), public.grade_assignment(uuid,uuid,numeric,text) to authenticated;

commit;
