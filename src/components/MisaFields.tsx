"use client";

import { useState } from "react";
import { KATEGORI_MISA } from "@/lib/kolekte";

const JAM: Record<string, string> = { SABTU_SORE: "17:00", MINGGU_1: "07:00", MINGGU_2: "09:00" };

type Misa = { id: string; nama: string; jenis: string };

// Pilih Misa (master data). Misa berjenis MINGGU meminta kategori (Sabtu Sore / Minggu 1 / Minggu 2);
// misa berjenis JUMAT_PERTAMA hanya satu misa, jadi tanpa kategori.
export type Saran = { misaId: string; kategori: string | null; baru?: { nama: string; jenis: "MINGGU" | "JUMAT_PERTAMA" } | null };

// `saran` = hasil deteksi otomatis (kalender liturgi + jadwal); bisa diubah manual.
// Bila misa belum ada di master, ditawarkan opsi "baru" (nilai NEW:JENIS:nama) yang dibuat saat Lanjut.
export default function MisaFields({ misas, saran }: { misas: Misa[]; saran?: Saran | null }) {
  const nilaiBaru = saran?.baru ? `NEW:${saran.baru.jenis}:${saran.baru.nama}` : "";
  const [id, setId] = useState(saran?.misaId || nilaiBaru);
  const jenis = id.startsWith("NEW:") ? id.split(":")[1] : misas.find((m) => m.id === id)?.jenis;
  const pakaiKategori = jenis === "MINGGU";

  return (
    <>
      <label htmlFor="misa">Misa</label>
      <select id="misa" name="misa" required value={id} onChange={(e) => setId(e.target.value)}>
        <option value="" disabled>Pilih misa…</option>
        {saran?.baru && <option value={nilaiBaru}>{saran.baru.nama} (baru, otomatis)</option>}
        {misas.map((m) => <option key={m.id} value={m.id}>{m.nama}</option>)}
      </select>

      {pakaiKategori && (
        <>
          <label htmlFor="kategori">Sabtu Sore / Minggu 1 / Minggu 2</label>
          <select id="kategori" name="kategori" required defaultValue={saran?.kategori ?? ""}>
            <option value="" disabled>Pilih…</option>
            {KATEGORI_MISA.map((k) => <option key={k.v} value={k.v}>{k.l} · {JAM[k.v]}</option>)}
          </select>
        </>
      )}
    </>
  );
}
