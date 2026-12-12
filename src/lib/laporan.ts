import "server-only";
import { db } from "./admin";
import { sekarangJakarta, tambahHari } from "./jadwal-misa";

const TGL = /^\d{4}-\d{2}-\d{2}$/;
export type LaporanSP = { dari?: string; sampai?: string; misa?: string; l?: string; final?: string };
export type LaporanFilter = { dari: string; sampai: string; misa: string; l: string; hanyaFinal: boolean };

// Filter laporan dari parameter alamat (divalidasi); dipakai halaman Laporan dan unduhan Excel.
export function filterLaporan(sp: LaporanSP): LaporanFilter {
  const sampai = TGL.test(sp.sampai ?? "") ? sp.sampai! : sekarangJakarta().tanggal;
  let dari = TGL.test(sp.dari ?? "") ? sp.dari! : tambahHari(sampai, -30);
  if (dari > sampai) dari = sampai;
  return {
    dari, sampai,
    misa: (sp.misa ?? "").trim().slice(0, 80),
    l: /^[0-9a-f-]{36}$/i.test(sp.l ?? "") ? sp.l! : "",
    hanyaFinal: sp.final === "1",
  };
}

export async function muatSesi(f: LaporanFilter): Promise<any[]> {
  let q = db
    .from("kolekte_session")
    .select("id,tanggal,misa_nama,kategori,status,grand_total,created_by_name,lingkungan(nama,urutan),section(tipe,status,subtotal,section_line(nilai,qty,nilai_baris))")
    .gte("tanggal", f.dari).lte("tanggal", f.sampai)
    .order("tanggal", { ascending: false })
    .limit(2000);
  if (f.misa) q = q.eq("misa_nama", f.misa);
  if (f.l) q = q.eq("lingkungan_id", f.l);
  if (f.hanyaFinal) q = q.eq("status", "CLOSED");
  const { data } = await q;
  return (data ?? []) as any[];
}
