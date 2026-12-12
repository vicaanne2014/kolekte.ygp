"use client";

import { useState } from "react";
import { DayPicker, type DateRange } from "react-day-picker";
import { id as localeId } from "react-day-picker/locale";
import "react-day-picker/style.css";

type Mode = "semua" | "range" | "misa";

const dt = (t: string) => { const [y, m, d] = t.split("-").map(Number); return new Date(y, m - 1, d); };
const iso = (d?: Date) => (d ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}` : "");
const fmt = (d?: Date) => (d ? d.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" }) : "…");
const tampil = (r?: DateRange) => `${fmt(r?.from)} – ${fmt(r?.to ?? r?.from)}`;

// Filter Hasil Akhir: pilih satu cara saja — Rentang tanggal, atau Misa. "Semua" = tanpa filter.
export default function FilterHasil(props: {
  mode: Mode; dari: string; sampai: string; misa: string; daftarMisa: string[]; excelBase: string;
}) {
  const [mode, setMode] = useState<Mode>(props.mode);
  const [buka, setBuka] = useState(false);
  const [range, setRange] = useState<DateRange | undefined>({ from: dt(props.dari), to: dt(props.sampai) });
  return (
    <form method="GET" className="card filters" style={{ overflow: "visible" }}>
      <div className="f">
        <label htmlFor="mode">Filter berdasarkan</label>
        <select id="mode" name="mode" value={mode} onChange={(e) => setMode(e.target.value as Mode)}>
          <option value="semua">Semua (tanpa filter)</option>
          <option value="range">Rentang tanggal</option>
          <option value="misa">Misa</option>
        </select>
      </div>
      {mode === "range" && (
        <div className="f" style={{ position: "relative" }}>
          <label>Rentang tanggal</label>
          <button type="button" className="sec" style={{ width: "100%", textAlign: "left" }} onClick={() => setBuka((b) => !b)}>
            {tampil(range)}
          </button>
          <input type="hidden" name="dari" value={iso(range?.from) || props.dari} />
          <input type="hidden" name="sampai" value={iso(range?.to ?? range?.from) || props.sampai} />
          {buka && (
            <div style={{ position: "absolute", zIndex: 20, top: "100%", left: 0, background: "#fff", border: "1px solid var(--line)", borderRadius: 12, padding: 8, boxShadow: "0 8px 24px rgba(0,0,0,.15)" }}>
              <DayPicker
                mode="range"
                locale={localeId}
                selected={range}
                onSelect={(r) => { setRange(r); if (r?.from && r?.to) setBuka(false); }}
                defaultMonth={range?.from}
                numberOfMonths={1}
              />
            </div>
          )}
        </div>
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
