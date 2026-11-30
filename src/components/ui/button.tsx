import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"
import { forwardRef, type ButtonHTMLAttributes } from "react"
import { cn } from "@/lib/utils.ts"

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap font-semibold select-none touch-none transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffe08a] focus-visible:ring-offset-2 focus-visible:ring-offset-[#2a160e] disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default:
          "rounded-full bg-[#f0a202] text-[#3a2208] shadow-[0_4px_0_#a36512] hover:bg-[#ffc14d] active:translate-y-[2px] active:shadow-[0_2px_0_#a36512]",
        ghost: "rounded-full bg-white/12 text-[#fff6ea] hover:bg-white/22",
        wood: "rounded-full bg-[#6b3a22] text-[#fff6ea] shadow-[0_4px_0_#3e2012] hover:bg-[#7d4630] active:translate-y-[2px] active:shadow-[0_2px_0_#3e2012]",
        steer:
          "rounded-3xl bg-[#fff6ea]/92 text-[#3a2208] shadow-[0_6px_0_rgba(42,22,14,0.35)] hover:bg-white active:translate-y-[2px]",
      },
      size: {
        default: "h-12 px-6 text-base",
        lg: "h-14 px-8 text-lg",
        icon: "size-11 rounded-full",
        steer: "h-[4.5rem] min-w-[7.2rem] px-4 text-lg",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
)

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }

const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { className, variant, size, asChild = false, type = "button", ...props },
  ref,
) {
  const Comp = asChild ? Slot : "button"
  return (
    <Comp
      ref={ref}
      type={asChild ? undefined : type}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  )
})

export { Button }
