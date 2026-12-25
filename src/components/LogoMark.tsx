/** The wordmark — Inter Tight 900: "friday" in ink, "tune" cream on the
 *  vermilion block. The ink fill follows the theme (and flips to the
 *  label cream inside press-bands, so it stays legible there too). */
export default function LogoMark() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="30 226 540 126"
      role="img"
      aria-label="Friday Tune"
      textAnchor="middle"
      fontFamily="var(--next-inter-tight), sans-serif"
      fontWeight={900}
      letterSpacing={-4}
      className="h-8 w-auto md:h-10"
    >
      <text
        x={180}
        y={320}
        fontSize={96}
        textLength={295}
        lengthAdjust="spacingAndGlyphs"
        fill="var(--ink)"
      >
        friday
      </text>
      <rect x={334} y={226} width={236} height={126} fill="var(--logo-block, #FF4F1F)" />
      <text
        x={452}
        y={320}
        fontSize={96}
        textLength={200}
        lengthAdjust="spacingAndGlyphs"
        fill="var(--logo-tune, #EFEADF)"
      >
        tune
      </text>
    </svg>
  );
}
