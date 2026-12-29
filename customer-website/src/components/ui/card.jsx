import { cn } from "../../lib/utils";

export function Card({ className, ...props }) {
  return (
    <div
      className={cn(
        "card-hover rounded-[1.75rem] border border-[#17382f]/8 bg-white shadow-[0_14px_50px_rgba(23,56,47,0.07)]",
        className,
      )}
      {...props}
    />
  );
}
