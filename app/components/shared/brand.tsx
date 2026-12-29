import Image from "next/image";

export function Brand({ size = "default", appearance = "default" }: { size?: "default" | "large"; appearance?: "default" | "dark" }) {
  const dark = appearance === "dark";
  return (
    <span className={`inline-flex items-center ${dark ? "text-white" : "text-[#174c39]"} ${size === "large" ? "gap-3" : "gap-2.5"}`}>
      <Image
        src={dark ? "/illustrations/brand-mark-light.svg" : "/illustrations/brand-mark.svg"}
        alt=""
        aria-hidden="true"
        width={80}
        height={80}
        className={`shrink-0 ${size === "large" ? "h-14 w-14" : "h-10 w-10"}`}
      />
      <span className={`sidenav-brand-wordmark font-bold tracking-tight ${size === "large" ? "text-3xl" : "text-xl"}`}>Ranger<span className={dark ? "text-emerald-200" : "text-[#397b5e]"}>Wise</span></span>
    </span>
  );
}
