-- 006: Tabel `misa` dihapus. Nama misa disimpan langsung di sesi sebagai teks (kolom misa_nama),
--      tanpa relasi. Misa ditentukan otomatis oleh aplikasi (hari/jam + kalender liturgi).
-- Jalankan SETELAH 005. Data lama dipertahankan (nama misa disalin ke sesi).

-- 1. Kolom teks + salin dari master lama
alter table kolekte_session add column if not exists misa_nama text;

do $$
begin
  if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'kolekte_session' and column_name = 'misa_id') then
    update kolekte_session k set misa_nama = m.nama from misa m where m.id = k.misa_id and k.misa_nama is null;
  end if;
end $$;

update kolekte_session set misa_nama = 'Misa' where misa_nama is null;
alter table kolekte_session alter column misa_nama set not null;
alter table kolekte_session drop constraint if exists kolekte_session_misa_nama_chk;
alter table kolekte_session add constraint kolekte_session_misa_nama_chk
  check (char_length(btrim(misa_nama)) between 3 and 80);

-- 2. Keunikan sesi memakai nama misa
drop index if exists ux_kolekte_session;
alter table kolekte_session drop column if exists misa_id;
create unique index ux_kolekte_session
  on kolekte_session (lingkungan_id, tanggal, misa_nama, (coalesce(kategori, '')));

-- 3. open_session: misa berupa teks
drop function if exists open_session(uuid, date, uuid, text, text);

create or replace function open_session(
  p_lingkungan uuid, p_tanggal date, p_misa text, p_kategori text, p_nama text
) returns uuid language plpgsql as $$
declare v_id uuid;
begin
  if char_length(btrim(coalesce(p_nama,''))) not between 2 and 60 then raise exception 'NAMA_INVALID'; end if;
  if p_tanggal is null or p_tanggal > (now() at time zone 'Asia/Jakarta')::date + 1 then
    raise exception 'TANGGAL_INVALID';
  end if;
  if not exists (select 1 from lingkungan where id = p_lingkungan and aktif) then
    raise exception 'LINGKUNGAN_INVALID';
  end if;
  p_misa := btrim(coalesce(p_misa, ''));
  if char_length(p_misa) not between 3 and 80 then raise exception 'MISA_INVALID'; end if;

  -- kategori kosong untuk Jumat Pertama; selain itu salah satu dari tiga nilai tetap
  p_kategori := nullif(btrim(coalesce(p_kategori, '')), '');
  if p_kategori is not null and p_kategori not in ('SABTU_SORE', 'MINGGU_1', 'MINGGU_2') then
    raise exception 'KATEGORI_INVALID';
  end if;

  insert into kolekte_session (lingkungan_id, tanggal, misa_nama, kategori, created_by_name)
  values (p_lingkungan, p_tanggal, p_misa, p_kategori, btrim(p_nama))
  on conflict (lingkungan_id, tanggal, misa_nama, (coalesce(kategori, ''))) do nothing;

  select id into v_id from kolekte_session
   where lingkungan_id = p_lingkungan and tanggal = p_tanggal and misa_nama = p_misa
     and kategori is not distinct from p_kategori;
  return v_id;
end $$;

-- 4. Hapus master misa
drop table if exists misa;

-- 5. Hanya server (service role) yang boleh memanggil fungsi.
do $$
declare r record;
begin
  for r in
    select p.oid::regprocedure as sig
      from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public' and p.prokind = 'f'
  loop
    execute format('revoke all on function %s from public, anon, authenticated', r.sig);
    execute format('grant execute on function %s to service_role', r.sig);
  end loop;
end $$;
