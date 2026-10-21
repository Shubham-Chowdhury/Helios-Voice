/**
 * Find My Yojna — Breadcrumb Navigation (Breadcrumbs.tsx)
 * Accessible navigation trail for deep scheme discovery and tracking pages.
 */

export interface BreadcrumbItem {
  label: string;
  href?: string;
  onClick?: () => void;
  isCurrent?: boolean;
}

export interface BreadcrumbsProps {
  items: BreadcrumbItem[];
}

export function Breadcrumbs({ items }: BreadcrumbsProps) {
  return (
    <nav aria-label="Breadcrumb" style={{ margin: '0.5rem 0' }}>
      <ol className="hs-row" style={{ listStyle: 'none', padding: 0, margin: 0, gap: '0.4rem', fontSize: '0.85rem' }}>
        {items.map((item, index) => {
          const isLast = index === items.length - 1;

          return (
            <li key={item.label} className="hs-row" style={{ gap: '0.4rem' }}>
              {isLast || item.isCurrent ? (
                <span aria-current="page" style={{ fontWeight: 600, color: 'var(--hs-color-ink)' }}>
                  {item.label}
                </span>
              ) : item.onClick ? (
                <button
                  type="button"
                  style={{
                    background: 'none',
                    border: 'none',
                    padding: 0,
                    cursor: 'pointer',
                    color: 'var(--hs-color-muted)',
                    textDecoration: 'underline',
                    font: 'inherit',
                  }}
                  onClick={item.onClick}
                >
                  {item.label}
                </button>
              ) : (
                <a
                  href={item.href || '#'}
                  style={{ color: 'var(--hs-color-muted)', textDecoration: 'none' }}
                >
                  {item.label}
                </a>
              )}
              {!isLast && <span style={{ color: 'var(--fmy-text-subtle)' }} aria-hidden="true">/</span>}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

export default Breadcrumbs;
