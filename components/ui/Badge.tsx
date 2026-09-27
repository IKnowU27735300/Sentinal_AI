import React from 'react';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'success' | 'warning' | 'danger' | 'info' | 'outline';
  size?: 'sm' | 'md';
  dot?: boolean;
}

export const Badge = React.forwardRef<HTMLSpanElement, BadgeProps>(
  ({ children, variant = 'default', size = 'md', dot = false, className = '', ...props }, ref) => {
    const variantStyles = {
      default: 'bg-gray-700 text-gray-200 border border-gray-600',
      success: 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40',
      warning: 'bg-amber-500/20 text-amber-400 border border-amber-500/40',
      danger: 'bg-red-500/20 text-red-400 border border-red-500/40',
      info: 'bg-blue-500/20 text-blue-400 border border-blue-500/40',
      outline: 'bg-transparent text-gray-300 border border-gray-600',
    };

    const sizeStyles = {
      sm: 'px-2 py-0.5 text-[10px] gap-1',
      md: 'px-2.5 py-1 text-xs gap-1.5',
    };

    return (
      <span
        ref={ref}
        className={`
          inline-flex items-center font-medium rounded-full
          ${variantStyles[variant]} ${sizeStyles[size]} ${className}
        `}
        {...props}
      >
        {dot && (
          <span className={`
            w-1.5 h-1.5 rounded-full
            ${variant === 'success' && 'bg-emerald-400'}
            ${variant === 'warning' && 'bg-amber-400'}
            ${variant === 'danger' && 'bg-red-400'}
            ${variant === 'info' && 'bg-blue-400'}
            ${variant === 'default' && 'bg-gray-400'}
            ${variant === 'outline' && 'bg-gray-400'}
          `} />
        )}
        {children}
      </span>
    );
  }
);

Badge.displayName = 'Badge';

export interface StatusIndicatorProps {
  status: 'healthy' | 'warning' | 'critical' | 'maintenance' | 'unknown';
  size?: 'sm' | 'md' | 'lg';
  label?: string;
}

export const StatusIndicator: React.FC<StatusIndicatorProps> = ({
  status,
  size = 'md',
  label,
}) => {
  const statusConfig = {
    healthy: { color: 'emerald', label: 'Healthy', pulse: true },
    warning: { color: 'amber', label: 'Degraded', pulse: false },
    critical: { color: 'red', label: 'Critical', pulse: true },
    maintenance: { color: 'blue', label: 'Maintenance', pulse: false },
    unknown: { color: 'gray', label: 'Unknown', pulse: false },
  };

  const config = statusConfig[status];
  const dotSize = size === 'sm' ? 'w-2 h-2' : size === 'md' ? 'w-2.5 h-2.5' : 'w-3 h-3';
  const textSize = size === 'sm' ? 'text-[10px]' : size === 'md' ? 'text-xs' : 'text-sm';

  return (
    <span className="inline-flex items-center gap-1.5">
      <span className={`
        ${dotSize} rounded-full bg-${config.color}-500
        ${config.pulse ? 'animate-ping' : ''}
      `} aria-hidden="true" />
      {label && <span className={`font-medium ${textSize} text-white`}>{label}</span>}
    </span>
  );
};