interface BadgeProps {
  variant?: 'default' | 'success' | 'warning' | 'error' | 'plex' | 'jellyfin';
  size?: 'sm' | 'md';
  children: React.ReactNode;
  className?: string;
}

export default function Badge({
  variant = 'default',
  size = 'sm',
  children,
  className = '',
}: BadgeProps) {
  const variantClasses = {
    default: 'bg-white/10 text-white',
    success: 'bg-success/20 text-success',
    warning: 'bg-warning/20 text-warning',
    error: 'bg-error/20 text-error',
    plex: 'bg-plex/20 text-plex',
    jellyfin: 'bg-jellyfin/20 text-jellyfin',
  };

  const sizeClasses = {
    sm: 'px-2 py-0.5 text-xs',
    md: 'px-2.5 py-1 text-sm',
  };

  return (
    <span
      className={`inline-flex items-center font-medium rounded-full ${variantClasses[variant]} ${sizeClasses[size]} ${className}`}
    >
      {children}
    </span>
  );
}

// Status badge with dot indicator
interface StatusBadgeProps {
  status: 'online' | 'offline' | 'pending' | 'active' | 'expired';
  label?: string;
}

export function StatusBadge({ status, label }: StatusBadgeProps) {
  const statusConfig = {
    online: { color: 'bg-success', text: label || 'En ligne' },
    offline: { color: 'bg-error', text: label || 'Hors ligne' },
    pending: { color: 'bg-warning', text: label || 'En attente' },
    active: { color: 'bg-success', text: label || 'Actif' },
    expired: { color: 'bg-error', text: label || 'Expiré' },
  };

  const config = statusConfig[status];

  return (
    <span className="inline-flex items-center gap-1.5 text-sm text-text-secondary">
      <span className={`w-2 h-2 rounded-full ${config.color}`} />
      {config.text}
    </span>
  );
}

// Platform badge
interface PlatformBadgeProps {
  platform: 'plex' | 'jellyfin';
  showLabel?: boolean;
}

export function PlatformBadge({ platform, showLabel = true }: PlatformBadgeProps) {
  const config = {
    plex: { color: 'bg-plex', text: 'Plex' },
    jellyfin: { color: 'bg-jellyfin', text: 'Jellyfin' },
  };

  const { color, text } = config[platform];

  return (
    <span className="inline-flex items-center gap-1.5">
      <span className={`w-3 h-3 rounded ${color}`} />
      {showLabel && <span className="text-sm text-white capitalize">{text}</span>}
    </span>
  );
}
