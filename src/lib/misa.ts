import "server-only";
import { db } from "./admin";
import { deteksiMisa, bulanDari, labelTanggal, BULAN, type Kategori, type SlotMisa } from "./jadwal-misa";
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

export async function tentukanMisa(): Promise<{ tanggal: string; misa: MisaOtomatis; berikutnya: SlotMisa | null }> {
  const d = deteksiMisa();
  const s = d.sekarang;
  // Di luar jadwal: tetap boleh, dicatat sebagai misa hari ini tanpa kategori (sementara).
  const tgl = s?.tanggal ?? d.tanggal;
  let nama = "";
  if (s?.jenis === "JUMAT_PERTAMA") nama = `Jumat Pertama bulan ${BULAN[bulanDari(s.tanggal)]}`;
  else {
    const lit = await liturgiPada(s?.liturgiTanggal ?? d.tanggal).catch(() => null);
    nama = lit ? lit.nama.replace(/^Hari\s+/, "") : "";
  }
  if (!nama) nama = `Misa ${labelTanggal(tgl)}`;
  return {
    tanggal: d.tanggal,
    misa: { tanggal: tgl, kategori: s?.kategori ?? null, jenis: s?.jenis ?? "MINGGU", jam: s?.jam ?? "", nama, terjadwal: !!s },
    berikutnya: d.berikutnya,
  };
}
