import "server-only";
import { fetchImankatolikDay } from "./liturgi/imankatolik";
import { getRomcalDay } from "./liturgi/romcal-id";

export type Liturgi = { nama: string; warna: string; sumber: "imankatolik" | "romcal" };

// Kalender liturgi: nama perayaan dari imankatolik.or.id (Indonesia), cadangan romcal bila situs tidak terjangkau.
export async function liturgiPada(tanggal: string): Promise<Liturgi | null> {
  const [imk, rom] = [await fetchImankatolikDay(tanggal).catch(() => null), (() => { try { return getRomcalDay(tanggal); } catch { return null; } })()];
  if (imk?.celebration_name) return { nama: imk.celebration_name, warna: imk.liturgical_color ?? rom?.liturgical_color ?? "hijau", sumber: "imankatolik" };
  if (rom) return { nama: rom.celebration_name, warna: rom.liturgical_color, sumber: "romcal" };
  return null;
}

// "Hari Minggu Biasa XXI" -> "minggu biasa xxi" untuk dicocokkan dengan master Misa.
export const normalisasi = (s: string) => s.toLowerCase().replace(/^hari\s+/, "").replace(/\s+/g, " ").trim();
export const cocok = (master: string, liturgi: string) => {
  const a = normalisasi(master), b = normalisasi(liturgi);
  return a === b || a.includes(b) || b.includes(a);
};
