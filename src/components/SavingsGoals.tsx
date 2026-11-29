import React, { useState, useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  PiggyBank,
  Plus,
  Sparkles,
  Check,
  CheckCircle2,
  Trash2,
  Edit2,
  RotateCcw,
  Dices,
  Trophy,
  Target,
  Layers,
  X,
  LayoutGrid,
  ArrowUpDown,
  TrendingUp,
} from 'lucide-react';
import { SavingsGoal } from '../types';
import {
  SAVINGS_TEMPLATES,
  GOAL_COLORS,
  SavingsTemplate,
  CustomGenerationMode,
  generateCustomBlocks,
  getStoredSavingsGoals,
  saveStoredSavingsGoals,
  fetchSavingsGoalsFromDatabase,
  createSavingsGoalInDatabase,
  updateSavingsGoalInDatabase,
  deleteSavingsGoalFromDatabase,
  getGoalStats,
} from '../lib/savingsGoals';
import { formatCurrency, getCurrencySymbol } from '../lib/utils';
import { generateClientId } from '../lib/session';

interface SavingsGoalsProps {
  showToast: (message: string, type: 'success' | 'error') => void;
}

type BlockFilter = 'all' | 'pending' | 'saved';
type BlockSort = 'index' | 'asc' | 'desc';

export function SavingsGoals({ showToast }: SavingsGoalsProps) {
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

  // Custom / Edit Form State
  const [formTitle, setFormTitle] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formColor, setFormColor] = useState('#10b981');
  const [formMode, setFormMode] = useState<CustomGenerationMode>('equal');
  const [formBlockCount, setFormBlockCount] = useState('30');
  const [formTargetAmount, setFormTargetAmount] = useState('3000');
  const [formFixedAmount, setFormFixedAmount] = useState('100');
  const [formStepAmount, setFormStepAmount] = useState('5');

  // Track tempId -> real DB ObjectId mapping & debounced block saves so rapid clicks never overwrite out-of-order
  const idMapRef = useRef<Record<string, string>>({});
  const pendingBlockSyncRef = useRef<Record<string, SavingsGoal>>({});
  const pendingDeleteIdsRef = useRef<Set<string>>(new Set());
  const blockSaveTimersRef = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const goalsRef = useRef(goals);
  goalsRef.current = goals;
  const blockButtonRefs = useRef<Record<number, HTMLButtonElement | null>>({});
  const currencySymbol = getCurrencySymbol();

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
      Object.values(blockSaveTimersRef.current).forEach(clearTimeout);
    };
  }, []);

  const activeGoal = useMemo(() => {
    if (!goals.length) return null;
    return goals.find(g => g.id === selectedGoalId) || goals[0];
  }, [goals, selectedGoalId]);

  const activeStats = useMemo(() => {
    return activeGoal ? getGoalStats(activeGoal) : null;
  }, [activeGoal]);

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

  // Custom modal live preview
  const customPreview = useMemo(() => {
    const blocks = generateCustomBlocks({
      mode: formMode,
      blockCount: parseInt(formBlockCount, 10) || 20,
      targetAmount: parseFloat(formTargetAmount.replace(',', '.')) || 1000,
      fixedBlockAmount: parseFloat(formFixedAmount.replace(',', '.')) || 50,
      stepAmount: parseFloat(formStepAmount.replace(',', '.')) || 5,
    });
    const total = blocks.reduce((sum, b) => sum + b.amount, 0);
    const min = blocks.length > 0 ? Math.min(...blocks.map(b => b.amount)) : 0;
    const max = blocks.length > 0 ? Math.max(...blocks.map(b => b.amount)) : 0;
    return { blocks, total, min, max };
  }, [formMode, formBlockCount, formTargetAmount, formFixedAmount, formStepAmount]);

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
          blocks: pendingGoal.blocks,
          targetAmount: pendingGoal.targetAmount,
        });
        if (synced) finalGoal = synced;
      }

      const replaced = goalsRef.current.map(g => (g.id === tempId ? finalGoal : g));
      setGoals(replaced);
      saveStoredSavingsGoals(replaced);
      setSelectedGoalId(prev => (prev === tempId ? finalGoal.id : prev));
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
    setFormTitle('');
    setFormDescription('');
    setFormColor('#10b981');
    setFormMode('equal');
    setFormBlockCount('30');
    setFormTargetAmount('3000');
    setFormFixedAmount('100');
    setFormStepAmount('5');
    setIsCustomModalOpen(true);
  };

  const openEditGoalModal = (goal: SavingsGoal) => {
    setEditingGoal(goal);
    setFormTitle(goal.title);
    setFormDescription(goal.description || '');
    setFormColor(goal.color || '#10b981');
    setIsCustomModalOpen(true);
  };

  const handleSubmitCustomOrEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim()) {
      showToast('Informe um nome para a sua meta de economia.', 'error');
      return;
    }

    if (editingGoal) {
      const updates: Partial<SavingsGoal> = {
        title: formTitle.trim(),
        description: formDescription.trim(),
        color: formColor,
      };
      const targetId = idMapRef.current[editingGoal.id] || editingGoal.id;
      const updatedList = goals.map(g =>
        g.id === editingGoal.id ? { ...g, ...updates, updatedAt: new Date().toISOString() } : g
      );
      setGoals(updatedList);
      saveStoredSavingsGoals(updatedList);
      setIsCustomModalOpen(false);
      setEditingGoal(null);

      if (targetId.startsWith('sg_')) {
        const latest = updatedList.find(g => g.id === editingGoal.id);
        if (latest) pendingBlockSyncRef.current[editingGoal.id] = latest;
      } else {
        await updateSavingsGoalInDatabase(targetId, updates);
      }
      showToast('Meta atualizada com sucesso!', 'success');
      return;
    }

    const { blocks, total } = customPreview;
    if (blocks.length < 2 || total <= 0) {
      showToast('Configure pelo menos 2 blocos com valor maior que zero.', 'error');
      return;
    }

    setIsCustomModalOpen(false);
    await persistGoalCreation({
      title: formTitle.trim(),
      description: formDescription.trim() || `Tabela personalizada com ${blocks.length} depósitos`,
      templateId: 'custom',
      color: formColor,
      icon: 'PiggyBank',
      targetAmount: Number(total.toFixed(2)),
      blocks,
    });
    showToast(`Meta "${formTitle.trim()}" criada e salva no banco!`, 'success');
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

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* 1. TOP KPI CARDS */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
        {/* Card 1: Guardado na Meta Ativa */}
        <div className="bg-white dark:bg-[#13151a] border border-zinc-200 dark:border-[#242730] rounded-2xl p-3.5 sm:p-5 shadow-2xs flex flex-col justify-between min-w-0">
          <div className="flex items-center justify-between gap-1.5">
            <span className="text-[11px] sm:text-xs font-medium text-zinc-500 dark:text-zinc-400 truncate">
              {activeGoal ? 'Guardado' : 'Total guardado'}
            </span>
            <PiggyBank className="w-4 h-4 text-zinc-400 shrink-0" />
          </div>
          <div className="mt-2">
            <div className="text-base sm:text-2xl font-semibold text-emerald-600 dark:text-emerald-400 tracking-tight font-mono-numbers truncate">
              {formatCurrency(activeStats ? activeStats.savedAmount : globalStats.totalSaved)}
            </div>
            <p className="text-[11px] sm:text-xs text-zinc-500 dark:text-zinc-400 mt-1 truncate">
              {globalStats.count > 1
                ? `${globalStats.count} metas: ${formatCurrency(globalStats.totalSaved)}`
                : 'Toque nos blocos p/ marcar'}
            </p>
          </div>
        </div>

        {/* Card 2: Falta Guardar */}
        <div className="bg-white dark:bg-[#13151a] border border-zinc-200 dark:border-[#242730] rounded-2xl p-3.5 sm:p-5 shadow-2xs flex flex-col justify-between min-w-0">
          <div className="flex items-center justify-between gap-1.5">
            <span className="text-[11px] sm:text-xs font-medium text-zinc-500 dark:text-zinc-400 truncate">
              Falta concluir
            </span>
            <Target className="w-4 h-4 text-zinc-400 shrink-0" />
          </div>
          <div className="mt-2">
            <div className="text-base sm:text-2xl font-semibold text-zinc-900 dark:text-zinc-100 tracking-tight font-mono-numbers truncate">
              {formatCurrency(activeStats ? activeStats.remainingAmount : 0)}
            </div>
            <p className="text-[11px] sm:text-xs text-zinc-500 dark:text-zinc-400 mt-1 truncate">
              {activeStats
                ? `Meta: ${formatCurrency(activeStats.targetAmount)}`
                : 'Escolha uma tabela'}
            </p>
          </div>
        </div>

        {/* Card 3: Blocos Concluídos */}
        <div className="bg-white dark:bg-[#13151a] border border-zinc-200 dark:border-[#242730] rounded-2xl p-3.5 sm:p-5 shadow-2xs flex flex-col justify-between min-w-0">
          <div className="flex items-center justify-between gap-1.5">
            <span className="text-[11px] sm:text-xs font-medium text-zinc-500 dark:text-zinc-400 truncate">
              Blocos
            </span>
            <Layers className="w-4 h-4 text-zinc-400 shrink-0" />
          </div>
          <div className="mt-2">
            <div className="text-base sm:text-2xl font-semibold text-zinc-900 dark:text-zinc-100 tracking-tight font-mono-numbers truncate">
              {activeStats ? `${activeStats.savedBlocks} / ${activeStats.totalBlocks}` : '0 / 0'}
            </div>
            <p className="text-[11px] sm:text-xs text-zinc-500 dark:text-zinc-400 mt-1 truncate">
              {activeStats
                ? activeStats.remainingBlocks === 0
                  ? 'Concluídos!'
                  : `Faltam ${activeStats.remainingBlocks}`
                : 'Sem tabela'}
            </p>
          </div>
        </div>

        {/* Card 4: Progresso % */}
        <div
          className={`rounded-2xl p-3.5 sm:p-5 border shadow-2xs flex flex-col justify-between min-w-0 ${
            activeStats?.isCompleted
              ? 'bg-emerald-50/60 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800/50'
              : 'bg-white dark:bg-[#13151a] border-zinc-200 dark:border-[#242730]'
          }`}
        >
          <div className="flex items-center justify-between gap-1.5">
            <span className="text-[11px] sm:text-xs font-medium text-zinc-500 dark:text-zinc-400 truncate">
              Progresso
            </span>
            {activeStats?.isCompleted ? (
              <Trophy className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            ) : (
              <TrendingUp className="w-4 h-4 text-zinc-400 shrink-0" />
            )}
          </div>
          <div className="mt-2">
            <div className="flex items-baseline justify-between gap-1.5">
              <span className="text-base sm:text-2xl font-semibold text-zinc-900 dark:text-zinc-100 tracking-tight font-mono-numbers">
                {activeStats ? `${activeStats.percentage.toFixed(1)}%` : '0.0%'}
              </span>
              {activeStats?.isCompleted && (
                <span className="text-[10px] sm:text-[11px] font-medium px-1.5 sm:px-2 py-0.5 rounded-md bg-emerald-600 text-white shrink-0">
                  100%
                </span>
              )}
            </div>
            <div className="w-full h-1.5 rounded-full bg-zinc-100 dark:bg-[#22252e] mt-2 overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${activeStats ? activeStats.percentage : 0}%` }}
                transition={{ duration: 0.4, ease: 'easeOut' }}
                className="h-full rounded-full"
                style={{ backgroundColor: activeGoal?.color || '#10b981' }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* 2. GOAL SELECTOR BAR & CREATION CTAs */}
      <div className="bg-white dark:bg-[#13151a] border border-zinc-200 dark:border-[#242730] rounded-2xl p-4 sm:p-5 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              Suas tabelas de economia
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              {goals.length > 0
                ? `${goals.length} tabela(s) salva(s) • Toque em um bloco para marcar o depósito`
                : 'Escolha uma pré-tabela pronta ou crie a sua'}
            </p>
          </div>

          <div className="grid grid-cols-2 sm:flex items-center gap-2 w-full sm:w-auto">
            <button
              type="button"
              onClick={() => setIsTemplatesModalOpen(true)}
              className="flex items-center justify-center gap-1.5 px-3 sm:px-3.5 py-2 rounded-xl bg-zinc-100 hover:bg-zinc-200/80 dark:bg-[#1c1f27] dark:hover:bg-[#242832] text-zinc-800 dark:text-zinc-200 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
            >
              <LayoutGrid className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
              <span>Pré-tabelas</span>
            </button>

            <button
              type="button"
              onClick={openCreateCustomModal}
              className="flex items-center justify-center gap-1.5 px-3.5 sm:px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5 shrink-0" />
              <span>Nova tabela</span>
            </button>
          </div>
        </div>

        {/* Saved Goals Switcher Pills */}
        {goals.length > 0 && (
          <div className="flex items-center gap-2.5 overflow-x-auto no-scrollbar pb-1 -mx-1 px-1">
            {goals.map(goal => {
              const st = getGoalStats(goal);
              const isSelected = activeGoal?.id === goal.id;
              return (
                <button
                  key={goal.id}
                  type="button"
                  onClick={() => {
                    setSelectedGoalId(goal.id);
                    setHighlightedBlockIndex(null);
                    setConfirmDeleteId(null);
                    setConfirmResetId(null);
                  }}
                  className={`shrink-0 min-w-52 max-w-68 text-left p-3 rounded-2xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-zinc-50 dark:bg-zinc-800/90 border-2 shadow-sm'
                      : 'bg-zinc-50/50 dark:bg-[#181b21] border-zinc-200/80 dark:border-[#242730] hover:border-zinc-300 dark:hover:border-zinc-700'
                  }`}
                  style={isSelected ? { borderColor: goal.color } : undefined}
                >
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: goal.color }}
                      />
                      <span className="text-xs font-semibold text-zinc-900 dark:text-white truncate">
                        {goal.title}
                      </span>
                    </div>
                    <span
                      className="text-[10px] font-bold font-mono-numbers px-1.5 py-0.5 rounded-md shrink-0"
                      style={{
                        backgroundColor: `${goal.color}20`,
                        color: goal.color,
                      }}
                    >
                      {st.percentage.toFixed(0)}%
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[10px] font-bold text-zinc-500 dark:text-zinc-400 font-mono-numbers mb-1.5">
                    <span>{formatCurrency(st.savedAmount)}</span>
                    <span>de {formatCurrency(st.targetAmount)}</span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-zinc-200/80 dark:bg-zinc-700/70 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${st.percentage}%`,
                        backgroundColor: goal.color,
                      }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* 3. EMPTY STATE: INLINE PRE-BUILT TEMPLATES GALLERY */}
      {!activeGoal ? (
        <div className="bg-white dark:bg-[#13151a] border border-zinc-200/80 dark:border-[#242730] rounded-2xl p-6 sm:p-8 shadow-xs space-y-6">
          <div className="text-center max-w-xl mx-auto space-y-2">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shadow-xs">
              <PiggyBank className="w-7 h-7 stroke-[2]" />
            </div>
            <h3 className="text-xl font-bold text-zinc-900 dark:text-white tracking-tight">
              Escolha uma Pré-Tabela para Começar a Guardar!
            </h3>
            <p className="text-xs sm:text-sm font-semibold text-zinc-500 dark:text-zinc-400">
              Cada bloco representa um valor para depositar. Sempre que você guardar o dinheiro, clique no bloco correspondente para marcar e acompanhar seu progresso salvo no banco de dados.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {SAVINGS_TEMPLATES.map(tpl => (
              <div
                key={tpl.id}
                className="card-hover-fx bg-zinc-50/80 dark:bg-[#181b21] border border-zinc-200 dark:border-[#242730] rounded-2xl p-5 flex flex-col justify-between gap-4 hover:border-indigo-400/50 transition-all"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="text-[10px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full"
                      style={{
                        backgroundColor: `${tpl.color}18`,
                        color: tpl.color,
                      }}
                    >
                      {tpl.badge}
                    </span>
                    <span className="text-[11px] font-semibold text-zinc-400 dark:text-zinc-500 font-mono-numbers">
                      {tpl.blockCount} blocos
                    </span>
                  </div>

                  <div>
                    <h4 className="text-base font-semibold text-zinc-900 dark:text-white">
                      {tpl.title}
                    </h4>
                    <p className="text-[11px] font-bold text-zinc-500 dark:text-zinc-400 mt-0.5">
                      {tpl.subtitle}
                    </p>
                  </div>

                  <p className="text-xs font-medium text-zinc-600 dark:text-zinc-400 leading-relaxed">
                    {tpl.description}
                  </p>
                </div>

                <div className="pt-3 border-t border-zinc-200/70 dark:border-[#242730] flex items-center justify-between gap-3">
                  <div>
                    <span className="text-[10px] font-bold uppercase text-zinc-400 block">
                      Total da Meta
                    </span>
                    <span
                      className="text-base font-bold font-mono-numbers"
                      style={{ color: tpl.color }}
                    >
                      {formatCurrency(tpl.targetAmount)}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleCreateFromTemplate(tpl)}
                    className="px-4 py-2 rounded-xl text-white text-xs font-semibold shadow-sm hover:opacity-90 active:scale-95 transition-all cursor-pointer"
                    style={{ backgroundColor: tpl.color }}
                  >
                    Usar Tabela
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        /* 4. ACTIVE GOAL INTERACTIVE DEPOSIT BLOCK TABLE */
        <div className="bg-white dark:bg-[#13151a] border border-zinc-200/80 dark:border-[#242730] rounded-2xl p-5 sm:p-6 shadow-xs space-y-5">
          {/* Goal Header & Management Actions */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-zinc-100 dark:border-[#242730]">
            <div className="space-y-1">
              <div className="flex items-center gap-2.5 flex-wrap">
                <span
                  className="w-3.5 h-3.5 rounded-full shrink-0 shadow-xs"
                  style={{ backgroundColor: activeGoal.color }}
                />
                <h3 className="text-lg sm:text-xl font-bold text-zinc-900 dark:text-white tracking-tight">
                  {activeGoal.title}
                </h3>
                {activeStats?.isCompleted && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                    <Trophy className="w-3 h-3" /> Meta Batida!
                  </span>
                )}
              </div>
              {activeGoal.description && (
                <p className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">
                  {activeGoal.description}
                </p>
              )}
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handlePickRandomBlock}
                disabled={activeStats?.remainingBlocks === 0}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 disabled:opacity-40 text-amber-700 dark:text-amber-300 border border-amber-500/25 text-xs font-semibold transition-all cursor-pointer"
                title="Sortear aleatoriamente um bloco pendente para guardar hoje"
              >
                <Dices className="w-3.5 h-3.5" />
                <span>Sortear Próximo</span>
              </button>

              <button
                type="button"
                onClick={() => openEditGoalModal(activeGoal)}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-zinc-100 dark:bg-[#1c2028] hover:bg-zinc-200 dark:hover:bg-[#262a35] text-zinc-700 dark:text-zinc-200 text-xs font-semibold transition-all cursor-pointer"
                title="Editar nome, descrição ou cor"
              >
                <Edit2 className="w-3.5 h-3.5" />
                <span>Editar</span>
              </button>

              {confirmResetId === activeGoal.id ? (
                <div className="flex items-center gap-1.5 bg-amber-500/10 border border-amber-500/30 rounded-xl px-2.5 py-1">
                  <span className="text-[11px] font-bold text-amber-700 dark:text-amber-300">Zerar?</span>
                  <button
                    type="button"
                    onClick={() => handleResetGoalProgress(activeGoal)}
                    className="px-2 py-1 rounded-lg bg-amber-600 text-white text-[11px] font-semibold cursor-pointer"
                  >
                    Sim
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmResetId(null)}
                    className="px-2 py-1 rounded-lg text-zinc-500 text-[11px] font-bold cursor-pointer"
                  >
                    Não
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setConfirmResetId(activeGoal.id);
                    setConfirmDeleteId(null);
                  }}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-zinc-100 dark:bg-[#1c2028] hover:bg-amber-500/15 hover:text-amber-700 dark:hover:text-amber-300 text-zinc-600 dark:text-zinc-300 text-xs font-semibold transition-all cursor-pointer"
                  title="Desmarcar todos os blocos desta tabela"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Reiniciar</span>
                </button>
              )}

              {confirmDeleteId === activeGoal.id ? (
                <div className="flex items-center gap-1.5 bg-rose-500/10 border border-rose-500/30 rounded-xl px-2.5 py-1">
                  <span className="text-[11px] font-bold text-rose-700 dark:text-rose-300">Excluir?</span>
                  <button
                    type="button"
                    onClick={() => handleDeleteGoal(activeGoal)}
                    className="px-2 py-1 rounded-lg bg-rose-600 text-white text-[11px] font-semibold cursor-pointer"
                  >
                    Sim
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(null)}
                    className="px-2 py-1 rounded-lg text-zinc-500 text-[11px] font-bold cursor-pointer"
                  >
                    Não
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setConfirmDeleteId(activeGoal.id);
                    setConfirmResetId(null);
                  }}
                  className="p-2 rounded-xl bg-zinc-100 dark:bg-[#1c2028] hover:bg-rose-500/15 text-zinc-500 hover:text-rose-600 dark:hover:text-rose-400 transition-all cursor-pointer"
                  title="Excluir tabela"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* Filter & Sort Toolbar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                onClick={() => setBlockFilter('all')}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                  blockFilter === 'all'
                    ? 'bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 shadow-xs'
                    : 'bg-zinc-100 dark:bg-zinc-800/80 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200 dark:hover:bg-[#262a35]'
                }`}
              >
                Todos ({activeStats?.totalBlocks || 0})
              </button>
              <button
                type="button"
                onClick={() => setBlockFilter('pending')}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                  blockFilter === 'pending'
                    ? 'bg-amber-500 text-white shadow-xs'
                    : 'bg-zinc-100 dark:bg-zinc-800/80 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200 dark:hover:bg-[#262a35]'
                }`}
              >
                Faltam ({activeStats?.remainingBlocks || 0})
              </button>
              <button
                type="button"
                onClick={() => setBlockFilter('saved')}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                  blockFilter === 'saved'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'bg-zinc-100 dark:bg-zinc-800/80 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200 dark:hover:bg-[#262a35]'
                }`}
              >
                Guardados ({activeStats?.savedBlocks || 0})
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <ArrowUpDown className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
              <div className="flex items-center bg-zinc-100 dark:bg-[#13151a] border border-zinc-200/80 dark:border-[#242730] rounded-xl p-0.5">
                {[
                  { id: 'index' as BlockSort, label: 'Ordem' },
                  { id: 'asc' as BlockSort, label: 'Menor' },
                  { id: 'desc' as BlockSort, label: 'Maior' },
                ].map(opt => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setBlockSort(opt.id)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer ${
                      blockSort === opt.id
                        ? 'bg-white dark:bg-[#1c2028] text-indigo-600 dark:text-white shadow-2xs'
                        : 'text-zinc-500 dark:text-zinc-400'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* INTERACTIVE BLOCKS TABLE GRID */}
          {displayedBlocks.length === 0 ? (
            <div className="py-12 text-center space-y-2 rounded-2xl bg-zinc-50/70 dark:bg-[#181b21] border border-dashed border-zinc-200 dark:border-[#242730]">
              <CheckCircle2 className="w-9 h-9 mx-auto text-emerald-500" />
              <p className="text-sm font-semibold text-zinc-800 dark:text-zinc-200">
                {blockFilter === 'pending'
                  ? 'Nenhum bloco pendente! Você completou todos os depósitos.'
                  : 'Nenhum bloco guardado ainda. Clique nos blocos em "Todos" para começar!'}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-7 lg:grid-cols-10 gap-2.5">
              {displayedBlocks.map(block => {
                const isHighlighted = highlightedBlockIndex === block.index;
                const savedDateStr = block.savedAt
                  ? new Date(block.savedAt).toLocaleDateString('pt-BR', {
                      day: '2-digit',
                      month: '2-digit',
                      year: '2-digit',
                    })
                  : null;

                return (
                  <motion.button
                    key={block.index}
                    ref={el => {
                      blockButtonRefs.current[block.index] = el;
                    }}
                    type="button"
                    whileTap={{ scale: 0.93 }}
                    onClick={() => handleToggleBlock(activeGoal, block.index)}
                    title={
                      block.saved
                        ? `Guardado${savedDateStr ? ` em ${savedDateStr}` : ''} — Clique para desmarcar`
                        : `Bloco #${block.index}: Clique para marcar ${formatCurrency(block.amount)} como guardado`
                    }
                    className={`relative group rounded-2xl p-2.5 sm:p-3 border text-left transition-all cursor-pointer select-none flex flex-col justify-between min-h-18 sm:min-h-20 ${
                      block.saved
                        ? 'text-white shadow-md border-transparent'
                        : isHighlighted
                        ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-500 ring-2 ring-amber-400/60 shadow-lg animate-pulse'
                        : 'bg-zinc-50/90 dark:bg-[#181b21] border-zinc-200/90 dark:border-[#242730] hover:border-indigo-400/70 dark:hover:border-indigo-500/60 hover:bg-white dark:hover:bg-[#1f232c]/80 hover:-translate-y-0.5 hover:shadow-sm'
                    }`}
                    style={
                      block.saved
                        ? {
                            backgroundColor: activeGoal.color,
                            boxShadow: `0 6px 16px -6px ${activeGoal.color}80`,
                          }
                        : undefined
                    }
                  >
                    <div className="flex items-center justify-between gap-1 w-full">
                      <span
                        className={`text-[10px] font-semibold font-mono-numbers ${
                          block.saved ? 'text-white/80' : 'text-zinc-400 dark:text-zinc-500'
                        }`}
                      >
                        #{block.index}
                      </span>
                      {block.saved ? (
                        <span className="w-4 h-4 rounded-full bg-white/25 flex items-center justify-center">
                          <Check className="w-2.5 h-2.5 stroke-3 text-white" />
                        </span>
                      ) : (
                        <span className="w-3.5 h-3.5 rounded-full border border-zinc-300 dark:border-[#2f333e] group-hover:border-indigo-400 transition-colors" />
                      )}
                    </div>

                    <div className="mt-1.5">
                      <div
                        className={`text-xs sm:text-[13px] font-semibold font-mono-numbers tracking-tight leading-tight truncate ${
                          block.saved ? 'text-white' : 'text-zinc-900 dark:text-zinc-100'
                        }`}
                      >
                        {formatCurrency(block.amount)}
                      </div>
                      {block.saved && savedDateStr && (
                        <div className="text-[9px] font-bold text-white/80 mt-0.5 truncate">
                          {savedDateStr}
                        </div>
                      )}
                    </div>
                  </motion.button>
                );
              })}
            </div>
          )}

          {/* Legend Footer */}
          <div className="pt-3 border-t border-zinc-100 dark:border-[#242730] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] font-bold text-zinc-500 dark:text-zinc-400">
            <div className="flex items-center gap-4 flex-wrap">
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-zinc-200 dark:bg-[#1c2028] border border-zinc-300 dark:border-[#2f333e]" />
                A guardar
              </span>
              <span className="flex items-center gap-1.5">
                <span
                  className="w-3 h-3 rounded"
                  style={{ backgroundColor: activeGoal.color }}
                />
                Guardado (clique novamente para desfazer)
              </span>
            </div>
            <span className="font-mono-numbers text-zinc-600 dark:text-zinc-300">
              {formatCurrency(activeStats?.savedAmount || 0)} / {formatCurrency(activeStats?.targetAmount || 0)}
            </span>
          </div>
        </div>
      )}

      {/* MODAL 1: PRE-BUILT TEMPLATES GALLERY */}
      <AnimatePresence>
        {isTemplatesModalOpen && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/70 backdrop-blur-xs overflow-y-auto">
            <motion.div
              initial={{ opacity: 0, scale: 0.98, y: 24 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.98, y: 24 }}
              transition={{ type: 'spring', stiffness: 380, damping: 30 }}
              className="w-full max-w-4xl bg-white dark:bg-[#13151a] border-t sm:border border-zinc-200 dark:border-[#242730] rounded-t-2xl sm:rounded-2xl shadow-2xl overflow-hidden sm:my-auto max-h-[92dvh] sm:max-h-[90vh] flex flex-col pb-safe"
            >
              <div className="px-6 py-5 border-b border-zinc-200/70 dark:border-[#242730] flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base sm:text-lg font-bold text-zinc-900 dark:text-white">
                      Pré-Tabelas Prontas de Economia
                    </h3>
                    <p className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">
                      Selecione um modelo pronto para adicionar à sua conta em 1 clique
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsTemplatesModalOpen(false)}
                  className="p-2 rounded-xl text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-[#1f232c] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-5 sm:p-6 overflow-y-auto grid grid-cols-1 md:grid-cols-2 gap-4">
                {SAVINGS_TEMPLATES.map(tpl => (
                  <div
                    key={tpl.id}
                    className="bg-zinc-50/80 dark:bg-[#181b21] border border-zinc-200 dark:border-[#242730] rounded-2xl p-5 flex flex-col justify-between gap-4 hover:border-indigo-400/50 transition-all"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span
                          className="text-[10px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full"
                          style={{
                            backgroundColor: `${tpl.color}18`,
                            color: tpl.color,
                          }}
                        >
                          {tpl.badge}
                        </span>
                        <span className="text-[11px] font-bold text-zinc-400 font-mono-numbers">
                          {tpl.blockCount} blocos • {formatCurrency(tpl.minBlock)} a {formatCurrency(tpl.maxBlock)}
                        </span>
                      </div>

                      <h4 className="text-base font-semibold text-zinc-900 dark:text-white">
                        {tpl.title}
                      </h4>
                      <p className="text-xs font-medium text-zinc-600 dark:text-zinc-400 leading-relaxed">
                        {tpl.description}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-zinc-200/70 dark:border-[#242730] flex items-center justify-between gap-3">
                      <div>
                        <span className="text-[10px] font-bold uppercase text-zinc-400 block">
                          Meta Final
                        </span>
                        <span
                          className="text-base font-bold font-mono-numbers"
                          style={{ color: tpl.color }}
                        >
                          {formatCurrency(tpl.targetAmount)}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCreateFromTemplate(tpl)}
                        className="px-4 py-2 rounded-xl text-white text-xs font-semibold shadow-sm hover:opacity-90 active:scale-95 transition-all cursor-pointer"
                        style={{ backgroundColor: tpl.color }}
                      >
                        Criar com esta Tabela
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL 2: CREATE CUSTOM TABLE / EDIT GOAL */}
      <AnimatePresence>
        {isCustomModalOpen && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/70 backdrop-blur-xs overflow-y-auto">
            <motion.div
              initial={{ opacity: 0, scale: 0.98, y: 24 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.98, y: 24 }}
              transition={{ type: 'spring', stiffness: 380, damping: 30 }}
              className="w-full max-w-xl bg-white dark:bg-[#13151a] border-t sm:border border-zinc-200 dark:border-[#242730] rounded-t-2xl sm:rounded-2xl shadow-2xl overflow-hidden sm:my-auto max-h-[92dvh] sm:max-h-[90vh] flex flex-col pb-safe"
            >
              <div className="px-6 py-5 border-b border-zinc-200/70 dark:border-[#242730] flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div
                    className="w-10 h-10 rounded-2xl flex items-center justify-center text-white shadow-sm"
                    style={{ backgroundColor: formColor }}
                  >
                    <PiggyBank className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-semibold text-zinc-900 dark:text-white">
                      {editingGoal ? 'Editar Meta de Economia' : 'Criar Tabela Personalizada'}
                    </h3>
                    <p className="text-[11px] font-bold text-zinc-500 dark:text-zinc-400">
                      {editingGoal
                        ? 'Altere título, descrição ou cor de destaque'
                        : 'Defina quantidade de blocos e valores para sua meta'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setIsCustomModalOpen(false);
                    setEditingGoal(null);
                  }}
                  className="p-2 rounded-xl text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-[#1f232c] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSubmitCustomOrEdit} className="p-6 overflow-y-auto space-y-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1.5">
                    Nome da Meta
                  </label>
                  <input
                    type="text"
                    required
                    value={formTitle}
                    onChange={e => setFormTitle(e.target.value)}
                    placeholder="Ex: Viagem de Férias, Reserva de Emergência, Notebook Novo..."
                    className="w-full rounded-2xl bg-zinc-50 dark:bg-[#13151a] border border-zinc-200 dark:border-[#2f333e] px-3.5 py-2.5 text-xs font-bold text-zinc-900 dark:text-white outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1.5">
                    Descrição / Motivação (Opcional)
                  </label>
                  <input
                    type="text"
                    value={formDescription}
                    onChange={e => setFormDescription(e.target.value)}
                    placeholder="Ex: Guardar toda semana até dezembro"
                    className="w-full rounded-2xl bg-zinc-50 dark:bg-[#13151a] border border-zinc-200 dark:border-[#2f333e] px-3.5 py-2.5 text-xs font-bold text-zinc-900 dark:text-white outline-none focus:border-indigo-500"
                  />
                </div>

                {/* Color selector */}
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-2">
                    Cor da Tabela
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {GOAL_COLORS.map(c => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setFormColor(c.id)}
                        title={c.label}
                        className={`w-8 h-8 rounded-xl flex items-center justify-center transition-transform cursor-pointer ${
                          formColor === c.id ? 'scale-110 ring-2 ring-offset-2 ring-zinc-900 dark:ring-white dark:ring-offset-[#111726]' : 'hover:scale-105'
                        }`}
                        style={{ backgroundColor: c.id }}
                      >
                        {formColor === c.id && <Check className="w-4 h-4 text-white stroke-3" />}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Table Generation Settings (only when creating new) */}
                {!editingGoal && (
                  <>
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-2">
                        Formato dos Blocos
                      </label>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        {[
                          { id: 'equal' as CustomGenerationMode, label: 'Dividir Meta', desc: 'Valor total ÷ blocos' },
                          { id: 'fixed_value' as CustomGenerationMode, label: 'Valor Fixo', desc: 'Todos iguais' },
                          { id: 'progressive' as CustomGenerationMode, label: 'Progressivo', desc: 'Cresce a cada bloco' },
                        ].map(opt => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setFormMode(opt.id)}
                            className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                              formMode === opt.id
                                ? 'bg-indigo-600 text-white border-indigo-500 shadow-sm'
                                : 'bg-zinc-50 dark:bg-[#13151a] border-zinc-200 dark:border-[#2f333e] text-zinc-700 dark:text-zinc-300'
                            }`}
                          >
                            <div className="text-xs font-semibold">{opt.label}</div>
                            <div className={`text-[10px] font-semibold mt-0.5 ${formMode === opt.id ? 'text-indigo-100' : 'text-zinc-400'}`}>
                              {opt.desc}
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1.5">
                          Quantidade de Blocos (2 a 365)
                        </label>
                        <input
                          type="number"
                          min={2}
                          max={365}
                          required
                          value={formBlockCount}
                          onChange={e => setFormBlockCount(e.target.value)}
                          className="w-full rounded-2xl bg-zinc-50 dark:bg-[#13151a] border border-zinc-200 dark:border-[#2f333e] px-3.5 py-2.5 text-xs font-bold text-zinc-900 dark:text-white outline-none focus:border-indigo-500 font-mono-numbers"
                        />
                      </div>

                      {formMode === 'equal' && (
                        <div>
                          <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1.5">
                            Valor Total da Meta ({currencySymbol})
                          </label>
                          <input
                            type="number"
                            min={1}
                            step="any"
                            required
                            value={formTargetAmount}
                            onChange={e => setFormTargetAmount(e.target.value)}
                            className="w-full rounded-2xl bg-zinc-50 dark:bg-[#13151a] border border-zinc-200 dark:border-[#2f333e] px-3.5 py-2.5 text-xs font-bold text-zinc-900 dark:text-white outline-none focus:border-indigo-500 font-mono-numbers"
                          />
                        </div>
                      )}

                      {formMode === 'fixed_value' && (
                        <div>
                          <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1.5">
                            Valor de Cada Bloco ({currencySymbol})
                          </label>
                          <input
                            type="number"
                            min={1}
                            step="any"
                            required
                            value={formFixedAmount}
                            onChange={e => setFormFixedAmount(e.target.value)}
                            className="w-full rounded-2xl bg-zinc-50 dark:bg-[#13151a] border border-zinc-200 dark:border-[#2f333e] px-3.5 py-2.5 text-xs font-bold text-zinc-900 dark:text-white outline-none focus:border-indigo-500 font-mono-numbers"
                          />
                        </div>
                      )}

                      {formMode === 'progressive' && (
                        <div>
                          <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1.5">
                            Incremento por Bloco ({currencySymbol})
                          </label>
                          <input
                            type="number"
                            min={1}
                            step="any"
                            required
                            value={formStepAmount}
                            onChange={e => setFormStepAmount(e.target.value)}
                            className="w-full rounded-2xl bg-zinc-50 dark:bg-[#13151a] border border-zinc-200 dark:border-[#2f333e] px-3.5 py-2.5 text-xs font-bold text-zinc-900 dark:text-white outline-none focus:border-indigo-500 font-mono-numbers"
                          />
                        </div>
                      )}
                    </div>

                    {/* Live Preview Box */}
                    <div className="rounded-2xl p-4 bg-zinc-50 dark:bg-[#181b21] border border-zinc-200 dark:border-[#242730] space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                          Prévia da Tabela Gerada
                        </span>
                        <span
                          className="text-sm font-bold font-mono-numbers"
                          style={{ color: formColor }}
                        >
                          Total: {formatCurrency(customPreview.total)}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {customPreview.blocks.slice(0, 8).map(b => (
                          <span
                            key={b.index}
                            className="px-2 py-1 rounded-lg bg-white dark:bg-[#1c2028] border border-zinc-200 dark:border-[#2f333e] text-[10px] font-bold font-mono-numbers text-zinc-700 dark:text-zinc-200"
                          >
                            #{b.index} {formatCurrency(b.amount)}
                          </span>
                        ))}
                        {customPreview.blocks.length > 8 && (
                          <span className="px-2 py-1 text-[10px] font-bold text-zinc-400">
                            +{customPreview.blocks.length - 8} blocos...
                          </span>
                        )}
                      </div>
                    </div>
                  </>
                )}

                <div className="pt-2 flex items-center justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setIsCustomModalOpen(false);
                      setEditingGoal(null);
                    }}
                    className="px-4 py-2.5 rounded-2xl bg-zinc-100 dark:bg-[#1c2028] text-zinc-600 dark:text-zinc-300 text-xs font-semibold cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-2xl text-white text-xs font-semibold uppercase tracking-wider shadow-md hover:opacity-95 cursor-pointer"
                    style={{ backgroundColor: formColor }}
                  >
                    {editingGoal ? 'Salvar Alterações' : 'Criar Tabela'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
