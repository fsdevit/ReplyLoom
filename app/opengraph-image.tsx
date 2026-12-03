import { ImageResponse } from "next/og";

export const alt = "ReplyMosaic — Every review answered. In your voice.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          alignItems: "center",
          background: "#1f2937",
          color: "#fff",
          display: "flex",
          height: "100%",
          justifyContent: "space-between",
          padding: "72px",
          width: "100%",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", maxWidth: "790px" }}>
          <div style={{ alignItems: "center", color: "#fbbf24", display: "flex", fontSize: 28, fontWeight: 700, gap: 16 }}>
            <span style={{ alignItems: "center", background: "#f59e0b", borderRadius: 16, color: "#1f2937", display: "flex", height: 54, justifyContent: "center", width: 54 }}>RM</span>
            ReplyMosaic
          </div>
          <div style={{ display: "flex", flexDirection: "column", fontSize: 68, fontWeight: 700, letterSpacing: "-2px", lineHeight: 1.05, marginTop: 46 }}>
            Every review answered.
            <br />
            In your voice.
          </div>
          <div style={{ color: "#cbd5e1", fontSize: 26, marginTop: 28 }}>Thoughtful replies for local businesses.</div>
        </div>
        <div style={{ alignItems: "center", background: "#111a2e", border: "2px solid #334155", borderRadius: 28, display: "flex", flexDirection: "column", padding: 30, width: 250 }}>
          <div style={{ color: "#fbbf24", fontSize: 22 }}>*****</div>
          <div style={{ background: "#1f2937", borderRadius: 14, color: "#e6edf7", fontSize: 20, lineHeight: 1.4, marginTop: 18, padding: 20 }}>Warm welcome and a lovely evening.</div>
          <div style={{ background: "#f59e0b", borderRadius: 99, height: 12, marginTop: 24, width: 100 }} />
        </div>
      </div>
    ),
    { ...size },
  );
}
