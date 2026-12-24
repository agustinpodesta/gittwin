// The GitTwin mark: two cats cut from paper, one per ink. Where they overlap is the match.
// The overlap is a solid colour (not a blend mode) so it looks the same in tabs, link previews and shared pictures.
export const CAT = "M-7 -8.6 L-2.9 -4.6 L2.9 -4.6 L7 -8.6 L7.6 1.2 L4.2 6 L-4.2 6 L-7.6 1.2Z";
export const BLUE_AT = "translate(7.9 10.2)";
export const PINK_AT = "translate(16.1 16.2)";
export const INK = { blue: "#2f4ad0", pink: "#ff4fa3", both: "#2f1785", paper: "#f3f1ea" };

/** The same mark as plain SVG, for places React can't draw it. */
export const markSvg = (size: number) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24"><clipPath id="c"><path d="${CAT}" transform="${BLUE_AT}"/></clipPath><path d="${CAT}" transform="${BLUE_AT}" fill="${INK.blue}"/><path d="${CAT}" transform="${PINK_AT}" fill="${INK.pink}"/><g clip-path="url(#c)"><path d="${CAT}" transform="${PINK_AT}" fill="${INK.both}"/></g></svg>`;
