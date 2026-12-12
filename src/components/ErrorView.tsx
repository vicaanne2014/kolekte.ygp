"use client";

import { useEffect } from "react";

// Galat di sisi klien setelah deploy baru biasanya karena berkas JavaScript lama sudah tidak ada.
// Muat ulang otomatis satu kali; bila tetap galat, tampilkan pesan dan tombol muat ulang.
export default function ErrorView({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    try {
      const k = "kolekte_reload";
      const last = Number(sessionStorage.getItem(k) ?? 0);
      if (Date.now() - last > 15000) {
        sessionStorage.setItem(k, String(Date.now()));
        window.location.reload();
      }
    } catch {}
    console.error(error);
  }, [error]);

  return (
    <main>
      <div className="card">
        <strong>Halaman gagal dimuat.</strong>
        <p className="muted">Coba muat ulang. Jika tetap gagal, hubungi admin{error.digest ? ` (kode ${error.digest})` : ""}.</p>
        <div className="actions">
          <button type="button" onClick={() => { reset(); window.location.reload(); }}>Muat ulang</button>
        </div>
      </div>
    </main>
  );
}
