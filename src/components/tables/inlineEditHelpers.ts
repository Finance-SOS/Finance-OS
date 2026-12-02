import { useState } from 'react';
import { Transaction, TransactionType } from '../../types';
import { CustomCategory, resolveCategoryKey } from '../../lib/settings';

export function useExpenseInlineEdit(tx: Transaction, customCats: CustomCategory[]) {
  const [editDate, setEditDate] = useState(tx.date);
  const [editDescription, setEditDescription] = useState(tx.description);
  const [editCategory, setEditCategory] = useState(() =>
    resolveCategoryKey(tx.category, customCats)
  );
  const [editAmount, setEditAmount] = useState(tx.amount.toFixed(2));
  const [editTotalAmount, setEditTotalAmount] = useState((tx.totalAmount || tx.amount).toFixed(2));
  const [editCurrentInst, setEditCurrentInst] = useState(tx.currentInstallment?.toString() || '1');
  const [editTotalInst, setEditTotalInst] = useState(tx.totalInstallments?.toString() || '1');
  const [editIsFixed, setEditIsFixed] = useState(tx.isFixed || false);
  const [editAccount, setEditAccount] = useState(tx.account || '');
  const [editAttachment, setEditAttachment] = useState(tx.attachment || '');
  const [editGroup, setEditGroup] = useState(tx.group || '');
  const [editType] = useState<TransactionType>(tx.type || 'expense');
  const [editIsPaid, setEditIsPaid] = useState(tx.isPaid !== false);
  const [editError, setEditError] = useState<string | null>(null);

  const buildPayload = (): Transaction | null => {
    const updatedAmount = parseFloat(editAmount.replace(',', '.'));
    const updatedTotalAmount = parseFloat(editTotalAmount.replace(',', '.'));
    const updatedCurrentInst = parseInt(editCurrentInst, 10);
    const updatedTotalInst = parseInt(editTotalInst, 10);

    if (!editDescription.trim()) {
      setEditError('Informe uma descrição válida.');
      return null;
    }
    if (!editDate) {
      setEditError('Informe uma data de vencimento válida.');
      return null;
    }
    if (
      isNaN(updatedAmount) ||
      updatedAmount <= 0 ||
      isNaN(updatedTotalAmount) ||
      updatedTotalAmount <= 0
    ) {
      setEditError('Informe valores maiores que zero.');
      return null;
    }

    const safeTotalInst = isNaN(updatedTotalInst)
      ? 1
      : Math.max(1, Math.min(240, updatedTotalInst));
    const safeCurrentInst = isNaN(updatedCurrentInst)
      ? 1
      : Math.max(1, Math.min(safeTotalInst, updatedCurrentInst));

    setEditError(null);
    return {
      ...tx,
      date: editDate,
      description: editDescription.trim(),
      category: editCategory,
      type: editType,
      amount: Number(updatedAmount.toFixed(2)),
      totalAmount: Number(updatedTotalAmount.toFixed(2)),
      currentInstallment: safeCurrentInst,
      totalInstallments: safeTotalInst,
      isFixed: editIsFixed,
      account: editAccount || '',
      attachment: editAttachment.trim(),
      group: editGroup.trim(),
      isPaid: editIsPaid,
    };
  };

  return {
    editDate,
    setEditDate,
    editDescription,
    setEditDescription,
    editCategory,
    setEditCategory,
    editAmount,
    setEditAmount,
    editTotalAmount,
    setEditTotalAmount,
    editCurrentInst,
    setEditCurrentInst,
    editTotalInst,
    setEditTotalInst,
    editIsFixed,
    setEditIsFixed,
    editAccount,
    setEditAccount,
    editAttachment,
    setEditAttachment,
    editGroup,
    setEditGroup,
    editIsPaid,
    setEditIsPaid,
    editError,
    buildPayload,
  };
}

export function useIncomeInlineEdit(tx: Transaction, customCats: CustomCategory[]) {
  const [editDate, setEditDate] = useState(tx.date);
  const [editDescription, setEditDescription] = useState(tx.description);
  const [editCategory, setEditCategory] = useState(() =>
    resolveCategoryKey(tx.category, customCats)
  );
  const [editAmount, setEditAmount] = useState(tx.amount.toFixed(2));
  const [editIsFixed, setEditIsFixed] = useState(tx.isFixed || false);
  const [editAccount, setEditAccount] = useState(tx.account || '');
  const [editAttachment, setEditAttachment] = useState(tx.attachment || '');
  const [editGroup, setEditGroup] = useState(tx.group || '');
  const [editIsPaid, setEditIsPaid] = useState(tx.isPaid !== false);
  const [editError, setEditError] = useState<string | null>(null);

  const buildPayload = (): Transaction | null => {
    const updatedAmount = parseFloat(editAmount.replace(',', '.'));
    if (!editDescription.trim()) {
      setEditError('Informe uma descrição válida.');
      return null;
    }
    if (!editDate) {
      setEditError('Informe uma data válida.');
      return null;
    }
    if (isNaN(updatedAmount) || updatedAmount <= 0) {
      setEditError('Informe um valor maior que zero.');
      return null;
    }

    const roundedAmount = Number(updatedAmount.toFixed(2));
    setEditError(null);
    return {
      ...tx,
      type: 'income',
      date: editDate,
      description: editDescription.trim(),
      category: editCategory,
      amount: roundedAmount,
      totalAmount: roundedAmount,
      isFixed: editIsFixed,
      account: editAccount || '',
      attachment: editAttachment.trim(),
      group: editGroup.trim(),
      isPaid: editIsPaid,
    };
  };

  return {
    editDate,
    setEditDate,
    editDescription,
    setEditDescription,
    editCategory,
    setEditCategory,
    editAmount,
    setEditAmount,
    editIsFixed,
    setEditIsFixed,
    editAccount,
    setEditAccount,
    editAttachment,
    setEditAttachment,
    editGroup,
    setEditGroup,
    editIsPaid,
    setEditIsPaid,
    editError,
    buildPayload,
  };
}
