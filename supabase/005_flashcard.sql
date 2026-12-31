-- Giai đoạn Flashcard: 2 bảng mới, 5 hàm mới. Chỉ THÊM, không sửa 12 bảng, hàm hay quyền đã có.
-- Đã chạy trên database thử "Tiếng Trung Thử". CHƯA chạy trên database thật.
-- Gỡ bỏ: 005_flashcard_rollback.sql. Kiểm thử: tests/005_flashcard.sql.

-- Lịch ôn: mỗi học viên, mỗi từ một dòng. Từ vựng chỉ được trỏ tới bằng mã, không chép lại.
create table public.vocab_schedule (
  student_id uuid not null references public.profiles(id) on delete restrict,
  vocab_id text not null references public.vocab(id),
  interval_days int not null default 0 check (interval_days between 0 and 60),
  due_at timestamptz not null,
  lapses int not null default 0 check (lapses >= 0),
  seen_approved_at timestamptz,              -- bản duyệt của từ lúc ôn; khác bản hiện tại = từ đã được sửa
  updated_at timestamptz not null default now(),
  primary key (student_id, vocab_id)
);
create index on public.vocab_schedule (vocab_id);

-- Lịch sử bấm nút: chỉ thêm, không sửa, không xóa
create table public.review_log (
  id uuid primary key,                       -- mã do trình duyệt tạo: gửi lại hai lần chỉ ghi một
  student_id uuid not null references public.profiles(id) on delete restrict,
  vocab_id text not null references public.vocab(id),
  button text not null check (button in ('new', 'almost', 'easy')),
  first_time boolean not null,
  interval_after int not null check (interval_after between 0 and 60),
  reviewed_at timestamptz not null default now()
);
create index on public.review_log (student_id, vocab_id, reviewed_at desc);
create index on public.review_log (vocab_id);

-- Quyền: chỉ đọc dòng của mình; giáo viên đọc tất cả; không ai ghi thẳng
alter table public.vocab_schedule enable row level security;
alter table public.review_log enable row level security;
revoke all on public.vocab_schedule, public.review_log from anon, authenticated;
grant select on public.vocab_schedule, public.review_log to authenticated;
create policy "xem lich on" on public.vocab_schedule for select to authenticated
  using ((select public.is_teacher()) or (student_id = (select auth.uid()) and (select public.is_approved())));
create policy "xem lich su on" on public.review_log for select to authenticated
  using ((select public.is_teacher()) or (student_id = (select auth.uid()) and (select public.is_approved())));

-- Ngày tính theo giờ Việt Nam
create function public.vn_day(t timestamptz) returns date
language sql immutable set search_path = '' as $$ select (t at time zone 'Asia/Ho_Chi_Minh')::date $$;
create function public.vn_start(d date) returns timestamptz
language sql immutable set search_path = '' as $$ select d::timestamp at time zone 'Asia/Ho_Chi_Minh' $$;

-- Ghi một lần bấm nút, trả về lúc gặp lại từ.
-- Giáo viên được thử cả từ chưa duyệt, giống set_vocab_state.
create function public.review_word(p_id uuid, p_vocab text, p_button text) returns timestamptz
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  v public.vocab;
  s public.vocab_schedule;
  today date := public.vn_day(now());
  again int;
  iv int;
  due timestamptz;
  is_first boolean;
begin
  if p_id is null or p_button is null or p_button not in ('new', 'almost', 'easy') then raise exception 'Nut khong hop le'; end if;
  select * into v from public.vocab
  where id = p_vocab and kind = 'word' and (approved_at is not null or public.is_teacher());
  if v.id is null or not public.is_approved() or not public.can_read_lesson(v.lesson_id) then
    raise exception 'Khong duoc hoc tu nay';
  end if;

  -- hai máy bấm cùng lúc thì xếp hàng
  perform pg_advisory_xact_lock(hashtextextended(me::text || p_vocab, 0));
  if exists (select 1 from public.review_log where id = p_id and student_id = me and vocab_id = p_vocab) then
    return (select due_at from public.vocab_schedule where student_id = me and vocab_id = p_vocab);
  end if;

  select * into s from public.vocab_schedule where student_id = me and vocab_id = p_vocab for update;
  if s.vocab_id is not null and s.due_at > now() and s.seen_approved_at is not distinct from v.approved_at then
    raise exception 'Chua den han';
  end if;
  select count(*) = 0, count(*) filter (where button = 'new' and public.vn_day(reviewed_at) = today)
    into is_first, again
  from public.review_log where student_id = me and vocab_id = p_vocab;

  iv := coalesce(s.interval_days, 0);
  if p_button = 'new' then
    iv := 0;
    -- lần thứ ba trong ngày thì để hôm sau, tránh lặp mãi một từ
    due := case when again + 1 < 3 then now() + interval '10 minutes' else public.vn_start(today + 1) end;
  else
    if again > 0 then iv := 1;               -- hôm nay đã quên: hôm sau gặp lại
    elsif iv = 0 then iv := case p_button when 'easy' then 3 else 1 end;
    elsif p_button = 'easy' then iv := least(60, greatest(3, round(iv * 2.5)::int));
    else iv := least(60, greatest(iv + 1, round(iv * 1.5)::int));
    end if;
    due := public.vn_start(today + iv);
  end if;

  insert into public.vocab_schedule as x (student_id, vocab_id, interval_days, due_at, lapses, seen_approved_at)
  values (me, p_vocab, iv, due, case when p_button = 'new' and not is_first then 1 else 0 end, v.approved_at)
  on conflict (student_id, vocab_id) do update
    set interval_days = excluded.interval_days, due_at = excluded.due_at,
        lapses = x.lapses + excluded.lapses, seen_approved_at = excluded.seen_approved_at, updated_at = now();
  insert into public.review_log (id, student_id, vocab_id, button, first_time, interval_after)
  values (p_id, me, p_vocab, p_button, is_first, iv);
  -- chỉ thêm khi chưa có dòng nào: không bao giờ ghi đè dấu "đã thuộc" của Notebook
  insert into public.vocab_progress (student_id, vocab_id, state) values (me, p_vocab, 'learning')
  on conflict (student_id, vocab_id) do nothing;
  return due;
end $$;

-- Các từ cần ôn lúc này, cộng tối đa 10 từ mới mỗi ngày
create function public.flashcard_queue() returns table (vocab_id text, reason text, due_at timestamptz)
language sql stable security definer set search_path = '' as $$
  with w as (
    select v.id, v.approved_at, v.position, l.level, l.lesson_no,
           s.vocab_id is not null as scheduled, s.due_at, s.seen_approved_at, p.state, p.updated_at
    from public.vocab v
    join public.lessons l on l.id = v.lesson_id
    left join public.vocab_schedule s on s.vocab_id = v.id and s.student_id = auth.uid()
    left join public.vocab_progress p on p.vocab_id = v.id and p.student_id = auth.uid()
    where v.kind = 'word' and (v.approved_at is not null or public.is_teacher())
      and public.is_approved() and public.can_read_lesson(v.lesson_id)
  ), c as (
    select id, level, lesson_no, position,
      case when scheduled and seen_approved_at is distinct from approved_at then 'edited'
           when scheduled or state = 'known' then 'due' else 'new' end as reason,
      -- đánh dấu "đã thuộc" trong Notebook: 3 ngày sau ôn lần đầu
      case when scheduled then due_at when state = 'known' then public.vn_start(public.vn_day(updated_at) + 3) end as due_at
    from w
  ), r as (
    select *, row_number() over (partition by reason order by level, lesson_no, position) as k from c
  )
  select id, reason, due_at from r
  where reason = 'edited' or (reason = 'due' and due_at <= now())
     or (reason = 'new' and k <= 10 - (select count(*) from public.review_log g
           where g.student_id = auth.uid() and g.first_time and public.vn_day(g.reviewed_at) = public.vn_day(now())))
  order by (reason = 'new'), due_at nulls last, level, lesson_no, position;
$$;

-- Các từ đã ôn của chính mình: nút bấm gần nhất và ngày gặp lại
create function public.flashcard_overview() returns table (vocab_id text, last_button text, due_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select distinct on (g.vocab_id) g.vocab_id, g.button, s.due_at
  from public.review_log g
  join public.vocab_schedule s on s.student_id = g.student_id and s.vocab_id = g.vocab_id
  join public.vocab v on v.id = g.vocab_id
  where g.student_id = auth.uid() and public.is_approved() and public.can_read_lesson(v.lesson_id)
    and (v.approved_at is not null or public.is_teacher())
  order by g.vocab_id, g.reviewed_at desc;
$$;

revoke execute on function public.vn_day(timestamptz), public.vn_start(date), public.review_word(uuid, text, text),
  public.flashcard_queue(), public.flashcard_overview() from public, anon, authenticated;
grant execute on function public.review_word(uuid, text, text), public.flashcard_queue(), public.flashcard_overview() to authenticated;
