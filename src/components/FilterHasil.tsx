"use client";

import { useState } from "react";
import RentangTanggal from "./RentangTanggal";

type Mode = "semua" | "range" | "misa";

// Filter Hasil Akhir: pilih satu cara saja — Rentang tanggal, atau Misa. "Semua" = tanpa filter.
export default function FilterHasil(props: {
  mode: Mode; dari: string; sampai: string; misa: string; daftarMisa: string[]; excelBase: string;
}) {
  const [mode, setMode] = useState<Mode>(props.mode);
  return (
    <form method="GET" className="card filters" style={{ overflow: "visible" }}>
      <div className="f" style={{ flex: "1 1 200px" }}>
        <label htmlFor="mode">Filter berdasarkan</label>
        <select id="mode" name="mode" value={mode} onChange={(e) => setMode(e.target.value as Mode)}>
          <option value="semua">Semua (tanpa filter)</option>
          <option value="range">Rentang tanggal</option>
          <option value="misa">Misa</option>
        </select>
      </div>
      {mode === "range" && <RentangTanggal key={`${props.dari}|${props.sampai}`} dari={props.dari} sampai={props.sampai} />}
      {mode === "misa" && (
        <div className="f" style={{ flex: "2 1 300px" }}>
          <label htmlFor="misa">Misa</label>
          <select id="misa" name="misa" required defaultValue={props.misa}>
            <option value="" disabled>Pilih misa…</option>
            {props.daftarMisa.map((m) => <option key={m} value={m}>{m}</option>)}
          </select>
        </div>
      )}
      <div className="go" style={{ flex: "none" }}>
        <button type="submit">Tampilkan</button>
        <a className="btn sec" href="/admin/hasil?mode=semua">Reset</a>
        <a className="btn sec" href={props.excelBase}>Unduh Excel</a>
      </div>
    </form>
  );
}
