import { Link } from 'react-router-dom';
import './Brand.css';

interface BrandProps {
  /** Sub-brand shown after the wordmark, e.g. "Artist". */
  product?: string;
  to?: string;
}

/** The VinylMode wordmark: a small record mark plus the serif name. */
export function Brand({ product, to = '/' }: BrandProps) {
  return (
    <Link to={to} className="vm-brand" aria-label={product ? `VinylMode ${product} home` : 'VinylMode home'}>
      <svg className="vm-brand__mark" viewBox="0 0 32 32" aria-hidden="true">
        <circle cx="16" cy="16" r="15" fill="#0e0b09" stroke="var(--vm-line-strong)" />
        <circle cx="16" cy="16" r="11.5" fill="none" stroke="#2a221c" strokeWidth="0.75" />
        <circle cx="16" cy="16" r="8.5" fill="none" stroke="#2a221c" strokeWidth="0.75" />
        <circle cx="16" cy="16" r="5.2" fill="var(--vm-accent)" />
        <circle cx="16" cy="16" r="1.1" fill="#0e0b09" />
      </svg>
      <span className="vm-brand__name">
        Vinyl<span className="vm-brand__mode">Mode</span>
      </span>
      {product && <span className="vm-brand__product">{product}</span>}
    </Link>
  );
}
