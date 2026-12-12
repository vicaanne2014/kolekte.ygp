import "server-only";
import { db } from "./admin";
import { deteksiMisa, bulanDari, BULAN, type Kategori, type SlotMisa } from "./jadwal-misa";
import { liturgiPada, cocok } from "./liturgi";

// Daftar misa: yang paling baru ditambahkan di paling atas (tanpa urutan manual).
// Memakai select("*") dan mengurutkan di aplikasi, sehingga tetap berfungsi (urut nama) sebelum
// migrasi 005 (kolom created_at) dijalankan di database.
export function urutMisa<T extends { nama: string; created_at?: string | null }>(rows: T[]): T[] {
  return [...rows].sort((a, b) => {
    const t = (b.created_at ? Date.parse(b.created_at) : 0) - (a.created_at ? Date.parse(a.created_at) : 0);
    return t !== 0 ? t : a.nama.localeCompare(b.nama);
  });
}

export async function ambilMisa(opts?: { aktif?: boolean }) {
  let q = db.from("misa").select("*");
  if (opts?.aktif) q = q.eq("aktif", true);
  const { data } = await q;
  return urutMisa((data ?? []) as any[]);
}

// Misa ditentukan otomatis (hari/jam Jakarta + kalender liturgi); tidak ada master yang dikelola admin.
export type MisaOtomatis = {
  tanggal: string;
  kategori: Kategori | null;
  jenis: "MINGGU" | "JUMAT_PERTAMA";
  jam: string;
  nama: string;
  liturgiTersedia: boolean;
};

export async function tentukanMisa(): Promise<{ tanggal: string; misa: MisaOtomatis | null; berikutnya: SlotMisa | null }> {
  const d = deteksiMisa();
  const s = d.sekarang;
  if (!s) return { tanggal: d.tanggal, misa: null, berikutnya: d.berikutnya };
  let nama: string;
  if (s.jenis === "JUMAT_PERTAMA") nama = `Jumat Pertama bulan ${BULAN[bulanDari(s.tanggal)]}`;
  else {
    const lit = await liturgiPada(s.liturgiTanggal);
    nama = lit ? lit.nama.replace(/^Hari\s+/, "") : "";
  }
  return {
    tanggal: d.tanggal,
    misa: { tanggal: s.tanggal, kategori: s.kategori, jenis: s.jenis, jam: s.jam, nama, liturgiTersedia: !!nama },
    berikutnya: null,
  };
}

// Ambil id misa dengan nama liturgi yang sama; buat otomatis bila belum ada.
export async function pastikanMisa(nama: string, jenis: "MINGGU" | "JUMAT_PERTAMA"): Promise<string | null> {
  const { data } = await db.from("misa").select("id,nama,jenis").eq("aktif", true);
  const ada = ((data ?? []) as any[]).find((m) => m.jenis === jenis && cocok(m.nama, nama));
  if (ada) return ada.id;
  const ins = await db.from("misa").insert({ nama, jenis }).select("id").single();
  if (ins.data) return ins.data.id;
  const lagi = await db.from("misa").select("id").eq("nama", nama).maybeSingle(); // balapan / nonaktif
  return lagi.data?.id ?? null;
}
