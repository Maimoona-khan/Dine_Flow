import { cn } from "../../lib/utils";

export function Badge({ className, variant = "default", ...props }) {
  const variants = {
    default: "bg-[#17382f] text-white",
    gold: "bg-[#d7ad72]/15 text-[#8a6637]",
    outline: "border border-[#17382f]/10 bg-white text-[#60706d]",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em]",
        variants[variant],
        className,
      )}
      {...props}
    />
  );
}
