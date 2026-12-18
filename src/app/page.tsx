import { requirePwa } from "@/lib/pwa-auth";
import { tentukanMisa } from "@/lib/misa";
import { hariDari, labelTanggal } from "@/lib/jadwal-misa";
import { KATEGORI_LABEL } from "@/lib/kolekte";
import { startSession } from "./actions";
import NameField from "@/components/NameField";
import Msg from "@/components/Msg";
import PilihTanggal from "@/components/PilihTanggal";

export const dynamic = "force-dynamic";

// Alur pembuat: (sudah masuk sebagai lingkungan) Nama → Lanjut.
// Tanggal bawaan hari ini dan bisa diganti; misa mengikuti tanggal (kalender liturgi).
// Pada hari Minggu, Minggu 1 / Minggu 2 bisa dipilih (hari ini: sudah terisi menurut jam).
export default async function Home({ searchParams }: { searchParams: Promise<{ e?: string; tanggal?: string }> }) {
  const me = await requirePwa();
  const sp = await searchParams;
  const { e } = sp;
  const { misa, hariIni, berikutnya: b } = await tentukanMisa(sp.tanggal);
  const lain = misa.tanggal !== hariIni;
  const minggu = hariDari(misa.tanggal) === 0 && !!misa.kategori;

  return (
    <main>
      <h1>Isi Kolekte</h1>
      <div className="muted" style={{ marginBottom: 12 }}>Masuk sebagai <strong>{me.nama}</strong></div>
      <Msg e={e} />
      {!misa.terjadwal && (
        <div className="card">
          <strong>{lain ? "Tanggal ini" : "Hari ini"} di luar jadwal misa.</strong>
          <div className="muted">Sementara tetap boleh diisi, dicatat sebagai misa pada tanggal tersebut.{b && <> Jadwal berikutnya: {b.kategori ? KATEGORI_LABEL[b.kategori] : "Jumat Pertama"} · {labelTanggal(b.tanggal)}, pukul {b.jam}.</>}</div>
        </div>
      )}
      <form action={startSession} className="card">
        <NameField label="Nama Anda (pembuat)" />

        <PilihTanggal key={misa.tanggal} nilai={misa.tanggal} hariIni={hariIni} />

        <label>Misa</label>
        <input value={misa.nama} readOnly />

        {minggu && (
          <>
            <label htmlFor="kategori">Minggu 1 / Minggu 2</label>
            <select id="kategori" key={misa.tanggal} name="kategori" required defaultValue={lain ? "" : misa.kategori!}>
              <option value="" disabled>Pilih misa pagi…</option>
              <option value="MINGGU_1">Minggu 1 · 07:00</option>
              <option value="MINGGU_2">Minggu 2 · 09:00</option>
            </select>
          </>
        )}
        {!minggu && misa.kategori && (
          <>
            <label>Sabtu Sore / Minggu 1 / Minggu 2</label>
            <input value={`${KATEGORI_LABEL[misa.kategori]} · ${misa.jam}`} readOnly />
          </>
        )}
        {misa.terjadwal && !misa.kategori && (<><label>Jam</label><input value={misa.jam} readOnly /></>)}

        <div className="actions"><button type="submit">Lanjut</button></div>
      </form>
      <p className="muted">Data dengan tanggal dan misa yang sama akan dilanjutkan, bukan dibuat ulang.</p>
    </main>
  );
}
