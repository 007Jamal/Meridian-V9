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
          flexDirection: "column",
          justifyContent: "center",
          padding: "72px",
          background: "linear-gradient(135deg, #eaf3fc 0%, #ffffff 55%, #cfe3fa 100%)",
          color: "#142b4f",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "22px" }}>
          <div
            style={{
              width: "76px",
              height: "76px",
              borderRadius: "22px",
              background: "linear-gradient(135deg, #3d6fd1, #142b4f)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "white",
              fontSize: "42px",
              fontWeight: 700,
            }}
          >
            M
          </div>
          <div style={{ fontSize: "34px", fontWeight: 700 }}>Meridian Solutions</div>
        </div>
        <div style={{ marginTop: "52px", fontSize: "64px", lineHeight: 1.05, fontWeight: 700, maxWidth: "980px" }}>
          Custom software & digital solutions
        </div>
        <div style={{ marginTop: "28px", fontSize: "28px", color: "#647085", maxWidth: "900px" }}>
          We turn ideas into working solutions — fast.
        </div>
      </div>
    ),
    { ...size }
  );
}
