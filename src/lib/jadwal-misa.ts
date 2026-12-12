// Jadwal misa tetap Stasi (konstanta) dan deteksi misa yang sedang/akan berlangsung (waktu Jakarta).
//   Sabtu 17:00 (Sabtu Sore, mengikuti liturgi hari Minggunya) · Minggu 07:00 (Minggu 1) · Minggu 09:00 (Minggu 2)
//   Jumat Pertama setiap bulan 18:00.

export type Kategori = "SABTU_SORE" | "MINGGU_1" | "MINGGU_2";
export type SlotMisa = {
  tanggal: string;            // tanggal pelaksanaan misa (YYYY-MM-DD)
  jam: string;                // "17:00"
  kategori: Kategori | null;  // null untuk Jumat Pertama
  jenis: "MINGGU" | "JUMAT_PERTAMA";
  liturgiTanggal: string;     // tanggal yang menentukan nama liturgi (Sabtu sore -> Minggu besok)
};

export const HARI = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
export const BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];

export const sekarangJakarta = () => {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Jakarta", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
    }).formatToParts(new Date()).map((x) => [x.type, x.value]),
  );
  return { tanggal: `${p.year}-${p.month}-${p.day}`, jam: Number(p.hour) + Number(p.minute) / 60 };
};

const parse = (t: string) => { const [y, m, d] = t.split("-").map(Number); return new Date(Date.UTC(y, m - 1, d)); };
const fmt = (d: Date) => d.toISOString().slice(0, 10);
export const tambahHari = (t: string, n: number) => { const d = parse(t); d.setUTCDate(d.getUTCDate() + n); return fmt(d); };
export const hariDari = (t: string) => parse(t).getUTCDay();
export const bulanDari = (t: string) => parse(t).getUTCMonth();
export const labelTanggal = (t: string) => `${HARI[hariDari(t)]}, ${Number(t.slice(8))} ${BULAN[bulanDari(t)]} ${t.slice(0, 4)}`;
const jumatPertama = (t: string) => hariDari(t) === 5 && Number(t.slice(8)) <= 7;

// Misa yang berlaku pada tanggal tersebut. jam (desimal) hanya membedakan Minggu 1 / Minggu 2 (sebelum 09:00 = Minggu 1, mulai 09:00 = Minggu 2).
export function slotPada(tanggal: string, jam = 12): SlotMisa | null {
  if (jumatPertama(tanggal)) return { tanggal, jam: "18:00", kategori: null, jenis: "JUMAT_PERTAMA", liturgiTanggal: tanggal };
  const h = hariDari(tanggal);
  if (h === 6) return { tanggal, jam: "17:00", kategori: "SABTU_SORE", jenis: "MINGGU", liturgiTanggal: tambahHari(tanggal, 1) };
  if (h === 0) {
    const pagi = jam < 9;
    return { tanggal, jam: pagi ? "07:00" : "09:00", kategori: pagi ? "MINGGU_1" : "MINGGU_2", jenis: "MINGGU", liturgiTanggal: tanggal };
  }
  return null;
}

// Hari ini ada misa terjadwal -> { sekarang }. Bila tidak -> { berikutnya } (misa terdekat ke depan).
export function deteksiMisa() {
  const { tanggal, jam } = sekarangJakarta();
  const sekarang = slotPada(tanggal, jam);
  if (sekarang) return { tanggal, sekarang, berikutnya: null };
  for (let i = 1; i <= 40; i++) {
    const t = tambahHari(tanggal, i);
    const s = slotPada(t, 0);
    if (s) return { tanggal, sekarang: null, berikutnya: s };
  }
  return { tanggal, sekarang: null, berikutnya: null };
}
