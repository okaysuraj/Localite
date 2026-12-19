import { CalendarBlank, MapPin, Users, WarningCircle, CircleNotch, CaretRight } from '@phosphor-icons/react';
import { AuthMedia } from './AuthMedia';
import { formatDate } from '../utils/format';

export function Page({ title, eyebrow, subtitle, actions, children, maxWidth = 'max-w-4xl' }) {
  return (
    <div className={`mx-auto w-full ${maxWidth} px-4 py-6 sm:px-6 sm:py-8`}>
      {(title || eyebrow || subtitle || actions) && (
        <header className="mb-6 flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            {eyebrow && (
              <p className="mb-1 text-xs font-semibold tracking-[0.12em] text-accent uppercase">
                {eyebrow}
              </p>
            )}
            {title && (
              <h1 className="text-2xl font-bold tracking-tight text-fg sm:text-3xl">{title}</h1>
            )}
            {subtitle && <p className="mt-1.5 text-sm text-fg-muted sm:text-base">{subtitle}</p>}
          </div>
          {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
        </header>
      )}
      <div className="space-y-5">{children}</div>
    </div>
  );
}

export function Card({ className = '', children }) {
  return (
    <div className={`rounded-card border border-border bg-surface p-5 sm:p-6 ${className}`}>
      {children}
    </div>
  );
}

export function SectionHeader({ title, actionLabel, onAction }) {
  return (
    <div className="flex items-center justify-between gap-3 pt-2">
      <h2 className="text-lg font-semibold tracking-tight text-fg">{title}</h2>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="text-sm font-semibold text-accent hover:text-accent-hover transition"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

export function Button({
  variant = 'primary',
  size = 'md',
  busy = false,
  disabled = false,
  className = '',
  children,
  ...props
}) {
  const styles = {
    primary: 'bg-accent text-white hover:bg-accent-hover border border-transparent',
    secondary: 'bg-surface text-fg border border-border hover:bg-bg-subtle',
    danger: 'bg-error text-white hover:opacity-90 border border-transparent',
    'danger-outline': 'bg-surface text-error border border-error/30 hover:bg-error-subtle',
    ghost: 'bg-transparent text-fg-muted hover:text-fg hover:bg-bg-subtle border border-transparent',
  };
  const sizes = {
    sm: 'px-3.5 py-2 text-xs rounded-xl min-h-[36px]',
    md: 'px-4 py-2.5 text-sm rounded-btn min-h-[44px]',
    lg: 'px-5 py-3 text-base rounded-btn min-h-[48px]',
  };
  return (
    <button
      disabled={disabled || busy}
      className={`inline-flex items-center justify-center gap-2 font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${styles[variant]} ${sizes[size]} ${className}`}
      {...props}
    >
      {busy && <CircleNotch size={16} className="animate-spin" />}
      {children}
    </button>
  );
}

export function Field({ label, hint, className = '', ...props }) {
  return (
    <label className={`block space-y-1.5 ${className}`}>
      {label && <span className="block text-sm font-medium text-fg">{label}</span>}
      <input
        className="w-full rounded-input border border-border bg-surface px-3.5 py-2.5 text-sm text-fg placeholder:text-fg-faint focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/15 disabled:bg-bg-subtle disabled:opacity-60"
        {...props}
      />
      {hint && <span className="block text-xs text-fg-muted">{hint}</span>}
    </label>
  );
}

export function TextArea({ label, hint, className = '', ...props }) {
  return (
    <label className={`block space-y-1.5 ${className}`}>
      {label && <span className="block text-sm font-medium text-fg">{label}</span>}
      <textarea
        className="w-full rounded-input border border-border bg-surface px-3.5 py-2.5 text-sm text-fg placeholder:text-fg-faint focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/15 disabled:bg-bg-subtle disabled:opacity-60"
        {...props}
      />
      {hint && <span className="block text-xs text-fg-muted">{hint}</span>}
    </label>
  );
}

export function Toggle({ label, description, checked, onChange, disabled }) {
  return (
    <div className="flex items-start justify-between gap-4 py-3">
      <div className="min-w-0">
        <p className="text-sm font-medium text-fg">{label}</p>
        {description && <p className="mt-0.5 text-xs text-fg-muted">{description}</p>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-6 w-11 shrink-0 rounded-full border-2 border-transparent transition-colors disabled:opacity-50 ${
          checked ? 'bg-accent' : 'bg-border'
        }`}
      >
        <span
          className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
            checked ? 'translate-x-5' : 'translate-x-0'
          }`}
        />
      </button>
    </div>
  );
}

export function SegmentedControl({ options, value, onChange, label }) {
  return (
    <div
      role="tablist"
      aria-label={label}
      className="inline-flex w-full rounded-2xl bg-bg-subtle p-1 sm:w-auto"
    >
      {options.map((option) => {
        const active = value === option.value;
        return (
          <button
            key={String(option.value)}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(option.value)}
            className={`flex-1 rounded-xl px-4 py-2 text-sm font-semibold transition sm:flex-none ${
              active ? 'bg-surface text-fg shadow-sm' : 'text-fg-muted hover:text-fg'
            }`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

export function StepProgress({ steps, current }) {
  return (
    <div className="flex items-center gap-2">
      {steps.map((label, index) => (
        <div key={label} className="flex-1 space-y-1.5">
          <div
            className={`h-1.5 rounded-full transition-colors ${
              index <= current ? 'bg-accent' : 'bg-bg-subtle'
            }`}
          />
          <p
            className={`text-xs font-medium ${
              index === current ? 'text-fg' : 'text-fg-faint'
            }`}
          >
            {label}
          </p>
        </div>
      ))}
    </div>
  );
}

export function Avatar({ user, size = 'md', className = '' }) {
  const sizes = {
    sm: 'h-9 w-9 text-xs',
    md: 'h-11 w-11 text-sm',
    lg: 'h-16 w-16 text-lg',
    xl: 'h-24 w-24 text-2xl',
  };
  const name = user?.username || user?.name || '?';
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');

  const fallback = (
    <div
      className={`flex shrink-0 items-center justify-center rounded-full bg-accent-subtle font-semibold text-accent ${sizes[size]} ${className}`}
    >
      {initials || '?'}
    </div>
  );

  if (!user?.profilePhotoUrl) return fallback;
  return (
    <AuthMedia
      src={user.profilePhotoUrl}
      alt={name}
      fallback={fallback}
      className={`shrink-0 rounded-full object-cover border border-border ${sizes[size]} ${className}`}
    />
  );
}

export function Badge({ tone = 'accent', children }) {
  const tones = {
    accent: 'bg-accent-subtle text-accent',
    blue: 'bg-blue-subtle text-blue',
    orange: 'bg-orange-subtle text-orange',
    error: 'bg-error-subtle text-error',
    neutral: 'bg-bg-subtle text-fg-muted',
  };
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${tones[tone]}`}>
      {children}
    </span>
  );
}

export function ErrorBanner({ message, onRetry }) {
  if (!message) return null;
  return (
    <div
      role="alert"
      className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-error/25 bg-error-subtle px-4 py-3 text-sm text-error"
    >
      <span className="flex items-center gap-2">
        <WarningCircle size={18} className="shrink-0" />
        <span>{message}</span>
      </span>
      {onRetry && (
        <Button variant="secondary" size="sm" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}

export function EmptyState({ icon: Icon, title, detail, actionLabel, onAction }) {
  return (
    <Card className="flex flex-col items-center justify-center py-12 text-center">
      {Icon && (
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-accent-subtle text-accent">
          <Icon size={24} />
        </div>
      )}
      <h3 className="text-base font-semibold text-fg">{title}</h3>
      {detail && <p className="mt-1 max-w-md text-sm text-fg-muted">{detail}</p>}
      {actionLabel && onAction && (
        <Button variant="secondary" size="sm" onClick={onAction} className="mt-4">
          {actionLabel}
        </Button>
      )}
    </Card>
  );
}

export function LoadingState({ label = 'Loading...' }) {
  return (
    <div className="flex items-center justify-center gap-2 py-12 text-sm text-fg-muted">
      <CircleNotch size={18} className="animate-spin text-accent" />
      <span>{label}</span>
    </div>
  );
}

export function ResourceState({ resource, empty, children }) {
  if (resource.loading && resource.data === undefined) return <LoadingState />;
  if (resource.error && resource.data === undefined) {
    return <ErrorBanner message={resource.error} onRetry={resource.reload} />;
  }
  if (empty) {
    return (
      <>
        {resource.error && <ErrorBanner message={resource.error} onRetry={resource.reload} />}
        <EmptyState {...empty} />
      </>
    );
  }
  return (
    <>
      {resource.error && <ErrorBanner message={resource.error} onRetry={resource.reload} />}
      {children}
    </>
  );
}

export function EventCard({ event, onClick }) {
  const paid = Number(event.cost) > 0;
  return (
    <button
      type="button"
      onClick={onClick}
      className="group w-full overflow-hidden rounded-card border border-border bg-surface text-left transition hover:border-accent/40 hover:shadow-sm"
    >
      {event.imageUrl && (
        <div className="aspect-[16/9] w-full overflow-hidden bg-bg-subtle">
          <AuthMedia
            src={event.imageUrl}
            alt={event.title}
            className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.02]"
          />
        </div>
      )}
      <div className="p-5">
        <div className="mb-2 flex flex-wrap items-center gap-2">
          {event.category && <Badge tone="accent">{event.category}</Badge>}
          {event.eventType && event.eventType !== 'Public' && (
            <Badge tone="blue">{event.eventType}</Badge>
          )}
          <Badge tone={paid ? 'orange' : 'neutral'}>
            {paid ? `$${event.cost} · Booking unavailable` : 'Free'}
          </Badge>
        </div>
        <h3 className="text-lg font-semibold tracking-tight text-fg group-hover:text-accent transition">
          {event.title}
        </h3>
        <div className="mt-3 space-y-1.5 text-sm text-fg-muted">
          <p className="flex items-center gap-2">
            <CalendarBlank size={16} className="shrink-0 text-accent" />
            <span className="truncate">{formatDate(event.date)}</span>
          </p>
          <p className="flex items-center gap-2">
            <MapPin size={16} className="shrink-0 text-accent" />
            <span className="truncate">{event.location}</span>
          </p>
          <p className="flex items-center gap-2">
            <Users size={16} className="shrink-0 text-accent" />
            <span>
              {event.attendees ?? 0} attending
              {event.maxAttendees > 0 ? ` · ${event.maxAttendees} max` : ''}
            </span>
          </p>
        </div>
      </div>
    </button>
  );
}

export function SettingRow({ icon: Icon, title, detail, tone = 'accent', trailing, onClick, last }) {
  const tints = {
    accent: 'bg-accent-subtle text-accent',
    blue: 'bg-blue-subtle text-blue',
    orange: 'bg-orange-subtle text-orange',
    error: 'bg-error-subtle text-error',
  };
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex w-full items-center gap-3.5 px-5 py-3.5 text-left transition hover:bg-bg-subtle/60 ${
        last ? '' : 'border-b border-border'
      }`}
    >
      {Icon && (
        <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${tints[tone]}`}>
          <Icon size={19} />
        </span>
      )}
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-fg">{title}</p>
        {detail && <p className="truncate text-xs text-fg-muted">{detail}</p>}
      </div>
      {trailing || <CaretRight size={16} className="shrink-0 text-fg-faint" />}
    </button>
  );
}

export function GroupedList({ title, children }) {
  return (
    <div className="space-y-2">
      {title && (
        <h3 className="px-1 text-xs font-semibold tracking-[0.08em] text-fg-muted uppercase">
          {title}
        </h3>
      )}
      <div className="overflow-hidden rounded-card border border-border bg-surface">{children}</div>
    </div>
  );
}

export function ConfirmDialog({ open, title, message, confirmLabel = 'Confirm', danger = false, busy = false, onConfirm, onCancel }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-fg/40 p-4 backdrop-blur-xs">
      <div
        role="dialog"
        aria-modal="true"
        className="w-full max-w-md rounded-card border border-border bg-surface p-6 shadow-xl"
      >
        <h3 className="text-lg font-semibold text-fg">{title}</h3>
        <p className="mt-2 text-sm text-fg-muted">{message}</p>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="secondary" disabled={busy} onClick={onCancel}>
            Cancel
          </Button>
          <Button variant={danger ? 'danger' : 'primary'} busy={busy} onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
