import { requirePwa } from "@/lib/pwa-auth";
import { tentukanMisa } from "@/lib/misa";
import { labelTanggal } from "@/lib/jadwal-misa";
import { KATEGORI_LABEL } from "@/lib/kolekte";
import { startSession } from "./actions";
import NameField from "@/components/NameField";
import Msg from "@/components/Msg";

export const dynamic = "force-dynamic";

// Alur pembuat: (sudah masuk sebagai lingkungan) Nama → Lanjut.
// Tanggal, misa, dan Sabtu Sore/Minggu 1/Minggu 2 ditentukan otomatis (hari, jam, kalender liturgi) dan hanya dibaca.
export default async function Home({ searchParams }: { searchParams: Promise<{ e?: string }> }) {
  const me = await requirePwa();
  const { e } = await searchParams;
  const { misa, berikutnya: b } = await tentukanMisa();

  return (
    <main>
      <h1>Isi Kolekte</h1>
      <div className="muted" style={{ marginBottom: 12 }}>Masuk sebagai <strong>{me.nama}</strong></div>
      <Msg e={e} />
      {misa ? (
        <form action={startSession} className="card">
          <NameField label="Nama Anda (pembuat)" />

          <label>Tanggal</label>
          <input value={labelTanggal(misa.tanggal)} readOnly />

          <label>Misa</label>
          <input value={misa.nama || "Kalender liturgi tidak terjangkau"} readOnly />

          {misa.kategori && (
            <>
              <label>Sabtu Sore / Minggu 1 / Minggu 2</label>
              <input value={`${KATEGORI_LABEL[misa.kategori]} · ${misa.jam}`} readOnly />
            </>
          )}
          {!misa.kategori && (<><label>Jam</label><input value={misa.jam} readOnly /></>)}

          <div className="actions"><button type="submit" disabled={!misa.liturgiTersedia}>Lanjut</button></div>
        </form>
      ) : (
        <div className="card">
          <strong>Hari ini tidak ada jadwal misa.</strong>
          {b && <div className="muted">Berikutnya: {b.kategori ? KATEGORI_LABEL[b.kategori] : "Jumat Pertama"} · {labelTanggal(b.tanggal)}, pukul {b.jam}</div>}
        </div>
      )}
      <p className="muted">Data dengan tanggal dan misa yang sama akan dilanjutkan, bukan dibuat ulang.</p>
    </main>
  );
}
