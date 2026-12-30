import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#071638" }}>
        <svg width="150" height="150" viewBox="0 0 512 512" fill="none">
          <path d="M72 104C72 86.327 86.327 72 104 72H151L256 178L361 72H408C425.673 72 440 86.327 440 104V440H354V250L256 334L158 250V440H72V104Z" fill="#F8FAFC" />
          <path d="M158 440L256 350L354 440H158Z" fill="#1649F5" />
        </svg>
      </div>
    ),
    size,
  );
}
