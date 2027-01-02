import { useState, useEffect, useMemo, useRef } from 'react';
import { SavingsBlock, SavingsGoal, Transaction } from '../types';
import {
  SavingsTemplate,
  getStoredSavingsGoals,
  saveStoredSavingsGoals,
  fetchSavingsGoalsFromDatabase,
  createSavingsGoalInDatabase,
  updateSavingsGoalInDatabase,
  deleteSavingsGoalFromDatabase,
  getGoalStats,
  computeFinancialSurplusContext,
  calculateGoalForecast,
  formatGoalDateShort,
} from '../lib/savingsGoals';
import { formatCurrency } from '../lib/utils';
import { generateClientId } from '../lib/session';
import { SavingsSummaryKPIs } from './savings/SavingsSummaryKPIs';
import { SavingsGoalSelector } from './savings/SavingsGoalSelector';
import { SavingsGoalForecastCard } from './savings/SavingsGoalForecastCard';
import { SavingsTemplatesGallery } from './savings/SavingsTemplatesGallery';
import { SavingsTemplatesModal } from './savings/SavingsTemplatesModal';
import {
  SavingsGoalBoard,
  type BlockFilter,
  type BlockSort,
} from './savings/SavingsGoalBoard';
import { SavingsGoalFormModal } from './savings/SavingsGoalFormModal';

interface SavingsGoalsProps {
  transactions?: Transaction[];
  currentMonthIncome?: number;
  currentMonthExpense?: number;
  showToast: (message: string, type: 'success' | 'error') => void;
}

export function SavingsGoals({
  transactions = [],
  currentMonthIncome = 0,
  currentMonthExpense = 0,
  showToast,
}: SavingsGoalsProps) {
  const [goals, setGoals] = useState<SavingsGoal[]>(() => getStoredSavingsGoals());
  const [selectedGoalId, setSelectedGoalId] = useState<string | null>(() => {
    const stored = getStoredSavingsGoals();
    return stored.length > 0 ? stored[0].id : null;
  });

  // Table view controls
  const [blockFilter, setBlockFilter] = useState<BlockFilter>('all');
  const [blockSort, setBlockSort] = useState<BlockSort>('index');
  const [highlightedBlockIndex, setHighlightedBlockIndex] = useState<number | null>(null);

  // Modals
  const [isTemplatesModalOpen, setIsTemplatesModalOpen] = useState(false);
  const [isCustomModalOpen, setIsCustomModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<SavingsGoal | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmResetId, setConfirmResetId] = useState<string | null>(null);

  // Track tempId -> real DB ObjectId mapping & debounced block saves so rapid clicks never overwrite out-of-order
  const idMapRef = useRef<Record<string, string>>({});
  const pendingBlockSyncRef = useRef<Record<string, SavingsGoal>>({});
  const pendingDeleteIdsRef = useRef<Set<string>>(new Set());
  const blockSaveTimersRef = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const goalsRef = useRef(goals);
  goalsRef.current = goals;
  const blockButtonRefs = useRef<Record<number, HTMLButtonElement | null>>({});

  useEffect(() => {
    let mounted = true;
    fetchSavingsGoalsFromDatabase().then(data => {
      if (!mounted) return;
      setGoals(data);
      setSelectedGoalId(prev => {
        if (prev && data.some(g => g.id === prev)) return prev;
        return data.length > 0 ? data[0].id : null;
      });
    });

    const handleUpdated = (e: Event) => {
      const customEvent = e as CustomEvent<SavingsGoal[]>;
      if (customEvent.detail && mounted) {
        setGoals(customEvent.detail);
      }
    };
    window.addEventListener('savings-goals-updated', handleUpdated);
    return () => {
      mounted = false;
      window.removeEventListener('savings-goals-updated', handleUpdated);
      // Descarrega alterações de blocos pendentes ao trocar de aba/desmontar para evitar perda de cliques
      for (const [resolvedId, timer] of Object.entries(blockSaveTimersRef.current)) {
        clearTimeout(timer);
        delete blockSaveTimersRef.current[resolvedId];
        const latestGoal = goalsRef.current.find(
          (g) => (idMapRef.current[g.id] || g.id) === resolvedId
        );
        if (latestGoal && !resolvedId.startsWith('sg_')) {
          void updateSavingsGoalInDatabase(
            resolvedId,
            { blocks: latestGoal.blocks },
            { keepalive: true }
          );
        }
      }
    };
  }, []);

  const activeGoal = useMemo(() => {
    if (!goals.length) return null;
    return goals.find(g => g.id === selectedGoalId) || goals[0];
  }, [goals, selectedGoalId]);

  const activeStats = useMemo(() => {
    return activeGoal ? getGoalStats(activeGoal) : null;
  }, [activeGoal]);

  const activeGoalsCount = useMemo(() => {
    return Math.max(
      1,
      goals.filter((g) => !getGoalStats(g).isCompleted).length
    );
  }, [goals]);

  const financialContext = useMemo(
    () =>
      computeFinancialSurplusContext({
        transactions,
        currentMonthIncome,
        currentMonthExpense,
        activeGoalsCount,
      }),
    [transactions, currentMonthIncome, currentMonthExpense, activeGoalsCount]
  );

  const activeForecast = useMemo(() => {
    return activeGoal ? calculateGoalForecast(activeGoal, financialContext) : null;
  }, [activeGoal, financialContext]);

  // Global stats across all user savings goals
  const globalStats = useMemo(() => {
    let totalSaved = 0;
    let totalTarget = 0;
    let completedGoals = 0;
    for (const g of goals) {
      const st = getGoalStats(g);
      totalSaved += st.savedAmount;
      totalTarget += st.targetAmount;
      if (st.isCompleted) completedGoals++;
    }
    return {
      totalSaved,
      totalTarget,
      completedGoals,
      count: goals.length,
    };
  }, [goals]);

  // Displayed blocks after filter & sort
  const displayedBlocks = useMemo(() => {
    if (!activeGoal) return [];
    let list = [...(activeGoal.blocks || [])];
    if (blockFilter === 'pending') {
      list = list.filter(b => !b.saved);
    } else if (blockFilter === 'saved') {
      list = list.filter(b => b.saved);
    }

    if (blockSort === 'asc') {
      list.sort((a, b) => a.amount - b.amount || a.index - b.index);
    } else if (blockSort === 'desc') {
      list.sort((a, b) => b.amount - a.amount || a.index - b.index);
    } else {
      list.sort((a, b) => a.index - b.index);
    }
    return list;
  }, [activeGoal, blockFilter, blockSort]);

  const persistGoalCreation = async (goalData: Omit<SavingsGoal, 'id'>): Promise<boolean> => {
    const tempId = generateClientId('sg');
    const optimistic: SavingsGoal = {
      id: tempId,
      ...goalData,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const nextList = [optimistic, ...goalsRef.current];
    setGoals(nextList);
    saveStoredSavingsGoals(nextList);
    setSelectedGoalId(tempId);
    setBlockFilter('all');
    setBlockSort('index');
    setHighlightedBlockIndex(null);

    const savedDb = await createSavingsGoalInDatabase(goalData);
    if (savedDb && savedDb.id) {
      if (pendingDeleteIdsRef.current.has(tempId)) {
        pendingDeleteIdsRef.current.delete(tempId);
        delete pendingBlockSyncRef.current[tempId];
        await deleteSavingsGoalFromDatabase(savedDb.id);
        return true;
      }

      idMapRef.current[tempId] = savedDb.id;
      const pendingGoal = pendingBlockSyncRef.current[tempId];
      let finalGoal = savedDb;

      if (pendingGoal) {
        delete pendingBlockSyncRef.current[tempId];
        const synced = await updateSavingsGoalInDatabase(savedDb.id, {
          title: pendingGoal.title,
          description: pendingGoal.description,
          color: pendingGoal.color,
          targetDate: pendingGoal.targetDate ?? '',
          blocks: pendingGoal.blocks,
          targetAmount: pendingGoal.targetAmount,
        });
        if (synced) finalGoal = synced;
      }

      // Preserva eventuais cliques feitos enquanto o PUT de criação estava em voo, apenas trocando tempId pelo ID real
      const hasPendingNewerSave = Boolean(blockSaveTimersRef.current[savedDb.id]);
      const replaced = goalsRef.current.map(g => {
        if (g.id !== tempId) return g;
        return hasPendingNewerSave ? { ...g, id: savedDb.id } : finalGoal;
      });
      setGoals(replaced);
      saveStoredSavingsGoals(replaced);
      setSelectedGoalId(prev => (prev === tempId ? savedDb.id : prev));
      return true;
    }
    return false;
  };

  const handleCreateFromTemplate = async (template: SavingsTemplate) => {
    const blocks = template.generateBlocks();
    const targetAmount = blocks.reduce((sum, b) => sum + b.amount, 0);

    setIsTemplatesModalOpen(false);
    const ok = await persistGoalCreation({
      title: template.title,
      description: template.description,
      templateId: template.id,
      color: template.color,
      icon: 'PiggyBank',
      targetAmount,
      blocks,
    });
    showToast(
      ok
        ? `Tabela "${template.title}" criada e salva no banco!`
        : `Tabela "${template.title}" salva localmente (falha ao sincronizar).`,
      ok ? 'success' : 'error'
    );
  };

  const openCreateCustomModal = () => {
    setEditingGoal(null);
    setIsCustomModalOpen(true);
  };

  const openEditGoalModal = (goal: SavingsGoal) => {
    setEditingGoal(goal);
    setIsCustomModalOpen(true);
  };

  const closeCustomModal = () => {
    setIsCustomModalOpen(false);
    setEditingGoal(null);
  };

  const handleEditGoalSubmit = async (
    goal: SavingsGoal,
    updates: { title: string; description: string; color: string; targetDate: string }
  ) => {
    const targetId = idMapRef.current[goal.id] || goal.id;
    const updatedList = goals.map(g =>
      g.id === goal.id
        ? {
            ...g,
            ...updates,
            targetDate: updates.targetDate || undefined,
            updatedAt: new Date().toISOString(),
          }
        : g
    );
    setGoals(updatedList);
    saveStoredSavingsGoals(updatedList);
    setIsCustomModalOpen(false);
    setEditingGoal(null);

    if (targetId.startsWith('sg_')) {
      const latest = updatedList.find(g => g.id === goal.id);
      if (latest) pendingBlockSyncRef.current[goal.id] = latest;
    } else {
      await updateSavingsGoalInDatabase(targetId, updates);
    }
    showToast('Meta atualizada com sucesso!', 'success');
  };

  const handleUpdateGoalTargetDate = async (goal: SavingsGoal, targetDate: string) => {
    const cleanedDate = targetDate.trim();
    const targetId = idMapRef.current[goal.id] || goal.id;
    const updatedList = goalsRef.current.map((g) =>
      g.id === goal.id
        ? {
            ...g,
            targetDate: cleanedDate || undefined,
            updatedAt: new Date().toISOString(),
          }
        : g
    );
    setGoals(updatedList);
    saveStoredSavingsGoals(updatedList);

    if (targetId.startsWith('sg_')) {
      const latest = updatedList.find((g) => g.id === goal.id);
      if (latest) pendingBlockSyncRef.current[goal.id] = latest;
    } else {
      await updateSavingsGoalInDatabase(targetId, { targetDate: cleanedDate });
    }

    showToast(
      cleanedDate
        ? `Prazo definido para ${formatGoalDateShort(cleanedDate)}!`
        : 'Prazo da meta removido.',
      'success'
    );
  };

  const handleSelectSuggestedBlock = (blockIndex: number) => {
    if (!activeGoal) return;
    const chosen = activeGoal.blocks.find((b) => b.index === blockIndex && !b.saved);
    if (!chosen) return;
    if (blockFilter === 'saved') {
      setBlockFilter('all');
    }
    setHighlightedBlockIndex(chosen.index);
    showToast(
      `Bloco sugerido destacado: #${chosen.index} (${formatCurrency(chosen.amount)})`,
      'success'
    );
    setTimeout(() => {
      blockButtonRefs.current[chosen.index]?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
    }, 60);
  };

  const handleCreateCustomGoalSubmit = async (payload: {
    title: string;
    description: string;
    color: string;
    targetAmount: number;
    targetDate?: string;
    blocks: SavingsBlock[];
  }) => {
    setIsCustomModalOpen(false);
    const ok = await persistGoalCreation({
      title: payload.title,
      description: payload.description,
      templateId: 'custom',
      color: payload.color,
      icon: 'PiggyBank',
      targetAmount: payload.targetAmount,
      targetDate: payload.targetDate,
      blocks: payload.blocks,
    });
    showToast(
      ok
        ? `Meta "${payload.title}" criada e salva no banco!`
        : `Meta "${payload.title}" salva localmente (falha ao sincronizar).`,
      ok ? 'success' : 'error'
    );
  };

  const handleToggleBlock = async (goal: SavingsGoal, blockIndex: number) => {
    const nowIso = new Date().toISOString();
    const updatedBlocks = goal.blocks.map(b => {
      if (b.index !== blockIndex) return b;
      const nextSaved = !b.saved;
      return {
        ...b,
        saved: nextSaved,
        savedAt: nextSaved ? nowIso : undefined,
      };
    });

    const toggledBlock = updatedBlocks.find(b => b.index === blockIndex);
    const updatedGoal: SavingsGoal = {
      ...goal,
      blocks: updatedBlocks,
      updatedAt: nowIso,
    };

    const nextList = goals.map(g => (g.id === goal.id ? updatedGoal : g));
    setGoals(nextList);
    saveStoredSavingsGoals(nextList);

    if (highlightedBlockIndex === blockIndex) {
      setHighlightedBlockIndex(null);
    }

    const wasCompletedBefore = goal.blocks.every(b => b.saved);
    const isCompletedNow = updatedBlocks.length > 0 && updatedBlocks.every(b => b.saved);
    if (!wasCompletedBefore && isCompletedNow) {
      showToast(`Parabéns! Você concluiu 100% da meta "${goal.title}"!`, 'success');
    } else if (toggledBlock?.saved) {
      showToast(`Bloco #${blockIndex} (${formatCurrency(toggledBlock.amount)}) marcado como guardado!`, 'success');
    }

    const resolvedId = idMapRef.current[goal.id] || goal.id;
    if (resolvedId.startsWith('sg_')) {
      pendingBlockSyncRef.current[goal.id] = updatedGoal;
    } else {
      // Debounce de 250ms por meta evita corrida de PUTs fora de ordem em cliques rápidos
      if (blockSaveTimersRef.current[resolvedId]) {
        clearTimeout(blockSaveTimersRef.current[resolvedId]);
      }
      blockSaveTimersRef.current[resolvedId] = setTimeout(() => {
        delete blockSaveTimersRef.current[resolvedId];
        const latestGoal = goalsRef.current.find(g => (idMapRef.current[g.id] || g.id) === resolvedId);
        if (latestGoal) {
          updateSavingsGoalInDatabase(resolvedId, { blocks: latestGoal.blocks });
        }
      }, 250);
    }
  };

  const handleResetGoalProgress = async (goal: SavingsGoal) => {
    const resetBlocks = goal.blocks.map(b => ({
      ...b,
      saved: false,
      savedAt: undefined,
    }));
    const updatedGoal: SavingsGoal = {
      ...goal,
      blocks: resetBlocks,
      updatedAt: new Date().toISOString(),
    };

    const nextList = goals.map(g => (g.id === goal.id ? updatedGoal : g));
    setGoals(nextList);
    saveStoredSavingsGoals(nextList);
    setConfirmResetId(null);
    setHighlightedBlockIndex(null);

    const resolvedId = idMapRef.current[goal.id] || goal.id;
    if (resolvedId.startsWith('sg_')) {
      pendingBlockSyncRef.current[goal.id] = updatedGoal;
    } else {
      await updateSavingsGoalInDatabase(resolvedId, { blocks: resetBlocks });
    }
    showToast(`Progresso da tabela "${goal.title}" reiniciado.`, 'success');
  };

  const handleDeleteGoal = async (goal: SavingsGoal) => {
    const resolvedId = idMapRef.current[goal.id] || goal.id;
    if (blockSaveTimersRef.current[resolvedId]) {
      clearTimeout(blockSaveTimersRef.current[resolvedId]);
      delete blockSaveTimersRef.current[resolvedId];
    }
    const nextList = goalsRef.current.filter(g => g.id !== goal.id);
    setGoals(nextList);
    saveStoredSavingsGoals(nextList);
    setConfirmDeleteId(null);
    if (selectedGoalId === goal.id) {
      setSelectedGoalId(nextList.length > 0 ? nextList[0].id : null);
    }

    if (resolvedId.startsWith('sg_')) {
      pendingDeleteIdsRef.current.add(resolvedId);
    } else {
      await deleteSavingsGoalFromDatabase(resolvedId);
    }
    showToast(`Meta "${goal.title}" excluída.`, 'success');
  };

  const handlePickRandomBlock = () => {
    if (!activeGoal) return;
    const pending = activeGoal.blocks.filter(b => !b.saved);
    if (pending.length === 0) {
      showToast('Todos os blocos desta tabela já foram guardados!', 'success');
      return;
    }
    const chosen = pending[Math.floor(Math.random() * pending.length)];
    if (blockFilter === 'saved') {
      setBlockFilter('all');
    }
    setHighlightedBlockIndex(chosen.index);
    showToast(`Sugestão sorteada: Bloco #${chosen.index} (${formatCurrency(chosen.amount)})`, 'success');
    setTimeout(() => {
      blockButtonRefs.current[chosen.index]?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 60);
  };

  const handleSelectGoal = (goalId: string) => {
    setSelectedGoalId(goalId);
    setHighlightedBlockIndex(null);
    setConfirmDeleteId(null);
    setConfirmResetId(null);
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      <SavingsSummaryKPIs
        activeGoal={activeGoal}
        activeStats={activeStats}
        globalStats={globalStats}
      />

      <SavingsGoalSelector
        goals={goals}
        activeGoalId={activeGoal?.id ?? null}
        onSelectGoal={handleSelectGoal}
        onOpenTemplates={() => setIsTemplatesModalOpen(true)}
        onOpenCreateCustom={openCreateCustomModal}
      />

      {!activeGoal ? (
        <SavingsTemplatesGallery onSelectTemplate={handleCreateFromTemplate} />
      ) : (
        <>
          {activeForecast && (
            <SavingsGoalForecastCard
              goal={activeGoal}
              forecast={activeForecast}
              financialContext={financialContext}
              onUpdateTargetDate={handleUpdateGoalTargetDate}
              onSelectSuggestedBlock={handleSelectSuggestedBlock}
            />
          )}
          <SavingsGoalBoard
            goal={activeGoal}
            stats={activeStats}
            displayedBlocks={displayedBlocks}
            blockFilter={blockFilter}
            onBlockFilterChange={setBlockFilter}
            blockSort={blockSort}
            onBlockSortChange={setBlockSort}
            highlightedBlockIndex={highlightedBlockIndex}
            blockButtonRefs={blockButtonRefs}
            confirmResetId={confirmResetId}
            onSetConfirmResetId={setConfirmResetId}
            confirmDeleteId={confirmDeleteId}
            onSetConfirmDeleteId={setConfirmDeleteId}
            onPickRandomBlock={handlePickRandomBlock}
            onEditGoal={openEditGoalModal}
            onResetGoal={handleResetGoalProgress}
            onDeleteGoal={handleDeleteGoal}
            onToggleBlock={handleToggleBlock}
          />
        </>
      )}

      <SavingsTemplatesModal
        isOpen={isTemplatesModalOpen}
        onClose={() => setIsTemplatesModalOpen(false)}
        onSelectTemplate={handleCreateFromTemplate}
      />

      <SavingsGoalFormModal
        isOpen={isCustomModalOpen}
        editingGoal={editingGoal}
        financialContext={financialContext}
        onClose={closeCustomModal}
        onSubmitEdit={handleEditGoalSubmit}
        onSubmitCreate={handleCreateCustomGoalSubmit}
        showToast={showToast}
      />
    </div>
  );
}
