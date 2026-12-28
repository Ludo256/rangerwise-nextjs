import Image from "next/image";

export function Brand({ size = "default" }: { size?: "default" | "large" }) {
  return (
    <span className={`inline-flex items-center text-[#174c39] ${size === "large" ? "gap-3" : "gap-2.5"}`}>
      <Image
        src="/illustrations/brand-mark.svg"
        alt=""
        aria-hidden="true"
        width={80}
        height={80}
        className={`shrink-0 ${size === "large" ? "h-14 w-14" : "h-10 w-10"}`}
      />
      <span className={`font-bold tracking-tight ${size === "large" ? "text-3xl" : "text-xl"}`}>Ranger<span className="text-[#397b5e]">Wise</span></span>
    </span>
  );
}
