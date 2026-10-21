import type { ReactNode, FormEvent, CSSProperties } from 'react';
import type { OrbState } from '../../animations/motion-tokens';

export interface AIOrbProps { state?: OrbState; label?: string; size?: number; showRing?: boolean; }
export function AIOrb({ state = 'idle', label = 'Nova — Find My Yojna Assistant', size = 80, showRing = true }: AIOrbProps) {
  return (
    <div className="hs-orb-wrap">
      <div className={`hs-orb ${state === 'idle' ? '' : `hs-orb--${state}`}`} style={{ '--hs-orb-size': `${size}px` } as CSSProperties} role="img" aria-label={`${label}, ${state}`} />
      {showRing && <div className="hs-orb-ring" />}
    </div>
  );
}

export interface NovaAssistantCardProps { onAskNova?: () => void; title?: string; subtitle?: string; tagline?: string; }
export function NovaAssistantCard({ onAskNova, title = 'Nova', tagline = 'Your personal AI assistant', subtitle = 'Ask anything about government schemes...' }: NovaAssistantCardProps) {
  return (
    <div className="hs-nova-card" onClick={onAskNova} role="button" tabIndex={0} onKeyDown={(e) => { if (e.key === 'Enter') onAskNova?.(); }}>
      <AIOrb size={46} showRing={false} />
      <div className="hs-grow">
        <span style={{ fontSize: '0.75rem', color: 'var(--hs-color-muted)', fontWeight: 600, display: 'block' }}>{tagline}</span>
        <strong style={{ fontSize: '1.15rem', color: 'var(--hs-color-ink)', display: 'block', lineHeight: 1.2 }}>{title}</strong>
        <span style={{ fontSize: '0.85rem', color: 'var(--hs-color-muted)' }}>{subtitle}</span>
      </div>
      <button type="button" className="hs-icon-button" style={{ background: 'var(--fmy-gradient-brand)', color: 'white', borderRadius: '50%', width: '2.5rem', height: '2.5rem' }} aria-label="Open Nova assistant">
        →
      </button>
    </div>
  );
}
export interface AssistantGreetingProps { name?: string; title?: string; description?: string; }
export function AssistantGreeting({ name, title, description = 'How can Nova assist your welfare scheme discovery today?' }: AssistantGreetingProps) { return <header className="hs-greeting"><p className="hs-muted">Hello{name ? `, ${name}` : ''}</p><h1 className="hs-title">{title ?? description}</h1>{title && description && <p className="hs-copy">{description}</p>}</header>; }
export interface SuggestedPromptCardProps { prompt: string; onSelect: (prompt: string) => void; icon?: ReactNode; }
export function SuggestedPromptCard({ prompt, onSelect, icon }: SuggestedPromptCardProps) { return <button type="button" className="hs-prompt-card" onClick={() => onSelect(prompt)}>{icon && <span aria-hidden="true">{icon}</span>}<span>{prompt}</span><span aria-hidden="true">↗</span></button>; }
export interface SuggestedActionsProps { actions: Array<{ label: string; onSelect: () => void; disabled?: boolean }>; }
export function SuggestedActions({ actions }: SuggestedActionsProps) { return <div className="hs-row" aria-label="Suggested actions">{actions.map((action) => <button key={action.label} type="button" className="hs-button hs-button--secondary" disabled={action.disabled} onClick={action.onSelect}>{action.label}</button>)}</div>; }
export interface ChatMessageProps { role: 'assistant' | 'user'; content: ReactNode; timestamp?: string; }
export function ChatMessage({ role, content, timestamp }: ChatMessageProps) { return <article className={`hs-chat-message hs-chat-message--${role}`} aria-label={`${role === 'assistant' ? 'Assistant' : 'You'} message`}>{content}{timestamp && <time className="hs-message-time">{timestamp}</time>}</article>; }
export interface ChatComposerProps { value: string; onChange: (value: string) => void; onSubmit: (message: string) => void; placeholder?: string; disabled?: boolean; submitLabel?: string; }
export function ChatComposer({ value, onChange, onSubmit, placeholder = 'Ask Nova anything about schemes, eligibility, or application steps...', disabled, submitLabel = 'Send' }: ChatComposerProps) { const submit = (event: FormEvent) => { event.preventDefault(); const message = value.trim(); if (!disabled && message) onSubmit(message); }; return <form className="hs-composer" onSubmit={submit}><textarea className="hs-control" aria-label="Your message" value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} disabled={disabled} rows={2} /><button className="hs-send" type="submit" aria-label={submitLabel} disabled={disabled || !value.trim()}>➤</button></form>; }
export interface TypingIndicatorProps { label?: string; }
export function TypingIndicator({ label = 'Assistant is typing' }: TypingIndicatorProps) { return <div className="hs-typing" role="status" aria-label={label}><span /><span /><span /></div>; }
export interface MessageFeedbackProps {
  onFeedback: (feedback: 'positive' | 'negative') => void;
  disabled?: boolean;
}
export function MessageFeedback({ onFeedback, disabled }: MessageFeedbackProps) {
  return (
    <div className="hs-row" aria-label="Rate this answer">
      <button type="button" className="hs-icon-button" aria-label="Helpful" disabled={disabled} onClick={() => onFeedback('positive')}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 10v12"/><path d="M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2h0a3.13 3.13 0 0 1 3 3.88Z"/></svg>
      </button>
      <button type="button" className="hs-icon-button" aria-label="Not helpful" disabled={disabled} onClick={() => onFeedback('negative')}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M17 14V2"/><path d="M9 18.12 10 14H4.17a2 2 0 0 1-1.92-2.56l2.33-8A2 2 0 0 1 6.5 2H20a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-2.76a2 2 0 0 0-1.79 1.11L12 22h0a3.13 3.13 0 0 1-3-3.88Z"/></svg>
      </button>
    </div>
  );
}
export interface SourceCitationProps { label: string; href: string; excerpt?: string; }
export function SourceCitation({ label, href, excerpt }: SourceCitationProps) { return <a className="hs-citation" href={href}>{label}{excerpt && <span className="hs-help"> — {excerpt}</span>}</a>; }
