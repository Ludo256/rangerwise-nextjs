export function Brand({ size = "default" }: { size?: "default" | "large" }) {
  return (
    <span className={`inline-flex items-center text-[#174c39] ${size === "large" ? "gap-3" : "gap-2.5"}`}>
      <svg aria-hidden="true" viewBox="0 0 80 80" className={`shrink-0 ${size === "large" ? "h-14 w-14" : "h-10 w-10"}`}>
        <path d="M40 5 68 15v20c0 18-11 30-28 39C23 65 12 53 12 35V15Z" fill="#174c39" />
        <path d="M40 11 62 19v16c0 14-8 24-22 32-14-8-22-18-22-32V19Z" fill="none" stroke="#c3e7c4" strokeWidth="1.8" />
        <path d="m21 45 12-15 7 9 5-6 14 12" fill="none" stroke="#c3e7c4" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M30 54c5-5 10-7 20-9" fill="none" stroke="#83c9ad" strokeWidth="2.4" strokeLinecap="round" />
        <circle cx="30" cy="54" r="3" fill="#83c9ad" />
        <circle cx="50" cy="45" r="3" fill="#83c9ad" />
        <circle cx="48" cy="24" r="3" fill="#83c9ad" />
      </svg>
      <span className={`font-bold tracking-tight ${size === "large" ? "text-3xl" : "text-xl"}`}>Ranger<span className="text-[#397b5e]">Wise</span></span>
    </span>
  );
}
