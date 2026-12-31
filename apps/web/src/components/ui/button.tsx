import { Button as ButtonPrimitive } from '@base-ui/react/button';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '../../lib/utils';

const buttonVariants = cva(
  'inline-flex shrink-0 cursor-pointer items-center justify-center rounded-lg border border-[var(--border)] font-medium transition-colors hover:bg-[var(--tile)] focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-50 disabled:cursor-wait',
  {
    variants: { size: { default: 'gap-2.5 px-4 h-10', icon: 'size-9' } },
    defaultVariants: { size: 'default' },
  },
);
export function Button({
  className,
  size,
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ size }), className)}
      {...props}
    />
  );
}
