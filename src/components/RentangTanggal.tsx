"use client";

import { useState } from "react";
import { DayPicker, type DateRange } from "react-day-picker";
import { id as localeId } from "react-day-picker/locale";
import "react-day-picker/style.css";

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
  "--rdp-day-height": "44px",
  "--rdp-day-width": "44px",
  "--rdp-day_button-height": "42px",
  "--rdp-day_button-width": "42px",
  "--rdp-nav_button-height": "2.25rem",
  "--rdp-nav_button-width": "2.25rem",
} as React.CSSProperties;

const tampil = (r?: DateRange) => `${fmt(r?.from)} – ${fmt(r?.to ?? r?.from)}`;

// Pemilih rentang tanggal (dipakai Hasil Akhir dan Sesi Kolekte). Klik 1 = tanggal awal, klik 2 = tanggal akhir.
// Mengirim isian tersembunyi `dari` dan `sampai` (kosong bila "Semua tanggal", hanya jika boleh kosong).
export default function RentangTanggal(props: { dari: string; sampai: string; bolehKosong?: boolean; label?: string; tetap?: boolean }) {
  const [range, setRange] = useState<DateRange | undefined>(props.dari ? { from: dt(props.dari), to: dt(props.sampai || props.dari) } : undefined);
  const [buka, setBuka] = useState(false);
  const [langkah, setLangkah] = useState<0 | 1>(0); // 0 = klik berikutnya jadi tanggal awal, 1 = jadi tanggal akhir
  const pilihHari = (hari: Date) => {
    if (langkah === 0) { setRange({ from: hari, to: undefined }); setLangkah(1); return; }
    const awal = range?.from ?? hari;
    setRange(hari < awal ? { from: hari, to: awal } : { from: awal, to: hari });
    setLangkah(0);
    setBuka(false);
  };
  const ada = !!range?.from;
  return (
    <div className="f" style={{ position: "relative", flex: props.tetap ? "0 0 300px" : "1 1 280px" }}>
      <label>{props.label ?? "Rentang tanggal"}</label>
      <button
        type="button"
        onClick={() => { setLangkah(0); setBuka((b) => !b); }}
        style={{
          width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8,
          padding: "9px 10px", fontSize: "1rem", fontWeight: 400, whiteSpace: "nowrap", textAlign: "left",
          background: "#fff", color: "var(--fg)", border: "1px solid var(--line)", borderRadius: 8,
        }}
      >
        <span>{ada ? tampil(range) : "Semua tanggal"}</span>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 10h18" />
        </svg>
      </button>
      <input type="hidden" name="dari" value={iso(range?.from)} />
      <input type="hidden" name="sampai" value={iso(range?.to ?? range?.from)} />
      {buka && (
        <>
          <div onClick={() => setBuka(false)} style={{ position: "fixed", inset: 0, zIndex: 19 }} />
          <div style={{ position: "absolute", zIndex: 20, top: "100%", left: 0, marginTop: 6, background: "#fff", border: "1px solid var(--line)", borderRadius: 12, padding: 12, boxShadow: "0 10px 28px rgba(0,0,0,.18)", boxSizing: "border-box", width: 344, maxWidth: "calc(100vw - 24px)" }}>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 10 }}>
              {PRESET.map((p) => (
                <button key={p.l} type="button" className="sec" style={{ padding: "5px 10px", fontSize: ".82rem", borderRadius: 999 }}
                  onClick={() => { setRange(p.r()); setBuka(false); }}>{p.l}</button>
              ))}
              {props.bolehKosong && (
                <button type="button" className="sec" style={{ padding: "5px 10px", fontSize: ".82rem", borderRadius: 999 }}
                  onClick={() => { setRange(undefined); setBuka(false); }}>Semua tanggal</button>
              )}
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
          </div>
        </>
      )}
    </div>
  );
}
