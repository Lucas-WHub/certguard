import { cn } from '../lib/utils';

interface LogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  showText?: boolean;
}

const sizeClasses = {
  sm: 'w-6 h-6',
  md: 'w-8 h-8',
  lg: 'w-10 h-10',
  xl: 'w-12 h-12',
};

const textSizeClasses = {
  sm: 'text-lg',
  md: 'text-xl',
  lg: 'text-2xl',
  xl: 'text-3xl',
};

export function Logo({ size = 'md', className, showText = true }: LogoProps) {
  return (
    <div className={cn('flex items-center gap-2', className)}>
      <div className="relative">
        {/* Gradient background circle */}
        <div className={cn(
          'rounded-xl bg-gradient-to-br from-blue-600 via-blue-500 to-cyan-500 flex items-center justify-center shadow-lg shadow-blue-500/25',
          sizeClasses[size]
        )}>
          {/* Shield icon */}
          <svg 
            viewBox="0 0 24 24" 
            fill="none" 
            className={cn(
              size === 'sm' && 'w-4 h-4',
              size === 'md' && 'w-5 h-5',
              size === 'lg' && 'w-6 h-6',
              size === 'xl' && 'w-7 h-7',
            )}
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path 
              d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" 
              className="text-white/90"
            />
            <path 
              d="M9 12l2 2 4-4" 
              className="text-white"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
        
        {/* Glow effect */}
        <div className={cn(
          'absolute -inset-1 bg-gradient-to-r from-blue-400 to-cyan-400 rounded-xl blur opacity-30',
          sizeClasses[size]
        )} />
      </div>
      
      {showText && (
        <span className={cn(
          'font-bold bg-gradient-to-r from-slate-900 to-slate-700 bg-clip-text text-transparent',
          textSizeClasses[size]
        )}>
          CertGuard
        </span>
      )}
    </div>
  );
}

// Simplified icon for use in smaller contexts
export function LogoIcon({ size = 'md', className }: { size?: 'sm' | 'md' | 'lg', className?: string }) {
  return (
    <div className={cn('relative', className)}>
      <div className={cn(
        'rounded-lg bg-gradient-to-br from-blue-600 via-blue-500 to-cyan-500 flex items-center justify-center',
        size === 'sm' && 'w-6 h-6',
        size === 'md' && 'w-8 h-8',
        size === 'lg' && 'w-10 h-10',
      )}>
        <svg 
          viewBox="0 0 24 24" 
          fill="none" 
          className={cn(
            size === 'sm' && 'w-3.5 h-3.5',
            size === 'md' && 'w-4.5 h-4.5',
            size === 'lg' && 'w-5.5 h-5.5',
          )}
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" className="text-white/90" />
          <path d="M9 12l2 2 4-4" className="text-white" />
        </svg>
      </div>
    </div>
  );
}
