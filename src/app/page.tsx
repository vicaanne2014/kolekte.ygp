import { db } from "@/lib/admin";
import { requirePwa } from "@/lib/pwa-auth";
import { ambilMisa } from "@/lib/misa";
import { startSession } from "./actions";
import NameField from "@/components/NameField";
import MisaFields, { type Saran } from "@/components/MisaFields";
import Msg from "@/components/Msg";
import { deteksiMisa, labelTanggal, BULAN, bulanDari } from "@/lib/jadwal-misa";
import { liturgiPada, cocok } from "@/lib/liturgi";
import { KATEGORI_LABEL } from "@/lib/kolekte";

export const dynamic = "force-dynamic";

// Alur pembuat: (sudah masuk sebagai lingkungan) Nama → Tanggal → Misa (master) → Sabtu Sore/Minggu 1/Minggu 2 (kecuali Jumat Pertama).
export default async function Home({ searchParams }: { searchParams: Promise<{ e?: string }> }) {
  const me = await requirePwa();
  const { e } = await searchParams;
  const misas = await ambilMisa({ aktif: true });
  const d = await deteksiMisa();
  const today = d.tanggal;

  // Deteksi otomatis: hari/jam sekarang + kalender liturgi (imankatolik.or.id, cadangan romcal).
  let saran: Saran | null = null;
  let judul = "";
  let detail = "";
  const s = d.sekarang;
  if (s) {
    const lit = s.jenis === "MINGGU" ? await liturgiPada(s.liturgiTanggal) : null;
    const nama = s.jenis === "JUMAT_PERTAMA" ? `Jumat Pertama bulan ${BULAN[bulanDari(s.tanggal)]}` : (lit?.nama ?? "");
    if (nama) {
      const ada = misas.find((m) => m.jenis === s.jenis && cocok(m.nama, nama));
      saran = { misaId: ada?.id ?? "", kategori: s.kategori, baru: ada ? null : { nama: nama.replace(/^Hari\s+/, ""), jenis: s.jenis } };
    }
    judul = s.jenis === "JUMAT_PERTAMA" ? "Jumat Pertama" : `${KATEGORI_LABEL[s.kategori!]} · pukul ${s.jam}`;
    detail = `${labelTanggal(s.tanggal)} · ${s.jenis === "JUMAT_PERTAMA" ? `pukul ${s.jam}` : (lit?.nama ?? "kalender liturgi tidak terjangkau, pilih misa manual")}`;
  }
  const b = d.berikutnya;

  return (
    <main>
      <h1>Isi Kolekte</h1>
      <div className="muted" style={{ marginBottom: 12 }}>Masuk sebagai <strong>{me.nama}</strong></div>
      <Msg e={e} />
      {s ? (
        <div className="card" style={{ borderColor: "var(--accent)", background: "#eef7f0" }}>
          <div className="muted">Terdeteksi sekarang</div>
          <strong>{judul}</strong>
          <div className="muted">{detail}</div>
          <div className="muted" style={{ marginTop: 4 }}>Sudah terisi otomatis di bawah — ubah bila tidak sesuai.</div>
        </div>
      ) : b && (
        <div className="card">
          <div className="muted">Hari ini tidak ada jadwal misa. Berikutnya:</div>
          <strong>{b.kategori ? KATEGORI_LABEL[b.kategori] : "Jumat Pertama"} · {labelTanggal(b.tanggal)}, pukul {b.jam}</strong>
        </div>
      )}
      <form action={startSession} className="card">
        <NameField label="Nama Anda (pembuat)" />

        <label htmlFor="tanggal">Tanggal</label>
        <input id="tanggal" name="tanggal" type="date" required defaultValue={today} />

        <MisaFields misas={misas} saran={saran} />

        <div className="actions"><button type="submit">Lanjut</button></div>
      </form>
      <p className="muted">Data dengan tanggal dan misa yang sama akan dilanjutkan, bukan dibuat ulang.</p>
    </main>
  );
}
