"use client";

import { useState } from "react";

type Mode = "semua" | "range" | "misa";

// Filter Hasil Akhir: pilih satu cara saja — Rentang tanggal, atau Misa. "Semua" = tanpa filter.
export default function FilterHasil(props: {
  mode: Mode; dari: string; sampai: string; misa: string; daftarMisa: string[]; excelBase: string;
}) {
  const [mode, setMode] = useState<Mode>(props.mode);
  return (
    <form method="GET" className="card filters">
      <div className="f">
        <label htmlFor="mode">Filter berdasarkan</label>
        <select id="mode" name="mode" value={mode} onChange={(e) => setMode(e.target.value as Mode)}>
          <option value="semua">Semua (tanpa filter)</option>
          <option value="range">Rentang tanggal</option>
          <option value="misa">Misa</option>
        </select>
      </div>
      {mode === "range" && (
        <>
          <div className="f">
            <label htmlFor="dari">Dari tanggal</label>
            <input id="dari" name="dari" type="date" required defaultValue={props.dari} />
          </div>
          <div className="f">
            <label htmlFor="sampai">Sampai tanggal</label>
            <input id="sampai" name="sampai" type="date" required defaultValue={props.sampai} />
          </div>
        </>
      )}
      {mode === "misa" && (
        <div className="f wide">
          <label htmlFor="misa">Misa</label>
          <select id="misa" name="misa" required defaultValue={props.misa}>
            <option value="" disabled>Pilih misa…</option>
            {props.daftarMisa.map((m) => <option key={m} value={m}>{m}</option>)}
          </select>
        </div>
      )}
      <div className="f"><button type="submit">Tampilkan</button></div>
      <div className="f"><a className="btn sec" href={props.excelBase}>Unduh Excel</a></div>
    </form>
  );
}
