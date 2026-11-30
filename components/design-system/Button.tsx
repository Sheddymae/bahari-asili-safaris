/*
  Compatibility shim.

  Button styling lives in exactly one file: components/ui/Button.tsx.
  This module re-exports it so existing `@/components/design-system` imports keep working.
*/
export {
  Button,
  ButtonLink,
  buttonClasses,
  buttonVariants,
  type ButtonLinkProps,
  type ButtonProps,
  type ButtonSize,
  type ButtonVariant,
} from '@/components/ui/Button';
