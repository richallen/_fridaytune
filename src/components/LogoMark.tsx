/** The catalogue mark — JetBrains Mono typeset, like a label spine. */
export default function LogoMark({ size = 13 }: { size?: number }) {
  return (
    <span
      className="font-jetbrains uppercase leading-none"
      style={{ fontSize: size, letterSpacing: "0.22em" }}
    >
      Friday Tune
      <span className="text-faint"> — EST. 2026</span>
    </span>
  );
}
