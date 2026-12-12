import Link from "next/link";
import { db } from "@/lib/admin";
import { requireBo } from "@/lib/auth";
import { daftarNamaMisa } from "@/lib/misa";
import { STATUS_LABEL, misaLabel, rp } from "@/lib/kolekte";
import Msg from "@/components/Msg";
import RentangTanggal from "@/components/RentangTanggal";
import { normalisasiMisa } from "@/lib/laporan";

export const dynamic = "force-dynamic";

const UUID = /^[0-9a-f-]{36}$/i;
const TGL = /^\d{4}-\d{2}-\d{2}$/;

type SP = { l?: string; m?: string; dari?: string; sampai?: string; e?: string };

// Daftar sesi (lintas lingkungan): filter lingkungan, rentang tanggal, dan misa.
export default async function AdminHome({ searchParams }: { searchParams: Promise<SP> }) {
  await requireBo();
  const sp = await searchParams;
  const l = UUID.test(sp.l ?? "") ? sp.l! : "";
  const m = (sp.m ?? "").trim().slice(0, 80);
  const dari = TGL.test(sp.dari ?? "") ? sp.dari! : "";
  const sampai = TGL.test(sp.sampai ?? "") ? sp.sampai! : "";

  const [{ data: daftarLing }, daftarMisa] = await Promise.all([
    db.from("lingkungan").select("id,nama").order("urutan").order("nama"),
    daftarNamaMisa(),
  ]);

  let query = db
    .from("kolekte_session")
    .select("id,tanggal,misa_nama,kategori,status,grand_total,created_by_name,lingkungan(nama)")
    .order("tanggal", { ascending: false })
    .limit(500);
  if (l) query = query.eq("lingkungan_id", l);
  if (dari) query = query.gte("tanggal", dari);
  if (sampai) query = query.lte("tanggal", sampai);
  const { data } = await query;

  let rows = (data ?? []) as any[];
  if (m) rows = rows.filter((s) => normalisasiMisa(s.misa_nama) === normalisasiMisa(m));
  // Antrean "Siap direview" di paling atas
  rows.sort((a, b) => Number(b.status === "READY_FOR_REVIEW") - Number(a.status === "READY_FOR_REVIEW"));
  const filtered = !!(l || m || dari || sampai);

  return (
    <main className="wide">
      <div className="toolbar">
        <h1>Sesi Kolekte</h1>
      </div>
      <Msg e={sp.e} />

      <form key={`${l}|${m}|${dari}|${sampai}`} method="GET" className="card filters" style={{ overflow: "visible" }}>
        <div className="f">
          <label htmlFor="l">Lingkungan</label>
          <select id="l" name="l" defaultValue={l}>
            <option value="">Semua</option>
            {daftarLing?.map((x) => <option key={x.id} value={x.id}>{x.nama}</option>)}
          </select>
        </div>
        <RentangTanggal dari={dari} sampai={sampai} bolehKosong />
        <div className="f wide">
          <label htmlFor="m">Misa</label>
          <select id="m" name="m" defaultValue={m}>
            <option value="">Semua</option>
            {[...new Map(daftarMisa.map((x) => [normalisasiMisa(x), x])).values()].map((x) => <option key={x} value={x}>{x}</option>)}
          </select>
        </div>
        <div className="go">
          <button type="submit">Terapkan</button>
          {filtered && <Link href="/admin" className="btn sec">Reset</Link>}
        </div>
      </form>

      <div className="card">
        <table>
          <thead>
            <tr><th>Tanggal</th><th>Lingkungan</th><th>Misa</th><th>Status</th><th className="num">Total</th><th></th></tr>
          </thead>
          <tbody>
            {rows.map((s) => (
              <tr key={s.id}>
                <td>{s.tanggal}</td>
                <td>{s.lingkungan?.nama}</td>
                <td>{misaLabel(s.misa_nama, s.kategori)}</td>
                <td><span className={`badge ${s.status}`}>{STATUS_LABEL[s.status]}</span></td>
                <td className="num">{rp(s.grand_total)}</td>
                <td><Link href={`/admin/${s.id}`} className="btn sm sec">Buka</Link></td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr><td colSpan={6} className="muted">{filtered ? "Tidak ada sesi yang cocok." : "Belum ada sesi."}</td></tr>
            )}
          </tbody>
        </table>
      </div>
      <p className="muted">{rows.length} sesi{rows.length >= 500 ? " (maksimal 500 terbaru; persempit dengan filter)" : ""}.</p>
    </main>
  );
}
