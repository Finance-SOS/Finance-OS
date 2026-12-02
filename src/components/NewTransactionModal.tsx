import React from 'react';
import { motion } from 'motion/react';
import { Check } from 'lucide-react';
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

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="new-transaction-modal-title"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/70 backdrop-blur-xs transition-all overflow-y-auto"
    >
      <motion.div
        onClick={(e) => e.stopPropagation()}
        initial={{ opacity: 0, scale: 0.98, y: 24 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.98, y: 24 }}
        transition={{ type: 'spring', stiffness: 380, damping: 30 }}
        className="relative modal-content bg-white dark:bg-[#13151a] border-t sm:border border-zinc-200 dark:border-[#242730] rounded-t-2xl sm:rounded-2xl max-w-xl w-full shadow-2xl overflow-hidden sm:my-auto flex flex-col max-h-[92dvh] sm:max-h-[90vh]"
      >
        <TransactionTypeHeader
          isIncome={form.isIncome}
          onTypeSelect={form.handleTypeSelect}
          onClose={onClose}
        />

        {/* Scrollable Form Body */}
        <form
          id="new-fatura-form"
          onSubmit={form.handleSubmit}
          className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 sm:space-y-5"
        >
          <TransactionBasicFields
            isIncome={form.isIncome}
            isInstallment={form.isInstallment}
            currencySymbol={form.currencySymbol}
            totalAmount={form.totalAmount}
            onTotalAmountChange={form.setTotalAmount}
            onQuickAdd={form.handleQuickAdd}
            description={form.description}
            onDescriptionChange={form.handleDescriptionChange}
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

          <FolderSection
            group={form.group}
            onGroupChange={form.setGroup}
            availableFolders={form.availableFolders}
            isCreatingNewFolder={form.isCreatingNewFolder}
            onIsCreatingNewFolderChange={form.setIsCreatingNewFolder}
            newFolderName={form.newFolderName}
            onNewFolderNameChange={form.setNewFolderName}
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
            installmentDateSample={form.installmentDateSample}
          />

          <AttachmentSection
            attachment={form.attachment}
            onAttachmentChange={form.setAttachment}
            uploadError={form.uploadError}
            isUploading={form.isUploading}
            fileInputRef={form.fileInputRef}
            onFileUpload={form.handleFileUpload}
          />

          <FormPreviewCard
            isIncome={form.isIncome}
            isPaid={form.isPaid}
            description={form.description}
            selectedCategory={form.selectedCatObj}
            selectedAccount={form.selectedAccObj}
            installmentValue={form.installmentValue}
            isInstallment={form.isInstallment}
            instCountNum={form.instCountNum}
            currentInstNum={form.currentInstNum}
            amountNum={form.amountNum}
          />
        </form>

        {/* Footer Actions */}
        <div className="p-4 sm:p-5 pb-[max(1rem,env(safe-area-inset-bottom))] sm:pb-5 bg-zinc-50 dark:bg-[#0f1115] border-t border-zinc-200 dark:border-[#242730] flex items-center justify-end gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 sm:flex-initial px-4 py-2.5 rounded-lg text-xs font-medium bg-white dark:bg-[#1a1d24] border border-zinc-200 dark:border-[#2a2e38] text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white transition-colors cursor-pointer text-center"
          >
            Cancelar
          </button>

          <button
            id="new-fatura-submit-btn"
            type="submit"
            form="new-fatura-form"
            className={`flex-[1.5] sm:flex-initial flex items-center justify-center gap-2 px-5 py-2.5 active:scale-[0.98] text-white rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              form.isIncome
                ? 'bg-emerald-600 hover:bg-emerald-700'
                : 'bg-indigo-600 hover:bg-indigo-700'
            }`}
          >
            <Check className="w-4 h-4 stroke-[2.5]" />
            {form.isIncome ? 'Salvar receita' : 'Salvar fatura'}
            <kbd className="hidden sm:inline-block ml-1 px-1.5 py-0.5 text-[10px] bg-white/15 text-white rounded font-mono font-normal">
              Ctrl + ↵
            </kbd>
          </button>
        </div>
      </motion.div>
    </div>
  );
}
