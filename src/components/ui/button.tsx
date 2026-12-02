import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-body-md font-medium ring-offset-background transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "bg-app-green2 text-white hover:bg-app-green2/90 disabled:bg-app-gray-300 disabled:opacity-100",
        destructive: "bg-destructive text-destructive-foreground hover:bg-destructive/90",
        outline: "border border-app-gray-200 bg-background text-app-text hover:bg-app-gray-50",
        secondary: "border border-app-green2 bg-app-mint text-app-green2 hover:bg-app-mint/70",
        ghost: "hover:bg-app-gray-50",
        link: "text-primary underline-offset-4 hover:underline",
        role: "bg-card border-2 border-border hover:border-primary hover:bg-secondary/50 text-foreground shadow-card hover:shadow-soft transition-all duration-300 active:scale-[0.98]",
        roleGradient: "gradient-primary text-primary-foreground shadow-soft hover:shadow-lg active:scale-[0.98]",
        nav: "bg-transparent text-muted-foreground hover:text-primary data-[active=true]:text-primary data-[active=true]:bg-secondary/50",
      },
      size: {
        default: "h-10 px-4 py-2",
        sm: "h-9 rounded-lg px-3",
        lg: "h-12 rounded-md px-8 text-title-md",
        xl: "h-14 rounded-lg px-8 text-title-md font-semibold",
        icon: "h-10 w-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return <Comp className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />;
  },
);
Button.displayName = "Button";

export { Button, buttonVariants };
