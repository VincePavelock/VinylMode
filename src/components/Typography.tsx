import type { ElementType, ReactNode } from 'react';
import './Typography.css';

interface TextProps {
  children: ReactNode;
  className?: string;
  as?: ElementType;
  id?: string;
}

/** Small uppercase label set above headings — the record-store section card. */
export function Eyebrow({ children, className = '', as: Tag = 'p', id }: TextProps) {
  return <Tag id={id} className={`vm-eyebrow ${className}`}>{children}</Tag>;
}

/** Editorial serif display heading. */
export function Display({
  children,
  className = '',
  as: Tag = 'h1',
  size = 'lg',
  id,
}: TextProps & { size?: 'sm' | 'md' | 'lg' }) {
  return <Tag id={id} className={`vm-display vm-display--${size} ${className}`}>{children}</Tag>;
}

export function Lede({ children, className = '', as: Tag = 'p', id }: TextProps) {
  return <Tag id={id} className={`vm-lede ${className}`}>{children}</Tag>;
}
