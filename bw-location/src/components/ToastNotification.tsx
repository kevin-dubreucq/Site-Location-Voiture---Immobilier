import React, { useEffect } from 'react';
import { CheckCircle2, Info, X } from 'lucide-react';

interface ToastProps {
  message: string | null;
  onClose: () => void;
}

export const ToastNotification: React.FC<ToastProps> = ({ message, onClose }) => {
  useEffect(() => {
    if (message) {
      const timer = setTimeout(() => {
        onClose();
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, [message, onClose]);

  if (!message) return null;

  return (
    <div className="fixed max-sm:top-20 max-sm:left-4 max-sm:right-4 sm:bottom-6 sm:right-6 z-50 animate-slideUp">
      <div className="bg-petrol-950 text-sand-50 px-4 py-3 rounded-2xl shadow-2xl border border-petrol-700 flex items-center gap-3 max-w-md">
        <CheckCircle2 className="w-4 h-4 text-terracotta-400 shrink-0" />
        <span className="text-xs font-medium">{message}</span>
        <button
          onClick={onClose}
          className="text-sand-400 hover:text-white p-1 max-sm:p-3 max-sm:-my-2 max-sm:-mr-2 rounded-lg ml-auto cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
