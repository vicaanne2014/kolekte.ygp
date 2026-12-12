"use client";

import ErrorView from "@/components/ErrorView";

export default function GlobalError(props: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="id">
      <body style={{ fontFamily: "system-ui, sans-serif", padding: 16 }}>
        <ErrorView {...props} />
      </body>
    </html>
  );
}
