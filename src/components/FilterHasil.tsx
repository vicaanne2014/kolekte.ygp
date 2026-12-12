"use client";

import { useState } from "react";
import { DayPicker, type DateRange } from "react-day-picker";
import { id as localeId } from "react-day-picker/locale";
import "react-day-picker/style.css";

type Mode = "semua" | "range" | "misa";

const dt = (t: string) => { const [y, m, d] = t.split("-").map(Number); return new Date(y, m - 1, d); };
const iso = (d?: Date) => (d ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}` : "");
const fmt = (d?: Date) => (d ? d.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" }) : "…");
const PRESET: { l: string; r: () => DateRange }[] = [
  { l: "Hari ini", r: () => { const n = new Date(); return { from: n, to: n }; } },
  { l: "7 hari terakhir", r: () => { const n = new Date(); const a = new Date(n); a.setDate(n.getDate() - 6); return { from: a, to: n }; } },
  { l: "30 hari terakhir", r: () => { const n = new Date(); const a = new Date(n); a.setDate(n.getDate() - 29); return { from: a, to: n }; } },
  { l: "Bulan ini", r: () => { const n = new Date(); return { from: new Date(n.getFullYear(), n.getMonth(), 1), to: n }; } },
  { l: "Bulan lalu", r: () => { const n = new Date(); return { from: new Date(n.getFullYear(), n.getMonth() - 1, 1), to: new Date(n.getFullYear(), n.getMonth(), 0) }; } },
];

// Warna kalender mengikuti tema aplikasi (hijau).
const TEMA = {
  "--rdp-accent-color": "#1f7a3d",
  "--rdp-accent-background-color": "#dff3e5",
  "--rdp-range_middle-background-color": "#e7f4ea",
  "--rdp-range_middle-color": "#17462b",
  "--rdp-range_start-date-background-color": "#1f7a3d",
  "--rdp-range_end-date-background-color": "#1f7a3d",
  "--rdp-range_start-color": "#fff",
  "--rdp-range_end-color": "#fff",
  "--rdp-today-color": "#1f7a3d",
  "--rdp-day-height": "38px",
  "--rdp-day-width": "38px",
  "--rdp-day_button-height": "36px",
  "--rdp-day_button-width": "36px",
  "--rdp-nav_button-height": "2.25rem",
  "--rdp-nav_button-width": "2.25rem",
} as React.CSSProperties;

const tampil = (r?: DateRange) => `${fmt(r?.from)} – ${fmt(r?.to ?? r?.from)}`;

// Filter Hasil Akhir: pilih satu cara saja — Rentang tanggal, atau Misa. "Semua" = tanpa filter.
export default function FilterHasil(props: {
  mode: Mode; dari: string; sampai: string; misa: string; daftarMisa: string[]; excelBase: string;
}) {
  const [mode, setMode] = useState<Mode>(props.mode);
  const [buka, setBuka] = useState(false);
  const [langkah, setLangkah] = useState<0 | 1>(0); // 0 = klik berikutnya jadi tanggal awal, 1 = jadi tanggal akhir
  const bukaKalender = () => { setLangkah(0); setBuka((b) => !b); };
  // Klik pertama = tanggal awal, klik kedua = tanggal akhir (bila lebih awal dari tanggal awal, keduanya ditukar).
  const pilihHari = (hari: Date) => {
    if (langkah === 0) { setRange({ from: hari, to: undefined }); setLangkah(1); return; }
    const awal = range?.from ?? hari;
    setRange(hari < awal ? { from: hari, to: awal } : { from: awal, to: hari });
    setLangkah(0);
    setBuka(false);
  };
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
          <button type="button" className="sec" style={{ width: "100%", textAlign: "left" }} onClick={bukaKalender}>
            {tampil(range)}
          </button>
          <input type="hidden" name="dari" value={iso(range?.from) || props.dari} />
          <input type="hidden" name="sampai" value={iso(range?.to ?? range?.from) || props.sampai} />
          {buka && (
            <>
              <div onClick={() => setBuka(false)} style={{ position: "fixed", inset: 0, zIndex: 19 }} />
              <div style={{ position: "absolute", zIndex: 20, top: "100%", left: 0, marginTop: 6, background: "#fff", border: "1px solid var(--line)", borderRadius: 12, padding: 12, boxShadow: "0 10px 28px rgba(0,0,0,.18)", width: "max-content", maxWidth: "calc(100vw - 24px)" }}>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 8 }}>
                  {PRESET.map((p) => (
                    <button key={p.l} type="button" className="sec" style={{ padding: "6px 10px", fontSize: ".85rem", borderRadius: 999 }}
                      onClick={() => { setRange(p.r()); setBuka(false); }}>{p.l}</button>
                  ))}
                </div>
                <DayPicker
                  mode="range"
                  locale={localeId}
                  style={TEMA}
                  selected={range}
                  onSelect={() => {}}
                  onDayClick={pilihHari}
                  defaultMonth={range?.from}
                  numberOfMonths={1}
                  weekStartsOn={1}
                />
                <div className="muted" style={{ marginTop: 6 }}>{langkah === 0 ? "Klik tanggal awal." : "Sekarang klik tanggal akhir."} Satu hari saja: klik tanggal yang sama dua kali.</div>
              </div>
            </>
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
