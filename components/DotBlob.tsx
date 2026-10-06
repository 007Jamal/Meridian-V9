export default function DotBlob({
  size = 240,
  color = "#3d6fd1",
  className = "",
  style = {},
}: {
  size?: number;
  color?: string;
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute ${className}`}
      style={{
        width: size,
        height: size,
        opacity: 0.5,
        backgroundImage: `radial-gradient(circle, ${color} 1.6px, transparent 1.8px)`,
        backgroundSize: `${Math.max(9, size / 18)}px ${Math.max(9, size / 18)}px`,
        maskImage: "radial-gradient(ellipse 48% 46% at 50% 50%, black 0%, transparent 74%)",
        WebkitMaskImage: "radial-gradient(ellipse 48% 46% at 50% 50%, black 0%, transparent 74%)",
        ...style,
      }}
    />
  );
}
