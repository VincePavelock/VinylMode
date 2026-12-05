import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Link, type LinkProps } from 'react-router-dom';
import './Button.css';

type Variant = 'primary' | 'secondary' | 'quiet';

interface CommonProps {
  variant?: Variant;
  icon?: ReactNode;
  children: ReactNode;
}

function classes(variant: Variant, extra?: string) {
  return `vm-button vm-button--${variant}${extra ? ` ${extra}` : ''}`;
}

export function Button({
  variant = 'primary',
  icon,
  children,
  className,
  type = 'button',
  ...rest
}: CommonProps & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type={type} className={classes(variant, className)} {...rest}>
      <span>{children}</span>
      {icon}
    </button>
  );
}

/** A router link styled as a button. */
export function ButtonLink({ variant = 'primary', icon, children, className, ...rest }: CommonProps & LinkProps) {
  return (
    <Link className={classes(variant, className)} {...rest}>
      <span>{children}</span>
      {icon}
    </Link>
  );
}
