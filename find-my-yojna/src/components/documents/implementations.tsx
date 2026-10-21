import { useId, type ChangeEvent, type ReactNode } from 'react';

export interface DocumentUploadZoneProps { onFilesSelected: (files: FileList) => void; accept?: string; multiple?: boolean; disabled?: boolean; label?: string; description?: string; icon?: ReactNode; }
export function DocumentUploadZone({
  onFilesSelected,
  accept = '.pdf,.jpg,.jpeg,.png',
  multiple,
  disabled,
  label = 'Drag & drop your document or click to upload',
  description = 'PDF, JPG, PNG • Max 10MB',
  icon,
}: DocumentUploadZoneProps) {
  const id = useId();
  return (
    <label htmlFor={id} className={`hs-dropzone ${disabled ? 'hs-disabled' : ''}`} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.5rem' }}>
      <div
        style={{
          width: 52,
          height: 52,
          borderRadius: '50%',
          background: 'var(--fmy-color-sky-100)',
          color: 'var(--fmy-color-sky-600)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: '1.5rem',
          marginBottom: '0.25rem',
        }}
      >
        {icon ?? (
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
            <polyline points="17 8 12 3 7 8" />
            <line x1="12" y1="3" x2="12" y2="15" />
          </svg>
        )}
      </div>
      <strong style={{ fontSize: '0.95rem', color: 'var(--hs-color-ink)' }}>{label}</strong>
      <p className="hs-copy" style={{ fontSize: '0.8rem', margin: 0 }}>{description}</p>
      <input
        id={id}
        className="hs-visually-hidden"
        type="file"
        accept={accept}
        multiple={multiple}
        disabled={disabled}
        onChange={(event: ChangeEvent<HTMLInputElement>) => {
          if (event.target.files?.length) onFilesSelected(event.target.files);
        }}
      />
    </label>
  );
}
export interface DocumentCardProps { name: string; detail?: string; onRemove?: () => void; status?: ReactNode; }
export function DocumentCard({ name, detail, onRemove, status }: DocumentCardProps) { return <article className="hs-document-card"><span className="hs-file-icon" aria-hidden="true">▤</span><div className="hs-grow"><strong>{name}</strong>{detail && <p className="hs-help">{detail}</p>}{status}</div>{onRemove && <button type="button" className="hs-icon-button" aria-label={`Remove ${name}`} onClick={onRemove}>×</button>}</article>; }
export interface DocumentStatusProps { status: 'uploading' | 'uploaded' | 'processing' | 'verified' | 'rejected'; message?: string; }
export function DocumentStatus({ status, message }: DocumentStatusProps) { const tone = status === 'verified' || status === 'uploaded' ? 'success' : status === 'rejected' ? 'danger' : 'warning'; return <span className={`hs-badge hs-badge--${tone}`} aria-live="polite">{message ?? status}</span>; }
export interface ExtractedInformationReviewProps { fields: Array<{ id: string; label: string; value: string }>; onChange: (id: string, value: string) => void; onConfirm?: () => void; }
export function ExtractedInformationReview({ fields, onChange, onConfirm }: ExtractedInformationReviewProps) { return <form className="hs-stack" onSubmit={(event) => { event.preventDefault(); onConfirm?.(); }}>{fields.map((field) => <label key={field.id} className="hs-field"><span className="hs-label">{field.label}</span><input className="hs-control" value={field.value} onChange={(event) => onChange(field.id, event.target.value)} /></label>)}{onConfirm && <button className="hs-button" type="submit">Confirm details</button>}</form>; }
