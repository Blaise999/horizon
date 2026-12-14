import {
  Landmark,
  Globe,
  ReceiptText,
  ArrowLeftRight,
  Coins,
} from "lucide-react";
const generic: Record<string, typeof Coins> = {
  ach: Landmark,
  international: Globe,
  wire: ArrowLeftRight,
  billpay: ReceiptText,
  crypto: Coins,
};
const marks = new Set(
  "paypal wise venmo zelle cashapp revolut alipay wechat btc eth usdc".split(
    " ",
  ),
);
export default function RailIcon({
  rail,
  asset,
}: {
  rail: string;
  asset?: unknown;
}) {
  const name = (
    rail === "crypto" && typeof asset === "string" ? asset : rail
  ).toLowerCase();
  const Icon = Object.hasOwn(generic, name) ? generic[name] : Coins;
  return (
    <span
      aria-hidden="true"
      className="hd-rail-icon"
      style={
        marks.has(name)
          ? { backgroundImage: "url(/rails/" + name + ".svg)" }
          : undefined
      }
    >
      {!marks.has(name) && <Icon size={16} />}
    </span>
  );
}
