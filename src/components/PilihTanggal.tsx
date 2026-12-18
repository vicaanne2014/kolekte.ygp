"use client";

import { useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { labelTanggal } from "@/lib/jadwal-misa";

// Pemilih tanggal (bawaan hari ini). Ganti tanggal -> halaman dimuat ulang dari server, sehingga misa ikut menyesuaikan.
export default function PilihTanggal({ nilai, hariIni }: { nilai: string; hariIni: string }) {
  const router = useRouter();
  const path = usePathname();
  const [memuat, mulai] = useTransition();
  return (
    <>
      <label htmlFor="tanggal">Tanggal</label>
      <input
        id="tanggal"
        name="tanggal"
        type="date"
        required
        max={hariIni}
        defaultValue={nilai}
        onChange={(e) => {
          const v = e.target.value;
          // Saat tahun masih diketik, nilainya belum masuk akal: tunggu sampai lengkap.
          if (v < "2020-01-01" || v > hariIni) return;
          mulai(() => router.replace(v === hariIni ? path : `${path}?tanggal=${v}`));
        }}
      />
      <div className="muted" style={{ marginTop: 4 }}>
        {labelTanggal(nilai)}{nilai === hariIni && " (hari ini)"}{memuat && " · memuat misa…"}
      </div>
    </>
  );
}
