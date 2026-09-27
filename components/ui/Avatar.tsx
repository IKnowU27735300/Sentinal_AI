import React from 'react';

export interface AvatarProps extends React.HTMLAttributes<HTMLDivElement> {
  src?: string;
  alt?: string;
  fallback?: React.ReactNode;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  shape?: 'circle' | 'square';
  status?: 'online' | 'offline' | 'busy' | 'away';
}

export const Avatar = React.forwardRef<HTMLDivElement, AvatarProps>(
  ({ src, alt, fallback, size = 'md', shape = 'circle', status, className = '', ...props }, ref) => {
    const sizeStyles = {
      xs: 'w-6 h-6 text-[10px]',
      sm: 'w-8 h-8 text-xs',
      md: 'w-10 h-10 text-sm',
      lg: 'w-12 h-12 text-base',
      xl: 'w-16 h-16 text-lg',
    };

    const statusSize = {
      xs: 'w-1.5 h-1.5',
      sm: 'w-2 h-2',
      md: 'w-2.5 h-2.5',
      lg: 'w-3 h-3',
      xl: 'w-4 h-4',
    };

    const statusColors = {
      online: 'bg-emerald-500',
      offline: 'bg-gray-500',
      busy: 'bg-red-500',
      away: 'bg-amber-500',
    };

    const shapeStyle = shape === 'circle' ? 'rounded-full' : 'rounded-xl';

    return (
      <div ref={ref} className={`relative inline-flex ${className}`} {...props}>
        <div className={`${sizeStyles[size]} ${shapeStyle} bg-gray-800 border border-gray-700 overflow-hidden flex items-center justify-center`}>
          {src ? (
            <img src={src} alt={alt || ''} className="w-full h-full object-cover" />
          ) : fallback ? (
            <span className="text-gray-400 font-medium">{fallback}</span>
          ) : (
            <svg className="w-full h-full text-gray-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <circle cx="12" cy="8" r="4" />
              <path d="M4 20c0-4 4-6 8-6s8 2 8 6" />
            </svg>
          )}
        </div>
        {status && (
          <span
            className={`
              absolute bottom-0 right-0 ${statusSize[size]} rounded-full border-2 border-gray-900
              ${statusColors[status]}
            `}
            aria-label={status}
          />
        )}
      </div>
    );
  }
);

Avatar.displayName = 'Avatar';

export interface AvatarGroupProps extends React.HTMLAttributes<HTMLDivElement> {
  avatars: Array<{ src?: string; alt?: string; fallback?: React.ReactNode }>;
  max?: number;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
}

export const AvatarGroup: React.FC<AvatarGroupProps> = ({
  avatars,
  max = 5,
  size = 'md',
  className = '',
  ...props
}) => {
  const visibleAvatars = avatars.slice(0, max);
  const remaining = avatars.length - max;

  const sizeStyles = {
    xs: '-ml-1',
    sm: '-ml-2',
    md: '-ml-2.5',
    lg: '-ml-3',
    xl: '-ml-4',
  };

  return (
    <div className={`flex ${className}`} {...props}>
      {visibleAvatars.map((avatar, index) => (
        <Avatar
          key={index}
          src={avatar.src}
          alt={avatar.alt}
          fallback={avatar.fallback}
          size={size}
          className={index > 0 ? sizeStyles[size] : ''}
        />
      ))}
      {remaining > 0 && (
        <div
          className={`${sizeStyles[size]} ${sizeStyles[size].replace('w-', 'w-').replace('h-', 'h-')} ${sizeStyles[size].replace('text-', 'text-')} bg-gray-700 border-2 border-gray-900 rounded-full flex items-center justify-center font-medium text-gray-300`}
        >
          +{remaining}
        </div>
      )}
    </div>
  );
};