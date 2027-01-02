import { initials } from "../utils/format.js";

const PALETTE = [
  ["#eef2ff", "#4338ca"],
  ["#ecfdf5", "#047857"],
  ["#fff7ed", "#c2410c"],
  ["#fdf2f8", "#be185d"],
  ["#f0f9ff", "#0369a1"],
  ["#f5f3ff", "#6d28d9"],
];

function colorPair(name) {
  const str = String(name || "?");
  let hash = 0;
  for (let i = 0; i < str.length; i += 1) {
    hash = (hash * 31 + str.charCodeAt(i)) | 0;
  }
  return PALETTE[Math.abs(hash) % PALETTE.length];
}

export default function Avatar({ name, size = "sm", dark = false }) {
  const [bg, fg] = colorPair(name);
  const style = dark
    ? { background: "rgba(99, 102, 241, 0.25)", color: "#c7d2fe" }
    : { background: bg, color: fg };

  return (
    <span
      className={`avatar avatar-${size}`}
      style={style}
      title={name}
      aria-hidden="true"
    >
      {initials(name)}
    </span>
  );
}
