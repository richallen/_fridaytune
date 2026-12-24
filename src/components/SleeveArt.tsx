import Image from "next/image";

function hashSeed(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(a: number) {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const RISO = ["#c93b2b", "#d69432", "#2e3a5c", "#4a6a5a", "#1f1f1c", "#e0a458"];

/** Risograph-style generated sleeve for editions without artwork. */
function GeneratedArt({ seed }: { seed: string }) {
  const rnd = mulberry32(hashSeed(seed));
  const c = (i: number) => RISO[i % RISO.length];
  const order = [...RISO.keys()].sort(() => rnd() - 0.5);
  const blobs = Array.from({ length: 5 }, (_, i) => ({
    cx: 90 + rnd() * 220,
    cy: 90 + rnd() * 220,
    r: 45 + rnd() * 95,
    colour: c(order[i]),
    opacity: 0.75 + rnd() * 0.25,
  }));
  return (
    <svg
      viewBox="0 0 400 400"
      className="h-full w-full"
      role="img"
      aria-hidden="true"
    >
      <rect width="400" height="400" fill="#f3efe7" />
      <g style={{ mixBlendMode: "multiply" }}>
        {blobs.map((b, i) => (
          <circle
            key={i}
            cx={b.cx}
            cy={b.cy}
            r={b.r}
            fill={b.colour}
            opacity={b.opacity}
          />
        ))}
        <circle cx={200} cy={200} r={150} fill="none" stroke="#1f1f1c" strokeWidth={2} opacity={0.5} />
      </g>
    </svg>
  );
}

export default function SleeveArt({
  coverUrl,
  seed,
  title,
  size = "full",
}: {
  coverUrl: string | null;
  seed: string;
  title: string;
  size?: "full" | "thumb";
}) {
  const art = coverUrl ? (
    <Image
      src={coverUrl}
      alt={`${title} sleeve artwork`}
      fill
      sizes={size === "thumb" ? "64px" : "240px"}
      className="object-cover"
    />
  ) : (
    <GeneratedArt seed={seed} />
  );
  return <div className="relative h-full w-full overflow-hidden">{art}</div>;
}
