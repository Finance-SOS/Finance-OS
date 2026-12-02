import React from 'react';
import { Camera, Paperclip, X } from 'lucide-react';
import { isSafeRasterDataImage } from '../../lib/safeLinks';

interface AttachmentSectionProps {
  attachment: string;
  onAttachmentChange: (value: string) => void;
  uploadError: string | null;
  isUploading: boolean;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  onFileUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
}

export function AttachmentSection({
  attachment,
  onAttachmentChange,
  uploadError,
  isUploading,
  fileInputRef,
  onFileUpload,
}: AttachmentSectionProps) {
  return (
    <div>
      <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-widest mb-1.5">
        Comprovante / Recibo (Opcional)
      </label>

      {uploadError && (
        <p role="alert" className="text-xs font-semibold text-rose-600 dark:text-rose-400 mb-2">
          {uploadError}
        </p>
      )}

      {isSafeRasterDataImage(attachment) ? (
        <div className="relative w-fit group">
          <img
            src={attachment}
            alt="Anexo"
            className="h-20 w-32 rounded-2xl object-cover border border-white/40 shadow-md"
          />
          <button
            type="button"
            onClick={() => onAttachmentChange('')}
            className="absolute -top-2 -right-2 bg-rose-500 text-white rounded-full p-1 shadow-md hover:bg-rose-600 transition-all scale-90 group-hover:scale-100 cursor-pointer"
            title="Remover Imagem"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ) : (
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Paperclip className="absolute left-3.5 top-3 w-4 h-4 text-zinc-400 pointer-events-none" />
            <input
              value={attachment}
              onChange={(e) => onAttachmentChange(e.target.value)}
              className="w-full bg-white dark:bg-[#181b21] border border-zinc-300 dark:border-[#2f333e] rounded-2xl pl-9 pr-3 py-2.5 text-xs text-zinc-800 dark:text-white outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 dark:focus:border-indigo-500 shadow-xs"
              placeholder="Link do recibo ou anotações..."
              disabled={isUploading}
            />
          </div>

          <input
            type="file"
            accept="image/*"
            className="hidden"
            ref={fileInputRef}
            onChange={onFileUpload}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-2 bg-white dark:bg-[#1c2028] border border-zinc-200 dark:border-[#2f333e] text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-[#262a35] rounded-2xl px-4 py-2.5 text-xs font-semibold transition-all shrink-0 cursor-pointer shadow-xs"
            disabled={isUploading}
            title="Anexar Comprovante / Foto"
          >
            {isUploading ? (
              <span className="animate-spin w-4 h-4 border-2 border-indigo-600 border-t-transparent rounded-full" />
            ) : (
              <>
                <Camera className="w-4 h-4 text-indigo-500 shrink-0" />
                <span>
                  <span className="hidden sm:inline">Anexar </span>Foto
                </span>
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
}
