"use client";

import { useId } from "react";

/* Ilustrasi kondisi HP untuk halaman /survey (sama dengan desain FigCraft).
   Semua gambar memakai viewBox 0 0 160 150; HP sengaja terpotong di bawah. */

export type IllustrationKind =
  | "screen-clean"
  | "screen-scratch"
  | "screen-scratch-heavy"
  | "screen-crack"
  | "body-clean"
  | "body-scuff"
  | "body-dent"
  | "battery-good"
  | "battery-fair"
  | "battery-poor"
  | "icon-faceid"
  | "icon-camera"
  | "icon-speaker"
  | "icon-button"
  | "icon-box"
  | "icon-generic";

const INK = "#232323";

// Pilih ilustrasi dari nama grup + label aturan potongan (aturan bisa diubah admin).
export function illustrationFor(groupName: string, label: string | null): IllustrationKind {
  const group = groupName.toLowerCase();
  const text = (label ?? "").toLowerCase();

  if (/layar|screen/.test(group)) {
    if (!label) return "screen-clean";
    if (/retak|pecah|rusak|crack/.test(text)) return "screen-crack";
    if (/banyak|lebih dari|berat|dalam/.test(text)) return "screen-scratch-heavy";
    return "screen-scratch";
  }
  if (/bodi|body|casing|fisik/.test(group)) {
    if (!label) return "body-clean";
    if (/penyok|rusak|retak|pecah|bengkok/.test(text)) return "body-dent";
    return "body-scuff";
  }
  if (/baterai|battery/.test(group)) {
    if (!label) return "battery-good";
    if (/bawah|kurang|<|di bawah/.test(text)) return "battery-poor";
    return "battery-fair";
  }
  if (/face|touch|sidik|biometr/.test(text)) return "icon-faceid";
  if (/kamera|camera/.test(text)) return "icon-camera";
  if (/speaker|mik|mic|suara|audio/.test(text)) return "icon-speaker";
  if (/tombol|button/.test(text)) return "icon-button";
  if (/kelengkapan|dus|charger|box/.test(`${group} ${text}`)) return "icon-box";
  return "icon-generic";
}

/* ------------------------------- Bagian HP -------------------------------- */

function Scratch({ x1, y1, x2, y2 }: { x1: number; y1: number; x2: number; y2: number }) {
  return (
    <>
      <path d={`M${x1} ${y1} L${x2} ${y2}`} stroke="#6E8E99" strokeWidth="1.1" strokeLinecap="round" />
      <path d={`M${x1 + 0.9} ${y1 + 0.9} L${x2 + 0.9} ${y2 + 0.9}`} stroke="#FFFFFF" strokeWidth="0.9" strokeLinecap="round" />
    </>
  );
}

const CRACK_LINES = [
  "M92 92 L101 80 L112 74",
  "M92 92 L103 99 L113 106",
  "M92 92 L81 97 L68 94 L52 101",
  "M92 92 L89 78 L83 64 L86 48",
  "M92 92 L90 106 L96 122 L88 142",
  "M101 80 L104 66",
  "M68 94 L64 82",
  "M96 122 L108 128",
];

function Crack() {
  return (
    <>
      {CRACK_LINES.map((d) => (
        <path key={d} d={d} stroke={INK} strokeOpacity="0.75" strokeWidth="1.3" strokeLinejoin="round" strokeLinecap="round" />
      ))}
      {CRACK_LINES.map((d) => (
        <path key={`h${d}`} d={d} transform="translate(0.9 0.9)" stroke="#FFFFFF" strokeWidth="0.9" strokeLinejoin="round" strokeLinecap="round" />
      ))}
      <path d="M92 92 L97 86 L99 93 Z" fill="#FFFFFF" fillOpacity="0.8" />
      <path d="M92 92 L86 95 L88 88 Z" fill="#FFFFFF" fillOpacity="0.7" />
      <circle cx="92" cy="92" r="3.2" fill={INK} fillOpacity="0.8" />
    </>
  );
}

function Screen({ kind, uid }: { kind: IllustrationKind; uid: string }) {
  return (
    <>
      <defs>
        <linearGradient id={`scr-${uid}`} x1="47" y1="27" x2="113" y2="150" gradientUnits="userSpaceOnUse">
          <stop stopColor="#EBFBFF" />
          <stop offset="1" stopColor="#BBF2FF" />
        </linearGradient>
        <clipPath id={`clip-${uid}`}>
          <rect x="48" y="28" width="64" height="130" rx="10" />
        </clipPath>
      </defs>
      <rect x="42" y="22" width="76" height="150" rx="15" fill="#FFFFFF" stroke={INK} strokeWidth="2.5" />
      <rect x="118.5" y="52" width="2.6" height="18" rx="1.3" fill={INK} />
      <rect x="48" y="28" width="64" height="130" rx="10" fill={`url(#scr-${uid})`} />
      <g clipPath={`url(#clip-${uid})`}>
        <path d="M66 28 L86 28 L48 86 L48 58 Z" fill="#FFFFFF" fillOpacity="0.45" />
        {kind === "screen-scratch" && (
          <>
            <Scratch x1={62} y1={74} x2={84} y2={54} />
            <Scratch x1={88} y1={104} x2={101} y2={90} />
            <Scratch x1={58} y1={124} x2={65} y2={117} />
          </>
        )}
        {kind === "screen-scratch-heavy" && (
          <>
            <Scratch x1={58} y1={70} x2={86} y2={46} />
            <Scratch x1={66} y1={84} x2={100} y2={60} />
            <Scratch x1={86} y1={108} x2={104} y2={88} />
            <Scratch x1={56} y1={120} x2={66} y2={110} />
            <Scratch x1={78} y1={134} x2={98} y2={116} />
            <Scratch x1={94} y1={74} x2={106} y2={64} />
          </>
        )}
        {kind === "screen-crack" && <Crack />}
      </g>
      <rect x="69" y="33" width="22" height="6.5" rx="3.25" fill={INK} />
    </>
  );
}

function Scuff({ d }: { d: string }) {
  return (
    <>
      <path d={d} stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
      <path d={d} transform="translate(0.6 0.8)" stroke="#7FA3AE" strokeWidth="0.9" strokeLinecap="round" />
    </>
  );
}

const DENT_CRACK = "M112 95 L100 100 L92 96 M100 100 L96 112 L100 124 M112 95 L104 86 L100 74";

function Body({ kind, uid }: { kind: IllustrationKind; uid: string }) {
  const dent = kind === "body-dent";
  const outline = dent
    ? "M57 22 H103 Q118 22 118 37 V84 Q111 88 112 95 Q111 102 118 106 V172 H42 V37 Q42 22 57 22 Z"
    : "M57 22 H103 Q118 22 118 37 V172 H42 V37 Q42 22 57 22 Z";

  return (
    <>
      <defs>
        <linearGradient id={`back-${uid}`} x1="42" y1="22" x2="118" y2="150" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FDF0E8" />
          <stop offset="1" stopColor="#F6D3C1" />
        </linearGradient>
        <clipPath id={`clip-${uid}`}>
          <path d="M57 22 H103 Q118 22 118 37 V172 H42 V37 Q42 22 57 22 Z" />
        </clipPath>
      </defs>
      <path d={outline} fill={`url(#back-${uid})`} stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
      <g clipPath={`url(#clip-${uid})`}>
        <path d="M96 22 L118 22 L118 52 Z" fill="#FFFFFF" fillOpacity="0.35" />
      </g>
      <rect x="49" y="29" width="31" height="31" rx="9" fill="#FFFFFF" fillOpacity="0.55" stroke={INK} strokeWidth="2" />
      {[
        [58, 38.5],
        [58, 51],
        [71, 44.7],
      ].map(([cx, cy]) => (
        <g key={`${cx}-${cy}`}>
          <circle cx={cx} cy={cy} r="5.2" fill={INK} />
          <circle cx={cx} cy={cy} r="2" fill="#66615C" />
        </g>
      ))}
      <circle cx="72" cy="34.5" r="1.8" fill="#F3D28B" />
      <circle cx="80" cy="104" r="7" fill="#FFFFFF" fillOpacity="0.45" />

      {kind === "body-scuff" && (
        <>
          <Scuff d="M100 74 q5 -3 10 -1" />
          <Scuff d="M50 104 q3 4 8 5" />
          <Scuff d="M96 130 q6 1 11 -2" />
        </>
      )}
      {dent && (
        <>
          <path d="M110 92 q-6 3 -6 9" stroke={INK} strokeOpacity="0.35" strokeWidth="3" strokeLinecap="round" />
          <path d={DENT_CRACK} stroke={INK} strokeOpacity="0.7" strokeWidth="1.2" strokeLinejoin="round" strokeLinecap="round" />
          <path d={DENT_CRACK} transform="translate(0.8 0.8)" stroke="#FFFFFF" strokeWidth="0.8" strokeLinejoin="round" strokeLinecap="round" />
          <Scuff d="M52 116 q4 3 9 3" />
        </>
      )}
    </>
  );
}

function Battery({ kind }: { kind: IllustrationKind }) {
  const level = kind === "battery-good" ? 95 : kind === "battery-fair" ? 85 : 72;
  const color = level >= 90 ? "#1F9D63" : level >= 80 ? "#D99A2B" : "#D9534F";
  const label = kind === "battery-good" ? "90%+" : kind === "battery-fair" ? "80–89%" : "<80%";

  return (
    <>
      <rect x="34" y="44" width="88" height="48" rx="12" fill="#FFFFFF" stroke={INK} strokeWidth="2.5" />
      <rect x="124" y="58" width="7" height="20" rx="3.5" fill={INK} />
      <rect x="40" y="50" width={Math.round(76 * (level / 100))} height="36" rx="7" fill={color} />
      <path d="M82 56 L72 70 H80 L76 82 L88 66 H80 Z" fill="#FFFFFF" fillOpacity="0.9" />
      <text x="80" y="122" textAnchor="middle" fontSize="17" fontWeight="700" fill={INK} fontFamily="inherit">
        {label}
      </text>
    </>
  );
}

/* --------------------------------- Ikon ---------------------------------- */

const stroke = {
  stroke: INK,
  strokeWidth: 2.6,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  fill: "none",
};

function ProblemBadge() {
  return (
    <>
      <circle cx="110" cy="44" r="11" fill="#D9534F" stroke="#FFFFFF" strokeWidth="3" />
      <rect x="108.6" y="37.5" width="2.8" height="8" rx="1.4" fill="#FFFFFF" />
      <circle cx="110" cy="49.5" r="1.6" fill="#FFFFFF" />
    </>
  );
}

function Icon({ kind }: { kind: IllustrationKind }) {
  if (kind === "icon-box") {
    return (
      <>
        <circle cx="80" cy="76" r="44" fill="#F2EEE8" />
        <path
          d="M54 66 L80 54 L106 66 L80 78 Z M54 66 V92 L80 104 V78 M106 66 V92 L80 104"
          stroke={INK}
          strokeWidth="2.4"
          strokeLinejoin="round"
          strokeDasharray="5 4"
          fill="none"
        />
        <path
          d="M100 104 V96 M106 104 V96 M97 104 H109 V110 Q109 116 103 116 Q97 116 97 110 Z M103 116 V124"
          stroke={INK}
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="#FFFFFF"
        />
      </>
    );
  }

  return (
    <>
      <circle cx="80" cy="76" r="44" fill="#FBEFE6" />
      {kind === "icon-faceid" && (
        <>
          <path d="M58 64 V58 Q58 54 62 54 H68 M92 54 H98 Q102 54 102 58 V64 M102 88 V94 Q102 98 98 98 H92 M68 98 H62 Q58 98 58 94 V88" {...stroke} />
          <path d="M70 66 V70 M90 66 V70 M80 66 V80 H77" {...stroke} />
          <path d="M71 86 Q80 92 89 86" {...stroke} />
        </>
      )}
      {kind === "icon-camera" && (
        <>
          <rect x="54" y="60" width="52" height="38" rx="8" {...stroke} />
          <path d="M68 60 L72 53 H88 L92 60" {...stroke} />
          <circle cx="80" cy="79" r="10" {...stroke} />
          <circle cx="97" cy="68" r="1.6" fill={INK} />
        </>
      )}
      {kind === "icon-speaker" && (
        <>
          <path d="M56 70 H64 L76 60 V94 L64 84 H56 Z" {...stroke} />
          <path d="M84 68 Q90 77 84 86 M91 62 Q101 77 91 92" {...stroke} />
        </>
      )}
      {kind === "icon-button" && (
        <>
          <path d="M70 50 H90 Q98 50 98 58 V104" {...stroke} />
          <rect x="98" y="62" width="5" height="16" rx="2.5" fill="#D9534F" stroke={INK} strokeWidth="2" />
          <path d="M62 82 V100 M62 82 Q62 76 67 76 Q72 76 72 82 V90" {...stroke} />
        </>
      )}
      {kind === "icon-generic" && <path d="M80 58 V82 M80 94 V95" {...stroke} strokeWidth={3.5} />}
      <ProblemBadge />
    </>
  );
}

export default function ConditionIllustration({
  kind,
  className = "",
}: {
  kind: IllustrationKind;
  className?: string;
}) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");

  return (
    <svg viewBox="0 0 160 150" fill="none" aria-hidden className={className} xmlns="http://www.w3.org/2000/svg">
      {kind.startsWith("screen") && <Screen kind={kind} uid={uid} />}
      {kind.startsWith("body") && <Body kind={kind} uid={uid} />}
      {kind.startsWith("battery") && <Battery kind={kind} />}
      {kind.startsWith("icon") && <Icon kind={kind} />}
    </svg>
  );
}
