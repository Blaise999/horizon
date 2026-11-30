import Image from "next/image";
import Link from "next/link";

export function HorizonMark({ size = 44 }: { size?: number }) {
  return <Image src="/horizon-mark.png" alt="" width={size} height={size} style={{ borderRadius: 8, flexShrink: 0 }} />;
}

export default function HorizonIdentity({ className }: { className?: string; light?: boolean }) {
  return (
    <Link href="/" aria-label="Horizon Finance US home" className={className || "horizon-identity"} style={{ display: "inline-flex", alignItems: "center", flexShrink: 0 }}>
      <Image src="/horizon-wordmark.png" alt="" width={480} height={146} style={{ width: "clamp(7rem, 17vw, 9rem)", height: "auto", borderRadius: 6 }} />
    </Link>
  );
}
