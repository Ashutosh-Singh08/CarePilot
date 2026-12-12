import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        default: "bg-primary text-white hover:bg-primary-dark shadow-subtle",
        secondary: "bg-teal-light text-primary-dark hover:bg-[#d6ede6] border border-border",
        outline: "border border-border bg-surface text-text hover:bg-bg",
        ghost: "text-text-secondary hover:bg-teal-light/60 hover:text-text",
        danger: "bg-red text-white hover:bg-[#911b12] shadow-subtle",
      },
      size: {
        default: "min-h-[44px] px-4 py-2.5",
        sm: "min-h-[40px] px-3 py-1.5 text-xs",
        lg: "min-h-[48px] px-6 py-3 text-base",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => {
    return (
      <button
        ref={ref}
        className={cn(buttonVariants({ variant, size, className }))}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";
