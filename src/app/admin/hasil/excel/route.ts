import ExcelJS from "exceljs";
import { requireBo } from "@/lib/auth";
import { filterLaporan, muatSesi, type LaporanSP } from "@/lib/laporan";
import { KATEGORI_LABEL, SECTIONS, STATUS_LABEL } from "@/lib/kolekte";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const RP = '"Rp"#,##0';
const NILAI = [100000, 75000, 50000, 20000, 10000, 5000, 2000, 1000, 500, 200, 100];
const label = (t: string) => SECTIONS.find((s) => s.tipe === t)?.label ?? t;

function sheet(wb: ExcelJS.Workbook, nama: string, kolom: { h: string; w: number; rp?: boolean }[]) {
  const ws = wb.addWorksheet(nama, { views: [{ state: "frozen", ySplit: 1 }] });
  ws.columns = kolom.map((k) => ({ header: k.h, width: k.w, style: k.rp ? { numFmt: RP } : {} }));
  const h = ws.getRow(1);
  h.font = { bold: true, color: { argb: "FFFFFFFF" } };
  h.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF17462B" } };
  return ws;
}

// Unduh Excel laporan (sesuai filter): Ringkasan Misa, Ringkasan Lingkungan, Detail per pecahan, Rekap Pecahan.
export async function GET(req: Request) {
  await requireBo();
  const sp = Object.fromEntries(new URL(req.url).searchParams) as LaporanSP;
  const f = filterLaporan(sp);
  const sessions = await muatSesi(f);
  sessions.sort((a, b) => a.tanggal.localeCompare(b.tanggal) || a.misa_nama.localeCompare(b.misa_nama) || String(a.lingkungan?.nama).localeCompare(String(b.lingkungan?.nama)));

  const wb = new ExcelJS.Workbook();
  wb.creator = "Kolekte";

  const kantong = SECTIONS.map((s) => ({ h: s.label, w: 16, rp: true }));
  const sub = (s: any, tipe: string) => Number((s.section ?? []).find((x: any) => x.tipe === tipe)?.subtotal ?? 0);

  // 1. Ringkasan per sesi
  const w1 = sheet(wb, "Ringkasan Sesi", [
    { h: "Tanggal", w: 12 }, { h: "Misa", w: 30 }, { h: "Kategori", w: 12 }, { h: "Lingkungan", w: 24 },
    ...kantong, { h: "Total", w: 16, rp: true }, { h: "Status", w: 18 }, { h: "Dibuat oleh", w: 22 },
  ]);
  for (const s of sessions)
    w1.addRow([s.tanggal, s.misa_nama, KATEGORI_LABEL[s.kategori] ?? "", s.lingkungan?.nama, ...SECTIONS.map((x) => sub(s, x.tipe)), Number(s.grand_total), STATUS_LABEL[s.status] ?? s.status, s.created_by_name]);
  if (sessions.length) {
    const r = w1.addRow(["Total", "", "", "", ...SECTIONS.map((x) => sessions.reduce((t, s) => t + sub(s, x.tipe), 0)), sessions.reduce((t, s) => t + Number(s.grand_total), 0)]);
    r.font = { bold: true };
  }

  // 2. Per lingkungan
  const perLing = new Map<string, number[]>();
  for (const s of sessions) {
    const k = s.lingkungan?.nama ?? "—";
    const a = perLing.get(k) ?? new Array(SECTIONS.length + 2).fill(0);
    SECTIONS.forEach((x, i) => (a[i] += sub(s, x.tipe)));
    a[SECTIONS.length] += Number(s.grand_total);
    a[SECTIONS.length + 1] += 1;
    perLing.set(k, a);
  }
  const w2 = sheet(wb, "Per Lingkungan", [{ h: "Lingkungan", w: 26 }, ...kantong, { h: "Total", w: 16, rp: true }, { h: "Sesi", w: 8 }]);
  for (const [k, a] of [...perLing.entries()].sort((x, y) => x[0].localeCompare(y[0]))) w2.addRow([k, ...a]);

  // 3. Detail per pecahan
  const w3 = sheet(wb, "Detail Pecahan", [
    { h: "Tanggal", w: 12 }, { h: "Misa", w: 30 }, { h: "Kategori", w: 12 }, { h: "Lingkungan", w: 24 }, { h: "Status", w: 18 },
    { h: "Kantong", w: 16 }, { h: "Pecahan", w: 14, rp: true }, { h: "Jumlah", w: 10 }, { h: "Nilai", w: 16, rp: true },
  ]);
  for (const s of sessions)
    for (const x of s.section ?? [])
      for (const l of [...(x.section_line ?? [])].sort((a: any, b: any) => b.nilai - a.nilai))
        w3.addRow([s.tanggal, s.misa_nama, KATEGORI_LABEL[s.kategori] ?? "", s.lingkungan?.nama, STATUS_LABEL[s.status] ?? s.status, label(x.tipe), l.nilai, l.qty, Number(l.nilai_baris)]);

  // 4. Rekap pecahan (semua sesi) per kantong
  const w4 = sheet(wb, "Rekap Pecahan", [{ h: "Pecahan", w: 14, rp: true }, ...SECTIONS.map((s) => ({ h: `${s.label} (lembar)`, w: 20 })), { h: "Total lembar", w: 14 }, { h: "Total nilai", w: 18, rp: true }]);
  const rek = new Map<number, Record<string, number>>();
  for (const s of sessions)
    for (const x of s.section ?? [])
      for (const l of x.section_line ?? []) {
        const m = rek.get(l.nilai) ?? {};
        m[x.tipe] = (m[x.tipe] ?? 0) + l.qty;
        rek.set(l.nilai, m);
      }
  const nilaiAda = [...new Set([...NILAI, ...rek.keys()])].sort((a, b) => b - a).filter((n) => rek.has(n));
  for (const n of nilaiAda) {
    const m = rek.get(n)!;
    const lembar = SECTIONS.map((s) => m[s.tipe] ?? 0);
    const tl = lembar.reduce((t, v) => t + v, 0);
    w4.addRow([n, ...lembar, tl, tl * n]);
  }

  const buf = await wb.xlsx.writeBuffer();
  const nama = `hasil-kolekte_${f.mode === "range" ? `${f.dari}_${f.sampai}` : f.mode === "misa" ? "misa" : "semua"}.xlsx`;
  return new Response(buf as ArrayBuffer, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${nama}"`,
      "Cache-Control": "no-store",
    },
  });
}
