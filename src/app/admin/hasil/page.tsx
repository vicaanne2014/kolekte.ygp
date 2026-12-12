import Link from "next/link";
import { db } from "@/lib/admin";
import { requireBo } from "@/lib/auth";
import { tentukanMisa, daftarNamaMisa } from "@/lib/misa";
import { labelTanggal } from "@/lib/jadwal-misa";
import { KATEGORI_LABEL, KATEGORI_MISA, SECTIONS, STATUS_LABEL, rp } from "@/lib/kolekte";
import RekapKantong from "@/components/RekapKantong";

export const dynamic = "force-dynamic";

const TGL = /^\d{4}-\d{2}-\d{2}$/;

// Hasil Akhir lintas lingkungan (Back Office). Tampilan sama dengan Hasil di PWA; tanggal dan misa
// langsung terdeteksi (hari/jam + kalender liturgi) dan bisa diganti untuk melihat misa lain.
export default async function AdminHasil({ searchParams }: { searchParams: Promise<{ tanggal?: string; misa?: string }> }) {
  await requireBo();
  const sp = await searchParams;
  const { misa: auto } = await tentukanMisa();
  const tanggal = TGL.test(sp.tanggal ?? "") ? sp.tanggal! : auto.tanggal;
  const misaNama = (sp.misa ?? "").trim().slice(0, 80) || auto.nama;

  const namaMisa = await daftarNamaMisa();
  if (!namaMisa.includes(misaNama)) namaMisa.unshift(misaNama);

  const { data } = await db
    .from("kolekte_session")
    .select("id,kategori,status,grand_total,lingkungan(nama,urutan),section(tipe,status,subtotal,section_line(nilai,qty,nilai_baris))")
    .eq("tanggal", tanggal)
    .eq("misa_nama", misaNama);
  const sessions = (data ?? []) as any[];

  const urutan: string[] = KATEGORI_MISA.map((k) => k.v);
  const rows = [...sessions].sort(
    (a, b) =>
      (a.lingkungan?.urutan ?? 0) - (b.lingkungan?.urutan ?? 0) ||
      String(a.lingkungan?.nama).localeCompare(String(b.lingkungan?.nama)) ||
      urutan.indexOf(a.kategori ?? "") - urutan.indexOf(b.kategori ?? ""),
  );
  const pakaiKategori = sessions.some((s) => s.kategori);

  const total = sessions.reduce((t, s) => t + Number(s.grand_total), 0);
  const closed = sessions.filter((s) => s.status === "CLOSED");
  const totalFinal = closed.reduce((t, s) => t + Number(s.grand_total), 0);

  const rekap = SECTIONS.map(({ tipe, label }) => {
    const m = new Map<number, number>();
    for (const s of sessions)
      for (const x of s.section ?? [])
        if (x.tipe === tipe)
          for (const l of x.section_line ?? []) m.set(l.nilai, (m.get(l.nilai) ?? 0) + l.qty);
    return { tipe, label, lines: [...m.entries()].map(([nilai, qty]) => ({ nilai, qty })) };
  });

  return (
    <main className="wide">
      <div className="toolbar"><h1>Hasil Akhir</h1></div>

      <form method="GET" className="card filters">
        <div className="f">
          <label htmlFor="tanggal">Tanggal</label>
          <input id="tanggal" name="tanggal" type="date" defaultValue={tanggal} />
        </div>
        <div className="f wide">
          <label htmlFor="misa">Misa</label>
          <select id="misa" name="misa" defaultValue={misaNama}>
            {namaMisa.map((m) => <option key={m} value={m}>{m}</option>)}
          </select>
        </div>
        <div className="f"><button type="submit">Tampilkan</button></div>
      </form>

      {sessions.length === 0 ? (
        <p className="muted">Belum ada data untuk {labelTanggal(tanggal)} · {misaNama}.</p>
      ) : (
        <>
          <h2>{labelTanggal(tanggal)} · {misaNama}</h2>
          <div className="card">
            <div className="row total" style={{ fontSize: "1.2rem" }}><span>Total semua lingkungan</span><span>{rp(total)}</span></div>
            <div className="muted">
              Sudah final: {closed.length} dari {sessions.length} sesi ({rp(totalFinal)}).
            </div>
          </div>

          <div className="card" style={{ overflowX: "auto" }}>
            <table>
              <thead>
                <tr>
                  <th>Lingkungan</th>
                  {pakaiKategori && <th>Kategori</th>}
                  {SECTIONS.map((s) => <th key={s.tipe} className="num">{s.label.replace("Kantong ", "")}</th>)}
                  <th className="num">Total</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((s) => (
                  <tr key={s.id}>
                    <td><Link href={`/admin/${s.id}`}>{s.lingkungan?.nama}</Link></td>
                    {pakaiKategori && <td>{KATEGORI_LABEL[s.kategori] ?? "—"}</td>}
                    {SECTIONS.map(({ tipe }) => {
                      const x = (s.section ?? []).find((y: any) => y.tipe === tipe);
                      return <td key={tipe} className="num">{x ? rp(x.subtotal) : "—"}</td>;
                    })}
                    <td className="num total">{rp(s.grand_total)}</td>
                    <td><span className={`badge ${s.status}`}>{STATUS_LABEL[s.status]}</span></td>
                  </tr>
                ))}
                <tr className="total">
                  <td colSpan={pakaiKategori ? 6 : 5}>Total</td>
                  <td className="num">{rp(total)}</td>
                  <td></td>
                </tr>
              </tbody>
            </table>
          </div>

          <h2>Rekap per Pecahan (per kantong)</h2>
          <RekapKantong data={rekap} />
        </>
      )}
    </main>
  );
}
