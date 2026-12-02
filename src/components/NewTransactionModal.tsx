import React from 'react';
import { motion } from 'motion/react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ChevronDown,
  Folder,
  Paperclip,
  Plus,
} from 'lucide-react';
import { Transaction, TransactionType } from '../types';
import { useTransactionForm } from './transaction-modal/useTransactionForm';
import { TransactionTypeHeader } from './transaction-modal/TransactionTypeHeader';
import { TransactionBasicFields } from './transaction-modal/TransactionBasicFields';
import { FolderSection } from './transaction-modal/FolderSection';
import { RecurrenceAndInstallmentSection } from './transaction-modal/RecurrenceAndInstallmentSection';
import { AttachmentSection } from './transaction-modal/AttachmentSection';
import { FormPreviewCard } from './transaction-modal/FormPreviewCard';

export interface NewTransactionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (tx: Transaction) => void;
  initialType?: TransactionType;
  transactions?: Transaction[];
}

export function NewTransactionModal({
  isOpen,
  onClose,
  onSave,
  initialType = 'expense',
  transactions = [],
}: NewTransactionModalProps) {
  const form = useTransactionForm({
    isOpen,
    onClose,
    onSave,
    initialType,
    transactions,
  });

  if (!isOpen) return null;

  const hasFolder = Boolean(form.effectiveGroup);
  const hasAttachment = Boolean(form.attachment.trim());

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="new-transaction-modal-title"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/65 backdrop-blur-xs transition-all overflow-y-auto"
    >
      <motion.div
        onClick={(e) => e.stopPropagation()}
        initial={{ opacity: 0, scale: 0.97, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.97, y: 20 }}
        transition={{ type: 'spring', stiffness: 400, damping: 32 }}
        className="relative modal-content bg-white dark:bg-[#13151a] border-t sm:border border-zinc-200/90 dark:border-[#242730] rounded-t-2xl sm:rounded-2xl max-w-xl w-full shadow-2xl overflow-hidden sm:my-auto flex flex-col max-h-[94dvh] sm:max-h-[90vh]"
      >
        <TransactionTypeHeader
          isIncome={form.isIncome}
          savedInSession={form.savedInSession}
          onTypeSelect={form.handleTypeSelect}
          onClose={onClose}
        />

        {/* Scrollable Form Body */}
        <form
          id="new-fatura-form"
          onSubmit={form.handleSubmit}
          noValidate
          className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4"
        >
          {/* Inline validation or batch-save confirmation */}
          {form.formError && (
            <div
              role="alert"
              className="flex items-center gap-2 px-3 py-2.5 rounded-xl bg-rose-500/10 border border-rose-500/25 text-xs font-semibold text-rose-700 dark:text-rose-300"
            >
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
              <span>{form.formError}</span>
            </div>
          )}

          {form.justSavedNotice && !form.formError && (
            <div
              role="status"
              className="flex items-center gap-2 px-3 py-2 rounded-xl bg-emerald-500/12 border border-emerald-500/25 text-xs font-semibold text-emerald-700 dark:text-emerald-300"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-500" />
              <span>{form.justSavedNotice}</span>
            </div>
          )}

          <TransactionBasicFields
            isIncome={form.isIncome}
            isInstallment={form.isInstallment}
            installmentAmountMode={form.installmentAmountMode}
            onInstallmentAmountModeChange={form.setInstallmentAmountMode}
            currencySymbol={form.currencySymbol}
            totalAmount={form.totalAmount}
            onTotalAmountChange={form.setTotalAmount}
            onQuickAdd={form.handleQuickAdd}
            amountInputRef={form.amountInputRef}
            description={form.description}
            onDescriptionChange={form.handleDescriptionChange}
            descriptionInputRef={form.descriptionInputRef}
            recentSuggestions={form.recentSuggestions}
            onApplySuggestion={form.handleApplySuggestion}
            autoDetected={form.autoDetected}
            userSelectedCategory={form.userSelectedCategory}
            category={form.category}
            onCategoryChange={form.handleCategoryChange}
            selectedCatColor={form.selectedCatObj.color}
            customCats={form.customCats}
            account={form.account}
            onAccountChange={form.setAccount}
            customAccs={form.customAccs}
            date={form.date}
            onDateChange={form.handleDateChange}
            onSetQuickDate={form.handleSetQuickDate}
            isPaid={form.isPaid}
            onIsPaidChange={form.setIsPaid}
          />

          <RecurrenceAndInstallmentSection
            isIncome={form.isIncome}
            isInstallment={form.isInstallment}
            onIsInstallmentChange={form.setIsInstallment}
            isFixed={form.isFixed}
            onIsFixedChange={form.setIsFixed}
            recurrence={form.recurrence}
            onRecurrenceChange={form.setRecurrence}
            onTotalInstallmentsChange={form.setTotalInstallments}
            currentInstallment={form.currentInstallment}
            onCurrentInstallmentChange={form.setCurrentInstallment}
            instCountNum={form.instCountNum}
            currentInstNum={form.currentInstNum}
            installmentValue={form.installmentValue}
            totalPurchaseValue={form.totalPurchaseValue}
            installmentDateSample={form.installmentDateSample}
          />

          {/* Progressive Disclosure Bar for Optional Details */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
                Opcional:
              </span>

              <button
                type="button"
                onClick={() => form.setShowFolderPanel((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                  hasFolder || form.showFolderPanel
                    ? 'bg-indigo-500/12 border-indigo-500/35 text-indigo-700 dark:text-indigo-300'
                    : 'bg-zinc-50 dark:bg-[#181b21] border-zinc-200 dark:border-[#2a2e38] text-zinc-600 dark:text-zinc-300 hover:border-indigo-400'
                }`}
              >
                <Folder className="w-3.5 h-3.5" />
                <span>{hasFolder ? `Pasta: ${form.effectiveGroup}` : 'Pasta'}</span>
                {!hasFolder && form.availableFolders.length > 0 && (
                  <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-zinc-200/80 dark:bg-zinc-700 text-zinc-600 dark:text-zinc-300">
                    {form.availableFolders.length}
                  </span>
                )}
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform ${
                    form.showFolderPanel ? 'rotate-180' : ''
                  }`}
                />
              </button>

              <button
                type="button"
                onClick={() => form.setShowAttachmentPanel((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                  hasAttachment || form.showAttachmentPanel
                    ? 'bg-emerald-500/12 border-emerald-500/35 text-emerald-700 dark:text-emerald-300'
                    : 'bg-zinc-50 dark:bg-[#181b21] border-zinc-200 dark:border-[#2a2e38] text-zinc-600 dark:text-zinc-300 hover:border-indigo-400'
                }`}
              >
                <Paperclip className="w-3.5 h-3.5" />
                <span>{hasAttachment ? 'Comprovante anexado' : 'Comprovante'}</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform ${
                    form.showAttachmentPanel ? 'rotate-180' : ''
                  }`}
                />
              </button>
            </div>

            {form.showFolderPanel && (
              <motion.div
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.15 }}
              >
                <FolderSection
                  group={form.group}
                  onGroupChange={form.setGroup}
                  availableFolders={form.availableFolders}
                  isCreatingNewFolder={form.isCreatingNewFolder}
                  onIsCreatingNewFolderChange={form.setIsCreatingNewFolder}
                  newFolderName={form.newFolderName}
                  onNewFolderNameChange={form.setNewFolderName}
                />
              </motion.div>
            )}

            {form.showAttachmentPanel && (
              <motion.div
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.15 }}
                className="bg-zinc-50/80 dark:bg-[#181b21]/80 border border-zinc-200/80 dark:border-[#242730] rounded-2xl p-3.5"
              >
                <AttachmentSection
                  attachment={form.attachment}
                  onAttachmentChange={form.setAttachment}
                  uploadError={form.uploadError}
                  isUploading={form.isUploading}
                  fileInputRef={form.fileInputRef}
                  onFileUpload={form.handleFileUpload}
                />
              </motion.div>
            )}
          </div>
        </form>

        {/* Always-visible Compact Live Preview */}
        <FormPreviewCard
          isIncome={form.isIncome}
          isPaid={form.isPaid}
          description={form.description}
          date={form.date}
          selectedCategory={form.selectedCatObj}
          selectedAccount={form.selectedAccObj}
          group={form.effectiveGroup || undefined}
          installmentValue={form.installmentValue}
          totalPurchaseValue={form.totalPurchaseValue}
          isInstallment={form.isInstallment}
          isFixed={form.isFixed}
          recurrence={form.recurrence}
          instCountNum={form.instCountNum}
          currentInstNum={form.currentInstNum}
        />

        {/* Sticky Footer Actions */}
        <div className="px-4 py-3 sm:px-5 sm:py-3.5 pb-[max(0.85rem,env(safe-area-inset-bottom))] sm:pb-3.5 bg-zinc-50 dark:bg-[#0f1115] border-t border-zinc-200 dark:border-[#242730] flex items-center justify-between gap-2 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2.5 rounded-xl text-xs font-semibold bg-white dark:bg-[#1a1d24] border border-zinc-200 dark:border-[#2a2e38] text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white transition-colors cursor-pointer"
          >
            Cancelar
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={form.isUploading}
              onClick={form.handleSaveAndAddAnother}
              className="hidden sm:inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold bg-white dark:bg-[#1a1d24] border border-zinc-300 dark:border-[#2f333e] text-zinc-700 dark:text-zinc-200 hover:border-indigo-400 hover:text-indigo-600 dark:hover:text-indigo-300 disabled:opacity-50 transition-colors cursor-pointer"
              title="Salvar e manter o modal aberto para cadastrar outra"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Salvar e nova</span>
            </button>

            <button
              id="new-fatura-submit-btn"
              type="submit"
              form="new-fatura-form"
              disabled={form.isUploading}
              className={`flex items-center justify-center gap-1.5 px-4 sm:px-5 py-2.5 active:scale-[0.98] disabled:opacity-50 text-white rounded-xl text-xs font-semibold transition-all cursor-pointer shadow-sm ${
                form.isIncome
                  ? 'bg-emerald-600 hover:bg-emerald-700'
                  : 'bg-indigo-600 hover:bg-indigo-700'
              }`}
            >
              <Check className="w-4 h-4 stroke-[2.5]" />
              <span>{form.isIncome ? 'Salvar receita' : 'Salvar fatura'}</span>
              <kbd className="hidden sm:inline-block ml-1 px-1.5 py-0.5 text-[10px] bg-white/15 text-white rounded font-mono font-normal">
                Ctrl+↵
              </kbd>
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
