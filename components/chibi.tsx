import type { Character } from "../lib/character";

export type Action = "idle" | "wave" | "dance" | "sit" | "sleep";

// Hình vẽ SVG riêng của dự án. Chuyển động nằm trong globals.css (các lớp .chibi-...)
export default function Chibi({ c, action = "idle", portrait = false, label }: { c: Character; action?: Action; portrait?: boolean; label: string }) {
  const sleeping = action === "sleep";
  return (
    <svg className={`chibi ${action}`} viewBox={portrait ? "40 20 120 120" : "-20 0 240 260"} role="img" aria-label={label}>
      {!portrait && <ellipse cx="100" cy="240" rx="62" ry="9" fill="#00000018" />}
      {!portrait && action === "sit" && (
        <g fill="#C99A73">
          <rect x="66" y="212" width="68" height="12" rx="5" />
          <rect x="72" y="222" width="9" height="20" />
          <rect x="119" y="222" width="9" height="20" />
        </g>
      )}
      {!portrait && sleeping && (
        <g>
          <rect x="-16" y="188" width="232" height="30" rx="12" fill="#BFD8F5" />
          <rect x="-12" y="176" width="66" height="26" rx="12" fill="#FFFFFF" stroke="#BFD8F5" />
        </g>
      )}
      <g className="chibi-all">
        <g className="chibi-leg left">
          <rect x="82" y="182" width="15" height="50" rx="7" fill={c.pants} />
          <ellipse cx="87" cy="233" rx="13" ry="7" fill={c.shoes} />
        </g>
        <g className="chibi-leg right">
          <rect x="103" y="182" width="15" height="50" rx="7" fill={c.pants} />
          <ellipse cx="113" cy="233" rx="13" ry="7" fill={c.shoes} />
        </g>
        <path d="M80 130 Q100 120 120 130 L130 190 Q100 200 70 190 Z" fill={c.shirt} />
        <g className="chibi-head">
          <circle cx="100" cy="80" r="56" fill={c.hair} />
          <circle cx="100" cy="86" r="47" fill={c.skin} />
          <path d="M53 82 Q52 34 100 30 Q150 34 147 84 Q130 74 122 56 Q100 78 53 82 Z" fill={c.hair} />
          {sleeping ? (
            <g fill="none" stroke="#3B2A2A" strokeWidth="3" strokeLinecap="round">
              <path d="M74 94 q8 6 16 0" />
              <path d="M110 94 q8 6 16 0" />
            </g>
          ) : (
            <g className="chibi-eyes" fill="#3B2A2A">
              <ellipse cx="82" cy="94" rx="6" ry="8" />
              <ellipse cx="118" cy="94" rx="6" ry="8" />
            </g>
          )}
          <circle cx="70" cy="108" r="7" fill="#FF9FB2" opacity="0.6" />
          <circle cx="130" cy="108" r="7" fill="#FF9FB2" opacity="0.6" />
          <path d="M92 112 q8 8 16 0" fill="none" stroke="#3B2A2A" strokeWidth="3" strokeLinecap="round" />
        </g>
        <g className="chibi-arm left">
          <rect x="70" y="134" width="13" height="46" rx="6" fill={c.shirt} />
          <circle cx="76.5" cy="182" r="8" fill={c.skin} />
        </g>
        <g className="chibi-arm right">
          <rect x="117" y="134" width="13" height="46" rx="6" fill={c.shirt} />
          <circle cx="123.5" cy="182" r="8" fill={c.skin} />
        </g>
      </g>
      {!portrait && sleeping && (
        <text className="chibi-zzz" x="40" y="80" fontSize="28" fontWeight="700" fill="#6E7BA8">Z z z</text>
      )}
    </svg>
  );
}
