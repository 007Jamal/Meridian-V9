import { ImageResponse } from "next/og";

export const alt = "Meridian Solutions — Custom software and digital solutions";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "row",
          alignItems: "center",
          gap: "72px",
          padding: "76px",
          background: "#F5F7FB",
          color: "#071638",
          fontFamily: "sans-serif",
        }}
      >
        <svg width="230" height="230" viewBox="0 0 512 512" fill="none">
          <path d="M72 104C72 86.327 86.327 72 104 72H151L256 178L361 72H408C425.673 72 440 86.327 440 104V440H354V250L256 334L158 250V440H72V104Z" fill="#071638" />
          <path d="M158 440L256 350L354 440H158Z" fill="#1649F5" />
        </svg>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", maxWidth: "790px" }}>
          <div style={{ display: "flex", flexDirection: "column", lineHeight: 1 }}>
            <div style={{ fontSize: "62px", fontWeight: 650, letterSpacing: "-3px" }}>Meridian</div>
            <div style={{ marginTop: "12px", fontSize: "22px", fontWeight: 600, letterSpacing: "9px", color: "#53647F" }}>SOLUTIONS</div>
          </div>
          <div style={{ marginTop: "66px", fontSize: "56px", lineHeight: 1.06, fontWeight: 700, maxWidth: "790px" }}>
            Custom software &amp; digital solutions
          </div>
          <div style={{ marginTop: "24px", fontSize: "24px", lineHeight: 1.45, color: "#647085", maxWidth: "720px" }}>
            We turn ideas into working solutions — fast.
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}
