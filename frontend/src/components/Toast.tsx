import { create } from 'zustand';
import { X, CheckCircle, AlertCircle, Info, AlertTriangle } from 'lucide-react';
import { useEffect, useState } from 'react';

export type ToastType = 'success' | 'error' | 'info' | 'warning';

interface Toast {
  id: string;
  type: ToastType;
  message: string;
  duration?: number;
}

interface ToastStore {
  toasts: Toast[];
  addToast: (toast: Omit<Toast, 'id'>) => void;
  removeToast: (id: string) => void;
}

export const useToastStore = create<ToastStore>((set) => ({
  toasts: [],
  addToast: (toast) => {
    const id = Math.random().toString(36).substr(2, 9);
    set((state) => ({
      toasts: [...state.toasts, { ...toast, id }],
    }));
    
    // Auto remove after duration
    const duration = toast.duration || 4000;
    setTimeout(() => {
      set((state) => ({
        toasts: state.toasts.filter((t) => t.id !== id),
      }));
    }, duration);
  },
  removeToast: (id) => {
    set((state) => ({
      toasts: state.toasts.filter((t) => t.id !== id),
    }));
  },
}));

// Helper functions for easy toast access
export const toast = {
  success: (message: string, duration?: number) => 
    useToastStore.getState().addToast({ type: 'success', message, duration }),
  error: (message: string, duration?: number) => 
    useToastStore.getState().addToast({ type: 'error', message, duration }),
  info: (message: string, duration?: number) => 
    useToastStore.getState().addToast({ type: 'info', message, duration }),
  warning: (message: string, duration?: number) => 
    useToastStore.getState().addToast({ type: 'warning', message, duration }),
};

const toastConfig = {
  success: {
    icon: CheckCircle,
    bgGradient: 'from-green-50 to-emerald-50',
    borderColor: 'border-green-200',
    iconColor: 'text-green-500',
    titleColor: 'text-green-800',
  },
  error: {
    icon: AlertCircle,
    bgGradient: 'from-red-50 to-rose-50',
    borderColor: 'border-red-200',
    iconColor: 'text-red-500',
    titleColor: 'text-red-800',
  },
  info: {
    icon: Info,
    bgGradient: 'from-blue-50 to-cyan-50',
    borderColor: 'border-blue-200',
    iconColor: 'text-blue-500',
    titleColor: 'text-blue-800',
  },
  warning: {
    icon: AlertTriangle,
    bgGradient: 'from-amber-50 to-yellow-50',
    borderColor: 'border-amber-200',
    iconColor: 'text-amber-500',
    titleColor: 'text-amber-800',
  },
};

function ToastItem({ toast }: { toast: Toast }) {
  const [isExiting, setIsExiting] = useState(false);
  const config = toastConfig[toast.type];
  const Icon = config.icon;
  
  const handleRemove = () => {
    setIsExiting(true);
    setTimeout(() => {
      useToastStore.getState().removeToast(toast.id);
    }, 200);
  };
  
  useEffect(() => {
    return () => {
      // Cleanup on unmount
    };
  }, []);
  
  return (
    <div 
      className={`
        relative flex items-start gap-3 p-4 rounded-xl border shadow-lg backdrop-blur-sm
        bg-gradient-to-r ${config.bgGradient} ${config.borderColor}
        ${isExiting ? 'toast-exit' : 'toast-enter'}
      `}
    >
      <Icon className={`w-5 h-5 flex-shrink-0 mt-0.5 ${config.iconColor}`} />
      <p className={`text-sm font-medium ${config.titleColor} flex-1`}>
        {toast.message}
      </p>
      <button 
        onClick={handleRemove}
        className="text-slate-400 hover:text-slate-600 transition-colors"
      >
        <X className="w-4 h-4" />
      </button>
      
      {/* Progress bar */}
      <div className="absolute bottom-0 left-0 right-0 h-1 bg-slate-200/50 rounded-b-xl overflow-hidden">
        <div 
          className={`h-full bg-current opacity-30 ${config.iconColor.replace('text-', 'bg-')}`}
          style={{
            animation: `shrink ${toast.duration || 4000}ms linear forwards`,
          }}
        />
      </div>
      
      <style>{`
        @keyframes shrink {
          from { width: 100%; }
          to { width: 0%; }
        }
      `}</style>
    </div>
  );
}

export function ToastContainer() {
  const toasts = useToastStore((state) => state.toasts);
  
  if (toasts.length === 0) return null;
  
  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full">
      {toasts.map((t) => (
        <ToastItem key={t.id} toast={t} />
      ))}
    </div>
  );
}
