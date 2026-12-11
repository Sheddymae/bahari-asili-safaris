import * as React from 'react';
import Link from 'next/link';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';

import { cn } from '@/lib/utils';

/*
  The only place button styling lives. The orange token is used here and nowhere else as a fill.
  Orange label is near-black (6.7:1 on orange). White would be 2.8:1 and fail accessibility.

  Variant vocabulary (design brief → this API):
    primary CTA (safari orange, booking actions)  -> variant="orange"
    secondary (ocean teal fill)                   -> variant="teal" (alias of "primary")
    secondary outline                             -> variant="secondary"
    text action                                   -> variant="ghost" or "link"

  The legacy shadcn names (default, outline, destructive, link, default/icon sizes) are kept
  as aliases so existing ui primitives continue to work while pages move to the new API.
*/
const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50',
  {
    variants: {
      variant: {
        primary: 'bg-primary text-primary-foreground hover:bg-primary-hover',
        teal: 'bg-primary text-primary-foreground hover:bg-primary-hover',
        secondary: 'border border-foreground text-foreground hover:bg-foreground hover:text-background',
        ghost: 'text-foreground hover:bg-surface',
        onImage: 'border border-white/40 bg-foreground/70 text-white backdrop-blur-sm hover:bg-foreground hover:text-background focus-visible:ring-white',
        orange: 'bg-accent text-accent-foreground hover:bg-accent-hover',

        // Legacy shadcn aliases. They resolve to the same monochrome system.
        default: 'bg-primary text-primary-foreground hover:bg-primary-hover',
        destructive: 'border border-foreground text-foreground hover:bg-foreground hover:text-background',
        outline: 'border border-foreground text-foreground hover:bg-foreground hover:text-background',
        link: 'text-foreground underline-offset-4 hover:underline',
      },
      size: {
        sm: 'min-h-[2.75rem] px-4 text-sm',
        md: 'h-11 px-6 text-[15px]',
        lg: 'h-12 px-8 text-base',

        // Legacy shadcn aliases.
        default: 'h-11 px-6 text-[15px]',
        icon: 'h-11 w-11 p-0',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
    },
  }
);

export type ButtonVariant = NonNullable<VariantProps<typeof buttonVariants>['variant']>;
export type ButtonSize = NonNullable<VariantProps<typeof buttonVariants>['size']>;

export function buttonClasses(variant: ButtonVariant = 'primary', size: ButtonSize = 'md', extra = '') {
  return cn(buttonVariants({ variant, size }), extra);
}

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, type = 'button', ...props }, ref) => {
    const Comp = asChild ? Slot : 'button';
    return (
      <Comp
        ref={ref}
        type={asChild ? undefined : type}
        className={cn(buttonVariants({ variant, size, className }))}
        {...props}
      />
    );
  }
);
Button.displayName = 'Button';

export interface ButtonLinkProps
  extends Omit<React.ComponentProps<typeof Link>, 'className' | 'children'>,
    VariantProps<typeof buttonVariants> {
  children: React.ReactNode;
  className?: string;
}

export function ButtonLink({ variant, size, className, children, ...props }: ButtonLinkProps) {
  return (
    <Link className={cn(buttonVariants({ variant, size, className }))} {...props}>
      {children}
    </Link>
  );
}

export { buttonVariants };
