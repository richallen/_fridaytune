/** The catalogue mark — JetBrains Mono typeset, like a label spine. */
export default function LogoMark({ size = 16 }: { size?: number }) {
  return (
    <span
      className="font-jetbrains font-bold uppercase leading-none"
      style={{ fontSize: size, letterSpacing: "0.22em" }}
    >
      Friday Tune
    </span>
  );
}
