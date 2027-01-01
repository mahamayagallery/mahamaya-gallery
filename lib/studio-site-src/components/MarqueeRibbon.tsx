interface MarqueeRibbonProps {
  items: string[];
}

export function MarqueeRibbon({ items }: MarqueeRibbonProps) {
  const safeItems = items.length > 0 ? items : ['Mahamaya Studio Puri'];
  const repeated = [...safeItems, ...safeItems];

  return (
    <div
      aria-hidden="true"
      className="overflow-hidden border-b border-white/10 bg-[#0B0B0F] py-3.5"
    >
      <div className="animate-marquee flex items-center gap-8 text-xs font-medium tracking-[0.22em] uppercase text-[#A39E93]">
        {repeated.map((label, idx) => (
          <span key={`${label}-${idx}`} className="flex items-center gap-8 whitespace-nowrap shrink-0">
            <span>{label}</span>
            <span className="text-[#D4A853]">·</span>
          </span>
        ))}
      </div>
    </div>
  );
}
