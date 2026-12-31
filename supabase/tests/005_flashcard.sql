-- Kiểm thử Flashcard. CHỈ chạy trên database thử, cần có bài H1-L01 với ít nhất 12 từ.
-- Luôn kết thúc bằng một lỗi có chủ ý chứa kết quả, nên mọi dữ liệu giả đều tự được hoàn tác.
do $t$
declare
  gv uuid := gen_random_uuid(); a uuid := gen_random_uuid(); b uuid := gen_random_uuid();   -- giáo viên, hai học viên
  chua_mo uuid := gen_random_uuid(); cho_duyet uuid := gen_random_uuid(); khoa uuid := gen_random_uuid();
  w text[]; n int := 0; bad text := ''; x text; pid uuid := gen_random_uuid();
begin
  create function pg_temp.ck(nm text, ok boolean) returns void language plpgsql as $f$
  begin insert into ket_qua values (nm, coalesce(ok, false)); end $f$;
  create temp table ket_qua (ten text, dat boolean);
  -- chạy một câu lệnh với vai của một người dùng thật (null = khách), trả về giá trị hoặc 'LOI: ...'
  create function pg_temp.as_user(u uuid, s text) returns text language plpgsql as $f$
  declare r text;
  begin
    perform set_config('request.jwt.claims', case when u is null then '' else json_build_object('sub', u, 'role', 'authenticated')::text end, true);
    begin
      execute 'set local role ' || case when u is null then 'anon' else 'authenticated' end;
      execute s into r;
      execute 'reset role';
    exception when others then r := 'LOI: ' || sqlerrm; end;
    execute 'reset role';
    return r;
  end $f$;
  create function pg_temp.bam(u uuid, v text, nut text) returns text language sql as
    $f$ select pg_temp.as_user(u, format('select public.review_word(gen_random_uuid(), %L, %L)', v, nut)) $f$;
  -- số ngày tới lần gặp lại
  create function pg_temp.con(u uuid, v text) returns int language sql as
    $f$ select public.vn_day(due_at) - public.vn_day(now()) from public.vocab_schedule where student_id = u and vocab_id = v $f$;
  -- giả lập đã trôi qua một khoảng thời gian, cho riêng một từ
  create function pg_temp.troi(u uuid, v text, d interval) returns void language sql as $f$
    update public.vocab_schedule set due_at = due_at - d where student_id = u and vocab_id = v;
    update public.review_log set reviewed_at = reviewed_at - d where student_id = u and vocab_id = v; $f$;

  insert into auth.users (id, email) select u, u || '@example.com' from unnest(array[gv, a, b, chua_mo, cho_duyet, khoa]) u;
  update public.profiles set status = 'approved', role = case when id = gv then 'teacher' else 'student' end where id in (gv, a, b, chua_mo, khoa);
  update public.profiles set status = 'disabled' where id = khoa;
  insert into public.chapter_unlocks (student_id, chapter_no) select u, 1 from unnest(array[a, b, khoa]) u;
  select array_agg(id order by position) into w from public.vocab where lesson_id = 'H1-L01' and kind = 'word';

  -- 1. Nội dung chưa duyệt
  update public.lessons set approved_at = null where id = 'H1-L01'; update public.vocab set approved_at = null where lesson_id = 'H1-L01';
  perform pg_temp.ck('Bai chua duyet: hoc vien khong thay tu nao', pg_temp.as_user(a, 'select count(*) from public.flashcard_queue()') = '0');
  perform pg_temp.ck('Bai chua duyet: hoc vien khong bam duoc', pg_temp.bam(a, w[1], 'easy') like 'LOI%Khong duoc hoc%');
  perform pg_temp.ck('Bai chua duyet: giao vien thu duoc', pg_temp.as_user(gv, 'select count(*) from public.flashcard_queue()') = '10');
  perform pg_temp.ck('Giao vien bam tu chua duyet', pg_temp.bam(gv, w[1], 'easy') not like 'LOI%' and pg_temp.con(gv, w[1]) = 3);
  perform pg_temp.as_user(gv, 'select public.approve_lesson(''H1-L01'', true)');

  -- 2. Phân loại và lịch ôn
  perform pg_temp.ck('Toi da 10 tu moi moi ngay', pg_temp.as_user(a, 'select count(*) from public.flashcard_queue() where reason = ''new''') = '10');
  perform pg_temp.bam(a, w[1], 'easy');   perform pg_temp.ck('De ec lan dau: 3 ngay', pg_temp.con(a, w[1]) = 3);
  perform pg_temp.bam(a, w[2], 'almost'); perform pg_temp.ck('Sap nho lan dau: 1 ngay', pg_temp.con(a, w[2]) = 1);
  perform pg_temp.bam(a, w[3], 'new');
  perform pg_temp.ck('Tu moi: 10 phut', (select due_at = now() + interval '10 minutes' from public.vocab_schedule where student_id = a and vocab_id = w[3]));
  perform pg_temp.ck('Ba nut duoc phan loai dung', pg_temp.as_user(a, 'select string_agg(last_button, '','' order by last_button) from public.flashcard_overview()') = 'almost,easy,new');
  perform pg_temp.ck('Da hoc 3 tu moi: con 7', pg_temp.as_user(a, 'select count(*) from public.flashcard_queue() where reason = ''new''') = '7');
  perform pg_temp.ck('Chua den han thi khong bam duoc', pg_temp.bam(a, w[1], 'easy') like 'LOI%Chua den han%');
  perform pg_temp.troi(a, w[1], '3 days');
  perform pg_temp.ck('Den han thi vao hang doi', pg_temp.as_user(a, format('select reason from public.flashcard_queue() where vocab_id = %L', w[1])) = 'due');
  perform pg_temp.bam(a, w[1], 'easy');   perform pg_temp.ck('De ec lan hai: 8 ngay', pg_temp.con(a, w[1]) = 8);
  perform pg_temp.troi(a, w[1], '8 days'); perform pg_temp.bam(a, w[1], 'almost');
  perform pg_temp.ck('Sap nho sau 8 ngay: 12 ngay', pg_temp.con(a, w[1]) = 12);
  perform pg_temp.troi(a, w[1], '12 days'); perform pg_temp.bam(a, w[1], 'new');
  perform pg_temp.ck('Quen: ve 0 va dem mot lan quen', (select interval_days = 0 and lapses = 1 from public.vocab_schedule where student_id = a and vocab_id = w[1]));
  perform pg_temp.troi(a, w[3], '11 minutes'); perform pg_temp.bam(a, w[3], 'new'); perform pg_temp.troi(a, w[3], '11 minutes'); perform pg_temp.bam(a, w[3], 'new');
  if public.vn_day(now() - interval '25 minutes') = public.vn_day(now()) then
    perform pg_temp.ck('Tu moi lan ba trong ngay: hom sau', pg_temp.con(a, w[3]) = 1);
  end if;
  perform pg_temp.bam(a, w[4], 'new'); update public.vocab_schedule set due_at = now() where student_id = a and vocab_id = w[4]; perform pg_temp.bam(a, w[4], 'easy');
  perform pg_temp.ck('Tu moi roi De ec cung ngay: hom sau', pg_temp.con(a, w[4]) = 1);
  update public.vocab_schedule set interval_days = 50, due_at = now() where student_id = a and vocab_id = w[2]; perform pg_temp.bam(a, w[2], 'easy');
  perform pg_temp.ck('Khoang cach toi da 60 ngay', pg_temp.con(a, w[2]) = 60);
  perform pg_temp.ck('23:59 va 00:01 gio Viet Nam la hai ngay', public.vn_day('2027-01-01 23:59+07') = '2027-01-01' and public.vn_day('2027-01-02 00:01+07') = '2027-01-02');
  perform pg_temp.ck('Nut la bi tu choi', pg_temp.bam(a, w[5], 'abc') like 'LOI%Nut khong hop le%');

  -- 3. Gửi lại hai lần
  perform pg_temp.as_user(a, format('select public.review_word(%L, %L, ''easy'')', pid, w[5]));
  x := pg_temp.as_user(a, format('select public.review_word(%L, %L, ''easy'')', pid, w[5]));
  perform pg_temp.ck('Gui lai cung ma: chi ghi mot lan, khong bao loi', x not like 'LOI%' and (select count(*) = 1 from public.review_log where student_id = a and vocab_id = w[5]));

  -- 4. Mỗi học viên một tiến trình
  perform pg_temp.ck('Hoc vien B van con du 10 tu moi', pg_temp.as_user(b, 'select count(*) from public.flashcard_queue() where reason = ''new''') = '10');
  perform pg_temp.bam(b, w[1], 'easy');
  perform pg_temp.ck('Cung mot tu, hai lich khac nhau', pg_temp.con(b, w[1]) = 3 and (select interval_days = 0 from public.vocab_schedule where student_id = a and vocab_id = w[1]));
  perform pg_temp.ck('B chi thay 1 tu da on cua minh', pg_temp.as_user(b, 'select count(*) from public.flashcard_overview()') = '1');

  -- 5. Dấu "đã thuộc" của Notebook
  perform pg_temp.as_user(b, format('select public.set_vocab_state(%L, ''known'')', w[6]));
  perform pg_temp.ck('Da thuoc: khong con la tu moi, chua on ngay', pg_temp.as_user(b, format('select count(*) from public.flashcard_queue() where vocab_id = %L', w[6])) = '0');
  update public.vocab_progress set updated_at = now() - interval '3 days' where student_id = b and vocab_id = w[6];
  perform pg_temp.ck('Da thuoc: 3 ngay sau vao luot on', pg_temp.as_user(b, format('select reason from public.flashcard_queue() where vocab_id = %L', w[6])) = 'due');
  perform pg_temp.bam(b, w[6], 'new');
  perform pg_temp.ck('On quen khong xoa dau da thuoc', (select state = 'known' from public.vocab_progress where student_id = b and vocab_id = w[6]));

  -- 6. Giáo viên sửa từ
  perform pg_temp.bam(b, w[7], 'easy');
  update public.vocab set meaning_vi = meaning_vi || ' (sua)' where id = w[7];
  perform pg_temp.ck('Tu dang sua: an voi hoc vien', pg_temp.as_user(b, format('select count(*) from public.flashcard_queue() where vocab_id = %L', w[7])) = '0');
  update public.vocab set approved_at = now() + interval '1 second' where id = w[7];
  perform pg_temp.ck('Duyet lai: hien voi nhan da sua, giu khoang cach', pg_temp.as_user(b, format('select reason from public.flashcard_queue() where vocab_id = %L', w[7])) = 'edited'
    and (select interval_days = 3 from public.vocab_schedule where student_id = b and vocab_id = w[7]));
  perform pg_temp.bam(b, w[7], 'easy'); perform pg_temp.ck('On tu da sua: tiep tuc 8 ngay', pg_temp.con(b, w[7]) = 8);

  -- 7. Quyền
  perform pg_temp.ck('Chua mo chuong: khong co tu', pg_temp.as_user(chua_mo, 'select count(*) from public.flashcard_queue()') = '0');
  perform pg_temp.ck('Chua mo chuong: khong bam duoc', pg_temp.bam(chua_mo, w[1], 'easy') like 'LOI%Khong duoc hoc%');
  perform pg_temp.ck('Cho duyet: khong co tu, khong bam duoc', pg_temp.as_user(cho_duyet, 'select count(*) from public.flashcard_queue()') = '0' and pg_temp.bam(cho_duyet, w[1], 'easy') like 'LOI%');
  perform pg_temp.ck('Bi khoa: khong co tu, khong bam duoc', pg_temp.as_user(khoa, 'select count(*) from public.flashcard_queue()') = '0' and pg_temp.bam(khoa, w[1], 'easy') like 'LOI%');
  perform pg_temp.ck('Khach: khong doc, khong goi duoc ham', pg_temp.as_user(null, 'select count(*) from public.vocab_schedule') like 'LOI%denied%' and pg_temp.as_user(null, 'select count(*) from public.review_log') like 'LOI%denied%'
    and pg_temp.as_user(null, 'select count(*) from public.flashcard_queue()') like 'LOI%denied%' and pg_temp.as_user(null, 'select count(*) from public.flashcard_overview()') like 'LOI%denied%' and pg_temp.bam(null, w[1], 'easy') like 'LOI%denied%');
  perform pg_temp.ck('Hoc vien chi doc dong cua minh', pg_temp.as_user(b, format('select count(*) from public.vocab_schedule where student_id <> %L', b)) = '0'
    and pg_temp.as_user(b, format('select count(*) from public.review_log where student_id <> %L', b)) = '0' and pg_temp.as_user(b, 'select count(*) from public.review_log')::int > 0);
  perform pg_temp.ck('Giao vien doc duoc cua moi hoc vien', pg_temp.as_user(gv, 'select count(distinct student_id) from public.review_log')::int >= 3);
  foreach x in array array[
    format('insert into public.vocab_schedule (student_id, vocab_id, due_at) values (%L, %L, now()) returning 1', b, w[8]), 'update public.vocab_schedule set interval_days = 60 returning 1', 'delete from public.vocab_schedule returning 1',
    format('insert into public.review_log values (gen_random_uuid(), %L, %L, ''easy'', true, 3, now()) returning 1', b, w[8]), 'update public.review_log set button = ''easy'' returning 1', 'delete from public.review_log returning 1'] loop
    perform pg_temp.ck('Ghi thang bi chan: ' || left(x, 32), pg_temp.as_user(b, x) like 'LOI%denied%' and pg_temp.as_user(gv, x) like 'LOI%denied%');
  end loop;
  perform pg_temp.as_user(gv, format('select public.set_chapter_open(%L, 1, 1, false)', b));
  perform pg_temp.ck('Khoa lai chuong: tu bien mat, lich van con', pg_temp.as_user(b, 'select count(*) from public.flashcard_queue()') = '0' and (select count(*) > 0 from public.vocab_schedule where student_id = b));
  begin delete from auth.users where id = b; perform pg_temp.ck('Khong xoa duoc tai khoan dang co lich on', false);
  exception when foreign_key_violation then perform pg_temp.ck('Khong xoa duoc tai khoan dang co lich on', true); end;

  select count(*) filter (where dat), coalesce(string_agg(ten, ' | ') filter (where not dat), 'khong') into n, bad from ket_qua;
  raise exception 'KET QUA: % / % dat. Chua dat: %', n, (select count(*) from ket_qua), bad;
end $t$;
