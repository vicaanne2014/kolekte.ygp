import "server-only";
import { db } from "./admin";
import { deteksiMisa, slotPada, tambahHari, bulanDari, labelTanggal, BULAN, type Kategori, type SlotMisa } from "./jadwal-misa";
import { liturgiPada } from "./liturgi";

// Nama-nama misa yang pernah tercatat di sesi (terbaru dulu), untuk pilihan di Review/Hasil/Back Office.
export async function daftarNamaMisa(lingkunganId?: string): Promise<string[]> {
  let q = db.from("kolekte_session").select("misa_nama").order("tanggal", { ascending: false }).limit(500);
  if (lingkunganId) q = q.eq("lingkungan_id", lingkunganId);
  const { data } = await q;
  return [...new Set(((data ?? []) as { misa_nama: string }[]).map((r) => r.misa_nama))];
}

// Misa ditentukan otomatis (hari/jam Jakarta + kalender liturgi); tidak ada master yang dikelola admin.
export type MisaOtomatis = {
  tanggal: string;
  kategori: Kategori | null;
  jenis: "MINGGU" | "JUMAT_PERTAMA";
  jam: string;
  nama: string;
  terjadwal: boolean; // false = di luar jadwal misa (sementara tetap diizinkan)
};

// `pilih` = tanggal pilihan pengguna (YYYY-MM-DD). Kosong, tidak valid, atau di depan hari ini -> hari ini.
export async function tentukanMisa(pilih?: string) {
  const d = deteksiMisa();
  const hariIni = d.tanggal;
  const sah = !!pilih && /^\d{4}-\d{2}-\d{2}$/.test(pilih) && !Number.isNaN(Date.parse(pilih)) && tambahHari(pilih, 0) === pilih;
  const tanggal = sah && pilih! <= hariIni ? pilih! : hariIni;
  const lain = tanggal !== hariIni;
  // Untuk tanggal lain tidak ada "jam sekarang": Minggu 1 / Minggu 2 harus dipilih pengguna.
  const s = lain ? slotPada(tanggal) : d.sekarang;
  let nama = "";
  if (s?.jenis === "JUMAT_PERTAMA") nama = `Jumat Pertama bulan ${BULAN[bulanDari(tanggal)]}`;
  else {
    const lit = await liturgiPada(s?.liturgiTanggal ?? tanggal).catch(() => null);
    nama = lit ? lit.nama.replace(/^Hari\s+/, "") : "";
  }
  if (!nama) nama = `Misa ${labelTanggal(tanggal)}`;
  const misa: MisaOtomatis = {
    tanggal, kategori: s?.kategori ?? null, jenis: s?.jenis ?? "MINGGU", jam: s?.jam ?? "", nama, terjadwal: !!s,
  };
  return { tanggal, hariIni, misa, berikutnya: lain ? (null as SlotMisa | null) : d.berikutnya };
}
