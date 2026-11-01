import React from 'react';
import { AlertTriangle, X } from 'lucide-react';

interface ConfirmDialogProps {
  isOpen: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  isDestructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  isOpen,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  isDestructive = true,
  onConfirm,
  onCancel,
}) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#111215]/75 animate-in fade-in duration-150"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-[#FFFFFF] border border-[#E4E4DC] max-w-md w-full p-6 shadow-2xl relative text-left animate-in zoom-in-95 duration-150">
        <button
          onClick={onCancel}
          className="absolute top-4 right-4 text-[#8E8F96] hover:text-[#111215] p-1 cursor-pointer transition-colors"
          aria-label="Close dialog"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-start gap-4">
          <div
            className={`w-10 h-10 flex items-center justify-center shrink-0 border ${
              isDestructive
                ? 'bg-[#FDF2F0] border-[#F2C5C0] text-[#C93B2B]'
                : 'bg-[#F4F4EE] border-[#E4E4DC] text-[#111215]'
            }`}
          >
            <AlertTriangle className="w-5 h-5" />
          </div>

          <div className="flex-1 min-w-0">
            <h3 className="text-base font-semibold font-editorial-sans text-[#111215] tracking-tight">
              {title}
            </h3>
            <p className="mt-2 text-sm text-[#585960] leading-relaxed">
              {message}
            </p>

            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={onCancel}
                className="px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[#585960] hover:text-[#111215] hover:bg-[#F4F4EE] border border-[#E4E4DC] transition-colors cursor-pointer"
              >
                {cancelLabel}
              </button>
              <button
                type="button"
                onClick={onConfirm}
                className={`px-4 py-2 text-xs font-semibold uppercase tracking-wider text-white transition-colors cursor-pointer ${
                  isDestructive
                    ? 'bg-[#C93B2B] hover:bg-[#A82E20]'
                    : 'bg-[#111215] hover:bg-[#27282D]'
                }`}
              >
                {confirmLabel}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
