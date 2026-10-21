import { useEffect, useId, useRef, type ButtonHTMLAttributes, type CSSProperties, type HTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> { variant?: 'primary' | 'secondary' | 'tertiary'; loading?: boolean; }
export function Button({ variant = 'primary', loading, disabled, className = '', children, ...props }: ButtonProps) { return <button {...props} disabled={disabled || loading} aria-busy={loading || undefined} className={`hs-button hs-button--${variant} ${className}`}>{loading && <span aria-hidden="true">…</span>}{children}</button>; }

export interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> { label: string; }
export function IconButton({ label, className = '', children, ...props }: IconButtonProps) { return <button {...props} type={props.type ?? 'button'} aria-label={label} className={`hs-icon-button ${className}`}>{children}</button>; }

export interface CardProps extends HTMLAttributes<HTMLDivElement> { children: ReactNode; }
export function Card({ className = '', ...props }: CardProps) { return <div {...props} className={`hs-card ${className}`} />; }
export interface GlassCardProps extends HTMLAttributes<HTMLDivElement> { children: ReactNode; }
export function GlassCard({ className = '', ...props }: GlassCardProps) { return <div {...props} className={`hs-glass ${className}`} />; }

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> { tone?: 'default' | 'success' | 'warning' | 'danger'; }
export function Badge({ tone = 'default', className = '', ...props }: BadgeProps) { return <span {...props} className={`hs-badge ${tone === 'default' ? '' : `hs-badge--${tone}`} ${className}`} />; }

export interface AvatarProps extends HTMLAttributes<HTMLSpanElement> { name: string; src?: string; size?: number; }
export function Avatar({ name, src, size = 44, className = '', ...props }: AvatarProps) { return src ? <img {...props} className={`hs-avatar ${className}`} style={{ ...props.style, '--hs-avatar-size': `${size}px` } as CSSProperties} src={src} alt={name} /> : <span {...props} className={`hs-avatar ${className}`} style={{ ...props.style, '--hs-avatar-size': `${size}px` } as CSSProperties} role="img" aria-label={name}>{name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase()}</span>; }

export interface TooltipProps { label: string; children: ReactNode; }
export function Tooltip({ label, children }: TooltipProps) { const id = useId(); return <span className="hs-tooltip-wrap" aria-describedby={id}>{children}<span id={id} role="tooltip" className="hs-tooltip">{label}</span></span>; }

export interface ModalProps { open: boolean; onClose: () => void; title: string; children: ReactNode; className?: string; closeLabel?: string; }
function DialogFrame({ open, onClose, title, children, className = '', closeLabel = 'Close', drawer = false }: ModalProps & { drawer?: boolean }) {
  const id = useId(); const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    panel.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
      if (event.key === 'Tab' && panel.current) {
        const items = panel.current.querySelectorAll<HTMLElement>('a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])');
        if (!items.length) { event.preventDefault(); panel.current.focus(); return; }
        const first = items[0], last = items[items.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => { document.removeEventListener('keydown', onKeyDown); previous?.focus(); };
  }, [open, onClose]);
  if (!open) return null;
  return <div className="hs-overlay" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><section ref={panel} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby={id} className={`hs-dialog ${drawer ? 'hs-dialog--drawer' : ''} ${className}`}><header className="hs-row" style={{ justifyContent: 'space-between' }}><h2 id={id} className="hs-title">{title}</h2><button type="button" className="hs-icon-button" aria-label={closeLabel} onClick={onClose}>×</button></header><div>{children}</div></section></div>;
}
export function Modal(props: ModalProps) { return <DialogFrame {...props} />; }
export function Drawer(props: ModalProps) { return <DialogFrame {...props} drawer />; }

export interface TabsProps { items: Array<{ id: string; label: string; content: ReactNode }>; value: string; onChange: (value: string) => void; label?: string; }
export function Tabs({ items, value, onChange, label = 'Tabs' }: TabsProps) { const base = useId(); const focusTab = (event: React.KeyboardEvent<HTMLDivElement>) => { const tabs = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]')); const current = tabs.indexOf(event.target as HTMLButtonElement); const next = event.key === 'ArrowRight' ? (current + 1) % tabs.length : event.key === 'ArrowLeft' ? (current - 1 + tabs.length) % tabs.length : -1; if (next >= 0) { event.preventDefault(); tabs[next].focus(); onChange(items[next].id); } }; return <div><div role="tablist" aria-label={label} className="hs-row" onKeyDown={focusTab}>{items.map((item) => <button key={item.id} id={`${base}-${item.id}`} type="button" role="tab" aria-selected={value === item.id} aria-controls={`${base}-panel`} tabIndex={value === item.id ? 0 : -1} className={`hs-button ${value === item.id ? '' : 'hs-button--tertiary'}`} onClick={() => onChange(item.id)}>{item.label}</button>)}</div><div id={`${base}-panel`} role="tabpanel" aria-labelledby={`${base}-${value}`} tabIndex={0}>{items.find((item) => item.id === value)?.content}</div></div>; }

export interface AccordionProps extends HTMLAttributes<HTMLDetailsElement> { title: string; children: ReactNode; defaultOpen?: boolean; }
export function Accordion({ title, children, defaultOpen, className = '', ...props }: AccordionProps) { return <details {...props} open={defaultOpen} className={`hs-card ${className}`}><summary>{title}</summary><div>{children}</div></details>; }

export interface DropdownProps { label: string; options: Array<{ label: string; value: string; disabled?: boolean }>; onSelect: (value: string) => void; }
export function Dropdown({ label, options, onSelect }: DropdownProps) { return <details className="hs-dropdown"><summary className="hs-button hs-button--secondary">{label}</summary><div role="group" aria-label={label} className="hs-dropdown-menu">{options.map((option) => <button type="button" key={option.value} disabled={option.disabled} className="hs-dropdown-item" onClick={(event) => { onSelect(option.value); (event.currentTarget.closest('details') as HTMLDetailsElement | null)?.removeAttribute('open'); }}>{option.label}</button>)}</div></details>; }

export interface FieldProps { label: string; hint?: string; error?: string; id?: string; }
export interface InputProps extends InputHTMLAttributes<HTMLInputElement>, FieldProps {}
export function Input({ label, hint, error, id, className = '', ...props }: InputProps) { const generated = useId(); const fieldId = id ?? generated; return <label className="hs-field" htmlFor={fieldId}><span className="hs-label">{label}</span><input {...props} id={fieldId} className={`hs-control ${className}`} aria-invalid={error ? true : props['aria-invalid']} aria-describedby={error || hint ? `${fieldId}-help` : undefined} />{(error || hint) && <span id={`${fieldId}-help`} className={error ? 'hs-error' : 'hs-help'}>{error ?? hint}</span>}</label>; }
export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement>, FieldProps {}
export function Textarea({ label, hint, error, id, className = '', ...props }: TextareaProps) { const generated = useId(); const fieldId = id ?? generated; return <label className="hs-field" htmlFor={fieldId}><span className="hs-label">{label}</span><textarea {...props} id={fieldId} className={`hs-control ${className}`} aria-invalid={error ? true : props['aria-invalid']} aria-describedby={error || hint ? `${fieldId}-help` : undefined} />{(error || hint) && <span id={`${fieldId}-help`} className={error ? 'hs-error' : 'hs-help'}>{error ?? hint}</span>}</label>; }
export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement>, FieldProps { options: Array<{ label: string; value: string; disabled?: boolean }>; }
export function Select({ label, hint, error, id, options, className = '', ...props }: SelectProps) { const generated = useId(); const fieldId = id ?? generated; return <label className="hs-field" htmlFor={fieldId}><span className="hs-label">{label}</span><select {...props} id={fieldId} className={`hs-control ${className}`} aria-invalid={error ? true : props['aria-invalid']} aria-describedby={error || hint ? `${fieldId}-help` : undefined}>{options.map((option) => <option key={option.value} value={option.value} disabled={option.disabled}>{option.label}</option>)}</select>{(error || hint) && <span id={`${fieldId}-help`} className={error ? 'hs-error' : 'hs-help'}>{error ?? hint}</span>}</label>; }

export interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> { label: string; description?: string; }
export function Checkbox({ label, description, className = '', ...props }: CheckboxProps) { const id = useId(); return <label className={`hs-choice ${className}`} htmlFor={id}><input {...props} id={id} type="checkbox" /> <span><strong>{label}</strong>{description && <small className="hs-help">{description}</small>}</span></label>; }
export interface RadioGroupProps { name: string; label: string; value: string; options: Array<{ label: string; value: string; disabled?: boolean }>; onChange: (value: string) => void; }
export function RadioGroup({ name, label, value, options, onChange }: RadioGroupProps) { return <fieldset className="hs-fieldset"><legend className="hs-label">{label}</legend>{options.map((option) => <label className="hs-choice" key={option.value}><input type="radio" name={name} value={option.value} checked={value === option.value} disabled={option.disabled} onChange={() => onChange(option.value)} />{option.label}</label>)}</fieldset>; }
export interface SwitchProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> { label: string; }
export function Switch({ label, className = '', ...props }: SwitchProps) { const id = useId(); return <label className={`hs-switch ${className}`} htmlFor={id}><input {...props} id={id} type="checkbox" role="switch" /><span className="hs-switch-track" aria-hidden="true" /><span>{label}</span></label>; }

export interface ProgressBarProps { value: number; max?: number; label: string; }
export function ProgressBar({ value, max = 100, label }: ProgressBarProps) { const safeMax = Math.max(1, max); const safeValue = Math.min(safeMax, Math.max(0, value)); return <div className="hs-stack"><div className="hs-row" style={{ justifyContent: 'space-between' }}><span>{label}</span><span>{Math.round(safeValue / safeMax * 100)}%</span></div><div className="hs-progress" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={safeMax} aria-valuenow={safeValue}><span style={{ width: `${safeValue / safeMax * 100}%` }} /></div></div>; }
export interface CircularProgressProps { value: number; max?: number; label: string; size?: number; }
export function CircularProgress({ value, max = 100, label, size = 56 }: CircularProgressProps) { const safeMax = Math.max(1, max); const percent = Math.min(100, Math.max(0, value / safeMax * 100)); const radius = 22; const circumference = 2 * Math.PI * radius; return <svg className="hs-circular-progress" style={{ '--hs-ring-circumference': circumference } as CSSProperties} width={size} height={size} viewBox="0 0 56 56" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={safeMax} aria-valuenow={Math.min(safeMax, Math.max(0, value))}><circle cx="28" cy="28" r={radius} fill="none" stroke="var(--hs-color-primary-soft)" strokeWidth="6" /><circle cx="28" cy="28" r={radius} fill="none" stroke="var(--hs-color-primary)" strokeWidth="6" strokeLinecap="round" strokeDasharray={circumference} strokeDashoffset={circumference * (1 - percent / 100)} transform="rotate(-90 28 28)" /><text x="28" y="32" textAnchor="middle" fontSize="11" fill="currentColor">{Math.round(percent)}%</text></svg>; }
export interface SkeletonProps extends HTMLAttributes<HTMLDivElement> { label?: string; }
export function Skeleton({ label = 'Loading', className = '', ...props }: SkeletonProps) { return <div {...props} className={`hs-skeleton ${className}`} role="status" aria-label={label} aria-busy="true" />; }
export interface ToastProps { title: string; message?: string; onClose?: () => void; tone?: 'status' | 'alert'; }
export function Toast({ title, message, onClose, tone = 'status' }: ToastProps) { return <div className="hs-toast" role={tone === 'alert' ? 'alert' : 'status'}><div className="hs-row" style={{ justifyContent: 'space-between' }}><strong>{title}</strong>{onClose && <button type="button" className="hs-icon-button" aria-label="Dismiss notification" onClick={onClose}>×</button>}</div>{message && <p className="hs-copy">{message}</p>}</div>; }
export interface EmptyStateProps { title: string; description?: string; action?: ReactNode; icon?: ReactNode; }
export function EmptyState({ title, description, action, icon }: EmptyStateProps) { return <section className="hs-empty" aria-live="polite">{icon && <div aria-hidden="true">{icon}</div>}<h2 className="hs-title">{title}</h2>{description && <p className="hs-copy">{description}</p>}{action}</section>; }
export interface LoadingStateProps { label?: string; }
export function LoadingState({ label = 'Loading' }: LoadingStateProps) { return <div role="status" aria-live="polite" className="hs-loading"><span className="hs-spinner" aria-hidden="true" />{label}</div>; }
export interface ErrorStateProps { title?: string; message: string; onRetry?: () => void; }
export function ErrorState({ title = 'Something went wrong', message, onRetry }: ErrorStateProps) { return <section role="alert" className="hs-error-state"><h2 className="hs-title">{title}</h2><p className="hs-copy">{message}</p>{onRetry && <button className="hs-button hs-button--secondary" type="button" onClick={onRetry}>Try again</button>}</section>; }

export interface FeatureHighlightsProps {
  items?: Array<{ title: string; description: string; icon?: ReactNode }>;
}
export function FeatureHighlights({
  items = [
    {
      title: 'Encrypted & Private',
      description: 'Zero raw Aadhaar storage',
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
      ),
    },
    {
      title: 'Eligibility Engine',
      description: 'Transparent criteria scoring',
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>
      ),
    },
    {
      title: 'Official Sources',
      description: 'Verified gazette portals',
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16"/><path d="M16 21h5v-5"/></svg>
      ),
    },
  ],
}: FeatureHighlightsProps) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1rem', width: '100%' }}>
      {items.map((item) => (
        <div key={item.title} className="hs-card" style={{ padding: '1rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div style={{ width: 40, height: 40, borderRadius: 12, background: 'var(--fmy-color-lavender-50)', color: 'var(--fmy-brand-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.25rem', flexShrink: 0 }}>
            {item.icon}
          </div>
          <div>
            <strong style={{ fontSize: '0.9rem', color: 'var(--hs-color-ink)', display: 'block', lineHeight: 1.2 }}>{item.title}</strong>
            <span style={{ fontSize: '0.75rem', color: 'var(--hs-color-muted)' }}>{item.description}</span>
          </div>
        </div>
      ))}
    </div>
  );
}
