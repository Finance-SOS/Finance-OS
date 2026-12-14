import React, { useEffect } from 'react';
import { CustomCategory } from '../../lib/settings';
import { ColorPickerModal } from './ColorPickerModal';
import { IconPickerModal } from './IconPickerModal';

interface SettingsModalsProps {
  showLogoutConfirm: boolean;
  onCloseLogoutConfirm: () => void;
  onConfirmTerminateSession: () => void;
  iconPickerCatId: string | null;
  selectedCategoryForIcon: CustomCategory | null;
  onCloseIconPicker: () => void;
  colorPickerCatId: string | null;
  selectedCategoryForColor: CustomCategory | null;
  onCloseColorPicker: () => void;
  onUpdateCategory: (id: string, field: keyof CustomCategory, value: string) => void;
}

export const SettingsModals: React.FC<SettingsModalsProps> = ({
  showLogoutConfirm,
  onCloseLogoutConfirm,
  onConfirmTerminateSession,
  iconPickerCatId,
  selectedCategoryForIcon,
  onCloseIconPicker,
  colorPickerCatId,
  selectedCategoryForColor,
  onCloseColorPicker,
  onUpdateCategory,
}) => {
  useEffect(() => {
    if (!showLogoutConfirm) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onCloseLogoutConfirm();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showLogoutConfirm, onCloseLogoutConfirm]);

  return (
  <>
    {/* Modal de confirmação de encerramento de sessão (substitui window.confirm) */}
    {showLogoutConfirm && (
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="logout-confirm-title"
        onClick={onCloseLogoutConfirm}
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="bg-white dark:bg-[#13151a] border border-zinc-200 dark:border-[#242730] rounded-2xl max-w-sm w-full p-5 shadow-2xl space-y-4"
        >
          <h3 id="logout-confirm-title" className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            Encerrar sessão ativa?
          </h3>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Você precisará informar suas credenciais novamente para acessar sua conta.
          </p>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onCloseLogoutConfirm}
              className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-zinc-100 dark:bg-[#1c2028] text-zinc-700 dark:text-zinc-300 cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={onConfirmTerminateSession}
              className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white cursor-pointer"
            >
              Encerrar Sessão
            </button>
          </div>
        </div>
      </div>
    )}

    {/* Floating Icon Picker Modal */}
    {iconPickerCatId && (
      <IconPickerModal
        category={selectedCategoryForIcon}
        onClose={onCloseIconPicker}
        onSelectIcon={(iconName) => {
          onUpdateCategory(iconPickerCatId, 'icon', iconName);
          onCloseIconPicker();
        }}
      />
    )}

    {/* Floating Color Picker Modal (Visual Palettes) */}
    {colorPickerCatId && (
      <ColorPickerModal
        category={selectedCategoryForColor}
        onClose={onCloseColorPicker}
        onSelectColor={(colorHex) => {
          onUpdateCategory(colorPickerCatId, 'color', colorHex);
        }}
      />
    )}
  </>
  );
};
