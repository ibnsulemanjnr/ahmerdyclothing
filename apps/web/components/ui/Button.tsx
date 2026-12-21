import { cn } from "@/lib/utils";
import { ButtonHTMLAttributes, forwardRef } from "react";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "default" | "primary" | "secondary" | "outline" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
  fullWidth?: boolean;
}

const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "default", size = "md", fullWidth, children, ...props }, ref) => {
    return (
      <button
        ref={ref}
        className={cn(
          "inline-flex items-center justify-center font-medium tracking-wide transition-colors rounded-lg disabled:opacity-50 disabled:cursor-not-allowed",
          "focus:outline-none focus:ring-2 focus:ring-offset-2",
          {
            "bg-[#0E3B2E] text-white hover:bg-[#082A20] focus:ring-[#0E3B2E]":
              variant === "default" || variant === "primary",
            "bg-[#B5893C] text-[#1D1B16] hover:bg-[#9A722C] focus:ring-[#B5893C]":
              variant === "secondary",
            "border-2 border-[#0E3B2E] text-[#0E3B2E] hover:bg-[#0E3B2E] hover:text-white focus:ring-[#0E3B2E]":
              variant === "outline",
            "text-[#0E3B2E] hover:bg-[#E7DFCF] focus:ring-[#0E3B2E]": variant === "ghost",
            "bg-[#EF4444] text-white hover:bg-[#DC2626] focus:ring-[#EF4444]": variant === "danger",
            "px-3 py-1.5 text-sm": size === "sm",
            "px-4 py-2 text-base": size === "md",
            "px-6 py-3 text-lg": size === "lg",
            "w-full": fullWidth,
          },
          className,
        )}
        {...props}
      >
        {children}
      </button>
    );
  },
);

Button.displayName = "Button";

export default Button;
