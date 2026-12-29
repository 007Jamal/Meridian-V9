type MeridianMarkProps = {
  size?: number;
  className?: string;
};

/** Meridian's custom M symbol, built as a clean vector for sharp small-size use. */
export default function MeridianMark({ size = 42, className }: MeridianMarkProps) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      width={size}
      height={size}
      viewBox="0 0 512 512"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        d="M72 104C72 86.327 86.327 72 104 72H151L256 178L361 72H408C425.673 72 440 86.327 440 104V440H354V250L256 334L158 250V440H72V104Z"
        fill="currentColor"
      />
      <path d="M158 440L256 350L354 440H158Z" fill="#1649F5" />
    </svg>
  );
}
