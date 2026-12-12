import Link from "next/link";
import { db } from "@/lib/admin";
import { SECTIONS, STATUS_LABEL, rp, sesiNama } from "@/lib/kolekte";
import { approveSections } from "@/app/actions";
import { requirePwa } from "@/lib/pwa-auth";
import { tentukanMisa } from "@/lib/misa";
import { labelTanggal } from "@/lib/jadwal-misa";
import { KATEGORI_LABEL } from "@/lib/kolekte";
import NameField from "@/components/NameField";
import LinesTable from "@/components/LinesTable";
import ReviewForm, { type ReviewItem } from "@/components/ReviewForm";
import Msg from "@/components/Msg";

export const dynamic = "force-dynamic";

// Alur reviewer: misa/tanggal otomatis sama dengan creator (hanya baca) → isi nama → daftar detail → centang semua → approve (atau edit dulu).
export default async function ReviewPage({
  searchParams,
}: {
  searchParams: Promise<{ tanggal?: string; misa?: string; nama?: string; e?: string; ok?: string }>;
}) {
  const me = await requirePwa();
  const sp = await searchParams;
  const nama = (sp.nama ?? "").trim();

  // Sama dengan creator: tanggal dan misa ditentukan otomatis dari hari/jam + kalender liturgi.
  const { misa } = await tentukanMisa();
  const tanggal = misa.tanggal;
  const misaOtomatis = misa.nama;
  const ready = !!nama;

  let sessions: any[] = [];
  if (ready) {
    const base = db
      .from("kolekte_session")
      .select("id,kategori,misa_nama,section(id,tipe,status,subtotal,created_by_name,section_line(nilai,qty,nilai_baris))")
      .eq("tanggal", tanggal)
      .eq("lingkungan_id", me.id);
    const { data } = await base.eq("misa_nama", misaOtomatis).order("created_at");
    sessions = data ?? [];
  }

  const items: ReviewItem[] = [];
  const others: { key: string; title: string; status: string }[] = [];
  for (const s of sessions)
    for (const { tipe, label } of SECTIONS) {
      const x = (s.section ?? []).find((y: any) => y.tipe === tipe);
      if (!x) { others.push({ key: `${s.id}-${tipe}`, title: `${sesiNama(me.nama, s.kategori)} — ${label}`, status: "BELUM" }); continue; }
      const title = `${sesiNama(me.nama, s.kategori)} — ${label}`;
      if (x.status !== "SUBMITTED") { others.push({ key: x.id, title, status: x.status }); continue; }
      items.push({
        id: x.id,
        title,
        node: (
          <div>
            <div className="muted">Dibuat oleh {x.created_by_name}</div>
            <LinesTable lines={x.section_line ?? []} />
            <div className="row total" style={{ margin: "8px 0" }}><span>Subtotal</span><span>{rp(x.subtotal)}</span></div>
            <Link href={`/review/edit/${x.id}?nama=${encodeURIComponent(nama)}`} className="btn sec">Edit dulu</Link>
          </div>
        ),
      });
    }

  const misaNama = sessions[0] ? sessions[0].misa_nama ?? "" : "";

  return (
    <main>
      <p><Link href="/">← Kembali</Link></p>
      <h1>Review</h1>
      <div className="muted" style={{ marginBottom: 12 }}>{me.nama}</div>
      <Msg e={sp.e} ok={sp.ok} />

      <form method="GET" action="/review" className="card">
        <label>Tanggal</label>
        <input value={labelTanggal(tanggal)} readOnly />
        <label>Misa</label>
        <input value={misaOtomatis} readOnly />
        {misa.kategori && <div className="muted" style={{ marginTop: 6 }}>Terdeteksi: {KATEGORI_LABEL[misa.kategori]} · {misa.jam}</div>}
        <NameField label="Nama Anda (pereview)" defaultValue={nama} />
        <div className="actions"><button type="submit">Tampilkan</button></div>
      </form>

      {ready && sessions.length === 0 && <p className="muted">Belum ada data untuk misa dan tanggal ini.</p>}

      {ready && sessions.length > 0 && (
        <>
          <h2>{tanggal} · {misaNama}</h2>
          {items.length > 0 ? (
            <ReviewForm action={approveSections} items={items} nama={nama} tanggal={tanggal} misa={misaOtomatis} />
          ) : (
            <p className="muted">Tidak ada bagian yang menunggu review.</p>
          )}
          {others.length > 0 && (
            <div className="card">
              <strong>Belum bisa direview / sudah selesai</strong>
              {others.map((o) => (
                <div className="row" key={o.key}><span>{o.title}</span><span className={`badge ${o.status}`}>{STATUS_LABEL[o.status]}</span></div>
              ))}
            </div>
          )}
        </>
      )}
    </main>
  );
}
