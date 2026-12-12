"use client";

import { useRouter } from "next/navigation";

// Tautan "Edit dulu": membawa nama pereview yang sedang diisi di halaman Review.
export default function EditLink({ id }: { id: string }) {
  const router = useRouter();
  return (
    <a
      href={`/review/edit/${id}`}
      className="btn sec"
      onClick={(e) => {
        e.preventDefault();
        const nama = (document.getElementById("nama") as HTMLInputElement | null)?.value.trim() ?? "";
        if (nama.length < 2) { alert("Isi nama Anda (pereview) dulu."); document.getElementById("nama")?.focus(); return; }
        router.push(`/review/edit/${id}?nama=${encodeURIComponent(nama)}`);
      }}
    >
      Edit dulu
    </a>
  );
}
