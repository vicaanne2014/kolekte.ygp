import { db } from "@/lib/admin";
import { requireBo } from "@/lib/auth";
import { daftarNamaMisa, tentukanMisa } from "@/lib/misa";
import Link from "next/link";
import { labelTanggal } from "@/lib/jadwal-misa";
import { filterLaporan, muatSesi, normalisasiMisa, type LaporanSP } from "@/lib/laporan";
import { KATEGORI_LABEL, KATEGORI_MISA, SECTIONS, STATUS_LABEL, rp } from "@/lib/kolekte";
import FilterHasil from "@/components/FilterHasil";

export const dynamic = "force-dynamic";

type Sum = { sesi: number; total: number; kantong: Record<string, number> };
const kosong = (): Sum => ({ sesi: 0, total: 0, kantong: Object.fromEntries(SECTIONS.map((s) => [s.tipe, 0])) });

// Hasil Akhir = laporan lintas lingkungan. Bawaan: tanggal + misa yang terdeteksi hari ini; bisa diganti ke rentang
// tanggal / misa lain / lingkungan, lalu diunduh sebagai Excel (detail per pecahan).
export default async function HasilAkhir({ searchParams }: { searchParams: Promise<LaporanSP> }) {
  await requireBo();
  const sp = await searchParams;
  const { misa: auto } = await tentukanMisa();
  const f = filterLaporan(sp, auto.nama);
  const daftarMisa0 = await daftarNamaMisa();
  // Satu entri per nama (tanpa membedakan huruf besar/kecil)
  const unik = new Map<string, string>();
  for (const n of [auto.nama, ...daftarMisa0]) if (!unik.has(normalisasiMisa(n))) unik.set(normalisasiMisa(n), n);
  const daftarMisa = [...unik.values()];
  const sessions = await muatSesi(f);

  // Bantuan saat filter Misa tidak menemukan apa pun: tampilkan nama misa yang benar-benar tersimpan.
  let tersimpan: { total: number; nama: string[] } | null = null;
  if (f.mode === "misa" && sessions.length === 0) {
    const semuaSesi = await muatSesi({ ...f, mode: "semua" });
    tersimpan = { total: semuaSesi.length, nama: [...new Set(semuaSesi.map((r) => String(r.misa_nama)))] };
  }

  const tambah = (m: Sum, s: any) => {
    m.sesi++;
    m.total += Number(s.grand_total);
    for (const x of s.section ?? []) m.kantong[x.tipe] = (m.kantong[x.tipe] ?? 0) + Number(x.subtotal);
  };
  const perMisa = new Map<string, { tanggal: string; misa: string; sum: Sum }>();
  const perLing = new Map<string, { nama: string; urutan: number; sum: Sum }>();
  const semua = kosong();
  for (const s of sessions) {
    const km = `${s.tanggal}|${s.misa_nama}`;
    if (!perMisa.has(km)) perMisa.set(km, { tanggal: s.tanggal, misa: s.misa_nama, sum: kosong() });
    tambah(perMisa.get(km)!.sum, s);
    const kl = s.lingkungan?.nama ?? "—";
    if (!perLing.has(kl)) perLing.set(kl, { nama: kl, urutan: s.lingkungan?.urutan ?? 0, sum: kosong() });
    tambah(perLing.get(kl)!.sum, s);
    tambah(semua, s);
  }
  const barisMisa = [...perMisa.values()].sort((a, b) => b.tanggal.localeCompare(a.tanggal) || a.misa.localeCompare(b.misa));
  const barisLing = [...perLing.values()].sort((a, b) => a.urutan - b.urutan || a.nama.localeCompare(b.nama));

  const Kepala = ({ first, akhir = "Sesi" }: { first: React.ReactNode; akhir?: string }) => (
    <tr>
      {first}
      {SECTIONS.map((s) => <th key={s.tipe} className="num">{s.label.replace("Kantong ", "")}</th>)}
      <th className="num">Total</th>
      <th className="num">{akhir}</th>
    </tr>
  );
  const Sel = ({ sum }: { sum: Sum }) => (
    <>
      {SECTIONS.map((s) => <td key={s.tipe} className="num">{rp(sum.kantong[s.tipe] ?? 0)}</td>)}
      <td className="num total">{rp(sum.total)}</td>
      <td className="num">{sum.sesi}</td>
    </>
  );

  return (
    <main className="wide">
      <div className="toolbar"><h1>Hasil Akhir</h1></div>

      <FilterHasil
        mode={f.mode} dari={f.dari} sampai={f.sampai} misa={f.misa} daftarMisa={daftarMisa}
        excelBase={`/admin/hasil/excel?${new URLSearchParams({ mode: f.mode, dari: f.dari, sampai: f.sampai, misa: f.misa }).toString()}`}
      />

      <p className="muted">
        {f.mode === "semua" && "Semua data (tanpa filter)"}
        {f.mode === "range" && `${labelTanggal(f.dari)} s/d ${labelTanggal(f.sampai)}`}
        {f.mode === "misa" && `Misa: ${f.misa}`}
      </p>

      {sessions.length === 0 ? (
        <>
          <p className="muted">Tidak ada data untuk filter ini.</p>
          {tersimpan && (
            <p className="muted">
              Sesi di database: {tersimpan.total}. Nama misa tersimpan: {tersimpan.nama.length ? tersimpan.nama.map((n) => JSON.stringify(n)).join(", ") : "—"}.
              Dicari: {JSON.stringify(f.misa)}.
            </p>
          )}
        </>
      ) : (
        <>
          <div className="card">
            <div className="row total" style={{ fontSize: "1.2rem" }}><span>Total kolekte</span><span>{rp(semua.total)}</span></div>
            <div className="muted">{semua.sesi} sesi dari {barisMisa.length} misa.</div>
          </div>

          <h2>Per Sesi</h2>
          <div className="card" style={{ overflowX: "auto" }}>
            <table>
              <thead><Kepala first={<><th>Tanggal</th><th>Misa</th><th>Lingkungan</th><th>Kategori</th></>} akhir="Status" /></thead>
              <tbody>
                {[...sessions]
                  .sort((a, b) => b.tanggal.localeCompare(a.tanggal) || String(a.misa_nama).localeCompare(String(b.misa_nama)) ||
                    (a.lingkungan?.urutan ?? 0) - (b.lingkungan?.urutan ?? 0) ||
                    KATEGORI_MISA.findIndex((k) => k.v === a.kategori) - KATEGORI_MISA.findIndex((k) => k.v === b.kategori))
                  .map((s) => (
                    <tr key={s.id}>
                      <td>{s.tanggal}</td><td>{s.misa_nama}</td>
                      <td><Link href={`/admin/${s.id}`}>{s.lingkungan?.nama}</Link></td>
                      <td>{KATEGORI_LABEL[s.kategori] ?? "—"}</td>
                      {SECTIONS.map((x) => <td key={x.tipe} className="num">{rp(Number((s.section ?? []).find((y: any) => y.tipe === x.tipe)?.subtotal ?? 0))}</td>)}
                      <td className="num total">{rp(Number(s.grand_total))}</td>
                      <td className="num"><span className={`badge ${s.status}`}>{STATUS_LABEL[s.status]}</span></td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>

          {barisMisa.length > 1 && <h2>Per Misa</h2>}
          {barisMisa.length > 1 && <div className="card" style={{ overflowX: "auto" }}>
            <table>
              <thead><Kepala first={<><th>Tanggal</th><th>Misa</th></>} /></thead>
              <tbody>
                {barisMisa.map((r) => (
                  <tr key={`${r.tanggal}|${r.misa}`}><td>{r.tanggal}</td><td>{r.misa}</td><Sel sum={r.sum} /></tr>
                ))}
                <tr className="total"><td colSpan={2}>Total</td><Sel sum={semua} /></tr>
              </tbody>
            </table>
          </div>}

          <h2>Per Lingkungan</h2>
          <div className="card" style={{ overflowX: "auto" }}>
            <table>
              <thead><Kepala first={<th>Lingkungan</th>} /></thead>
              <tbody>
                {barisLing.map((r) => (
                  <tr key={r.nama}><td>{r.nama}</td><Sel sum={r.sum} /></tr>
                ))}
                <tr className="total"><td>Total</td><Sel sum={semua} /></tr>
              </tbody>
            </table>
          </div>
        </>
      )}
    </main>
  );
}
