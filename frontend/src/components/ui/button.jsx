import { forwardRef } from "react";
import { cn } from "../../lib/utils";

const Button = forwardRef(function Button(
  { className, variant = "default", size = "default", as: Component = "button", ...props },
  ref,
) {
  const variants = {
    default: "bg-[#17382f] text-white hover:bg-[#102920]",
    gold: "bg-[#d7ad72] text-[#17382f] hover:bg-[#e4bf8a]",
    outline: "border border-[#17382f]/15 bg-white text-[#17382f] hover:bg-[#f5f1e8]",
    ghost: "text-[#17382f] hover:bg-[#17382f]/6",
  };
  const sizes = {
    default: "h-11 px-5",
    lg: "h-13 px-7",
    icon: "h-11 w-11 p-0",
  };
  return (
    <Component
      ref={ref}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-full text-sm font-bold transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d7ad72] disabled:pointer-events-none disabled:opacity-50",
        variants[variant],
        sizes[size],
        className,
      )}
      {...props}
    />
  );
});

export { Button };
