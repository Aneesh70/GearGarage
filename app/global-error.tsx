"use client"

// Last-resort error screen used when the root layout itself fails. It cannot rely on the
// app's components or stylesheet, so it uses plain inline styles that match the theme.
export default function GlobalError({ retry }: { error: Error & { digest?: string }; retry: () => void }) {
  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: "1rem",
          background: "#0e0f11",
          color: "#f4f5f6",
          fontFamily: "system-ui, sans-serif",
          textAlign: "center",
          padding: "1rem",
        }}
      >
        <h1 style={{ fontSize: "1.5rem", margin: 0 }}>Something went wrong</h1>
        <p style={{ color: "#a3a9b1", margin: 0 }}>Please try again.</p>
        <button
          onClick={() => retry()}
          style={{
            minHeight: 44,
            padding: "0 1rem",
            border: 0,
            borderRadius: 8,
            background: "#ff6a00",
            color: "#0e0f11",
            fontWeight: 600,
            cursor: "pointer",
          }}
        >
          Try again
        </button>
      </body>
    </html>
  )
}
