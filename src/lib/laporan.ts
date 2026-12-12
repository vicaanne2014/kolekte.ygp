import "server-only";
import { db } from "./admin";
import { sekarangJakarta, tambahHari } from "./jadwal-misa";

const TGL = /^\d{4}-\d{2}-\d{2}$/;
export type Mode = "semua" | "range" | "misa";
export type LaporanSP = { mode?: string; dari?: string; sampai?: string; misa?: string };
export type LaporanFilter = { mode: Mode; dari: string; sampai: string; misa: string };

// Satu cara filter saja: "range" (tanggal), "misa", atau "semua" (tanpa filter). Divalidasi dari alamat;
// dipakai halaman Hasil Akhir dan unduhan Excel. Tanpa parameter mode -> bawaan (misa terdeteksi) bila diberikan.
export function filterLaporan(sp: LaporanSP, bawaanMisa?: string): LaporanFilter {
  let mode: Mode = sp.mode === "semua" || sp.mode === "range" || sp.mode === "misa" ? sp.mode : bawaanMisa ? "misa" : "semua";
  const hariIni = sekarangJakarta().tanggal;
  const sampai = TGL.test(sp.sampai ?? "") ? sp.sampai! : hariIni;
  let dari = TGL.test(sp.dari ?? "") ? sp.dari! : tambahHari(sampai, -30);
  if (dari > sampai) dari = sampai;
  let misa = (sp.misa ?? "").trim().slice(0, 80);
  if (!sp.mode && bawaanMisa) misa = bawaanMisa;
  if (mode === "misa" && !misa) mode = "semua";
  return { mode, dari, sampai, misa };
}

export const normalisasiMisa = (n: string) =>
  String(n ?? "").replace(/\s+/g, " ").trim().toLowerCase().replace(/^hari /, "");

export async function muatSesi(f: LaporanFilter): Promise<any[]> {
  let q = db
    .from("kolekte_session")
    .select("id,tanggal,misa_nama,kategori,status,grand_total,created_by_name,lingkungan(nama,urutan),section(tipe,status,subtotal,section_line(nilai,qty,nilai_baris))")
    .order("tanggal", { ascending: false })
    .limit(5000);
  if (f.mode === "range") q = q.gte("tanggal", f.dari).lte("tanggal", f.sampai);
  const { data, error } = await q;
  if (error) throw new Error(error.message);
  const rows = (data ?? []) as any[];
  // Nama misa dicocokkan di aplikasi dengan nama yang dinormalkan (huruf besar/kecil, spasi termasuk spasi khusus
  // hasil salinan situs, dan awalan "Hari"), supaya perbedaan penulisan tidak membuat data tidak ketemu.
  if (f.mode === "misa") {
    const kunci = normalisasiMisa(f.misa);
    return rows.filter((r) => normalisasiMisa(r.misa_nama) === kunci);
  }
  return rows;
}
