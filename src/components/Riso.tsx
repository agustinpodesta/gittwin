// Two-ink print: the same text in ink B (pink) printed slightly off ink A (blue), overprinting where they meet.
// Real elements (not ::after) so the PNG story export renders it too.
export default function Riso({
  children,
  a = "var(--blue)",
  b = "var(--pink)",
  dx = 3,
  dy = 2,
  className = "",
  animate = false,
}: {
  children: React.ReactNode;
  a?: string;
  b?: string;
  dx?: number;
  dy?: number;
  className?: string;
  animate?: boolean;
}) {
  return (
    <span className={`relative inline-block whitespace-nowrap ${className}`}>
      <span style={{ color: a }}>{children}</span>
      <span
        aria-hidden
        className={`pointer-events-none absolute left-0 top-0 ${animate ? "register" : ""}`}
        style={{ color: b, mixBlendMode: "multiply", transform: `translate(${dx}px, ${dy}px)`, animationDelay: animate ? "250ms" : undefined }}
      >
        {children}
      </span>
    </span>
  );
}
