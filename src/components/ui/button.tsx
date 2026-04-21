import * as React from "react"
import { cn } from "@/src/lib/utils"

const Button = React.forwardRef<HTMLButtonElement, React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "default" | "outline" | "ghost" | "secondary" }>(
  ({ className, variant = "default", ...props }, ref) => {
    return (
      <button
        ref={ref}
        className={cn(
          "inline-flex items-center justify-center whitespace-nowrap rounded-2xl text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 disabled:pointer-events-none disabled:opacity-50",
          "h-12 px-6 py-2",
          {
            "bg-primary-500 text-white hover:bg-primary-600 shadow-sm shadow-primary-500/20": variant === "default",
            "bg-slate-100 text-slate-900 hover:bg-slate-200": variant === "secondary",
            "border-2 border-slate-200 bg-transparent hover:bg-slate-100": variant === "outline",
            "hover:bg-slate-100 hover:text-slate-900": variant === "ghost",
          },
          className
        )}
        {...props}
      />
    )
  }
)
Button.displayName = "Button"

export { Button }
