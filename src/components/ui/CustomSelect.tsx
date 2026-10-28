import React, { useState, useRef, useEffect, useLayoutEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronDown, Check } from 'lucide-react';

export interface SelectOption {
  value: string | number;
  label: string;
  icon?: React.ReactNode;
  dotColor?: string;
  badge?: string;
  disabled?: boolean;
}

export interface CustomSelectProps {
  value: string | number;
  onChange: (value: string) => void;
  options: SelectOption[];
  placeholder?: string;
  icon?: React.ReactNode;
  dotColor?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  variant?: 'default' | 'indigo' | 'subtle';
  className?: string;
  triggerClassName?: string;
  menuMinWidth?: number;
  title?: string;
  disabled?: boolean;
  autoOpen?: boolean;
  onClose?: () => void;
}

export function CustomSelect({
  value,
  onChange,
  options,
  placeholder = 'Selecionar...',
  icon,
  dotColor,
  size = 'md',
  variant = 'default',
  className = '',
  triggerClassName = '',
  menuMinWidth = 180,
  title,
  disabled = false,
  autoOpen = false,
  onClose,
}: CustomSelectProps) {
  const [isOpen, setIsOpen] = useState(autoOpen);
  const [highlightedIndex, setHighlightedIndex] = useState<number>(-1);
  const [coords, setCoords] = useState<{
    top?: number;
    bottom?: number;
    left: number;
    width: number;
    openUpward: boolean;
  }>({ left: 0, width: 180, openUpward: false });

  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const optionRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const stringValue = String(value ?? '');
  const visibleOptions = options.filter(opt => !opt.disabled);
  const selectedIndex = visibleOptions.findIndex(opt => String(opt.value) === stringValue);
  const selectedOption = visibleOptions.find(opt => String(opt.value) === stringValue);

  const activeDotColor = selectedOption?.dotColor || dotColor;
  const activeIcon = selectedOption?.icon || icon;

  const updatePosition = useCallback(() => {
    if (!triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const viewportHeight = window.innerHeight;
    const viewportWidth = window.innerWidth;
    const estimatedHeight = Math.min(visibleOptions.length * 38 + 16, 272);

    const spaceBelow = viewportHeight - rect.bottom;
    const spaceAbove = rect.top;
    const openUpward = spaceBelow < estimatedHeight && spaceAbove > spaceBelow;

    const computedWidth = Math.max(rect.width, menuMinWidth);
    const maxLeft = Math.max(8, viewportWidth - computedWidth - 12);
    const clampedLeft = Math.min(Math.max(8, rect.left), maxLeft);

    if (openUpward) {
      setCoords({
        bottom: viewportHeight - rect.top + 6,
        left: clampedLeft,
        width: computedWidth,
        openUpward: true,
      });
    } else {
      setCoords({
        top: rect.bottom + 6,
        left: clampedLeft,
        width: computedWidth,
        openUpward: false,
      });
    }
  }, [visibleOptions.length, menuMinWidth]);

  const closeMenu = useCallback(() => {
    setIsOpen(false);
    if (onClose) onClose();
  }, [onClose]);

  useLayoutEffect(() => {
    if (isOpen) {
      updatePosition();
      setHighlightedIndex(selectedIndex >= 0 ? selectedIndex : 0);
    }
  }, [isOpen, updatePosition, selectedIndex]);

  useEffect(() => {
    if (!isOpen) return;

    const timer = requestAnimationFrame(() => {
      if (selectedIndex >= 0 && optionRefs.current[selectedIndex]) {
        optionRefs.current[selectedIndex]?.scrollIntoView({ block: 'nearest' });
      }
    });

    const handleScrollOrResize = (e: Event) => {
      if (menuRef.current && e.target instanceof Node && menuRef.current.contains(e.target)) {
        return;
      }
      updatePosition();
    };

    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        triggerRef.current &&
        !triggerRef.current.contains(target) &&
        menuRef.current &&
        !menuRef.current.contains(target)
      ) {
        closeMenu();
      }
    };

    window.addEventListener('resize', handleScrollOrResize);
    window.addEventListener('scroll', handleScrollOrResize, true);
    document.addEventListener('mousedown', handleClickOutside);

    return () => {
      cancelAnimationFrame(timer);
      window.removeEventListener('resize', handleScrollOrResize);
      window.removeEventListener('scroll', handleScrollOrResize, true);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen, selectedIndex, updatePosition, closeMenu]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (disabled) return;

    if (!isOpen) {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        setIsOpen(true);
      }
      return;
    }

    if (e.key === 'Escape') {
      e.preventDefault();
      closeMenu();
      triggerRef.current?.focus();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedIndex(prev => {
        const resolved = prev + 1 < visibleOptions.length ? prev + 1 : prev;
        optionRefs.current[resolved]?.scrollIntoView({ block: 'nearest' });
        return resolved;
      });
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIndex(prev => {
        const resolved = prev - 1 >= 0 ? prev - 1 : prev;
        optionRefs.current[resolved]?.scrollIntoView({ block: 'nearest' });
        return resolved;
      });
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      const targetOpt = visibleOptions[highlightedIndex];
      if (targetOpt) {
        onChange(String(targetOpt.value));
        closeMenu();
        triggerRef.current?.focus();
      }
    } else if (e.key === 'Tab') {
      closeMenu();
    }
  };

  // Size classes
  const sizeClasses = {
    xs: 'px-2 py-1 text-[11px] rounded-lg gap-1.5 min-h-7',
    sm: 'px-2.5 py-1.5 text-xs rounded-xl gap-1.5 min-h-8.5',
    md: 'px-3.5 py-2 text-xs rounded-2xl gap-2 min-h-9.5',
    lg: 'px-3.5 py-2.5 text-xs sm:text-sm rounded-2xl gap-2 min-h-10.5',
  }[size];

  // Variant classes
  const variantClasses = {
    default: isOpen
      ? 'bg-white dark:bg-slate-900 border-indigo-500 dark:border-indigo-400 ring-2 ring-indigo-500/20 text-slate-900 dark:text-white shadow-md shadow-indigo-500/10'
      : 'bg-linear-to-b from-white to-slate-50/90 dark:from-[#0f172a] dark:to-[#0a0f1d] border-slate-200/90 dark:border-slate-700/85 hover:border-indigo-300 dark:hover:border-indigo-500/50 text-slate-800 dark:text-zinc-100 shadow-xs',
    indigo: isOpen
      ? 'bg-indigo-50 dark:bg-indigo-950/60 border-indigo-500 dark:border-indigo-400 ring-2 ring-indigo-500/25 text-indigo-700 dark:text-indigo-200 shadow-md shadow-indigo-500/15'
      : 'bg-linear-to-b from-indigo-50/80 to-white dark:from-indigo-950/40 dark:to-slate-900 border-indigo-200 dark:border-indigo-500/35 hover:border-indigo-400 dark:hover:border-indigo-400 text-indigo-600 dark:text-indigo-300 shadow-xs',
    subtle: isOpen
      ? 'bg-white dark:bg-slate-800 border-indigo-400 dark:border-indigo-500 text-indigo-600 dark:text-indigo-300 ring-2 ring-indigo-500/20'
      : 'bg-slate-50/90 dark:bg-slate-800/80 border-slate-200/80 dark:border-slate-700/80 hover:border-indigo-300 dark:hover:border-indigo-500/40 text-slate-700 dark:text-zinc-200',
  }[variant];

  return (
    <div className={`relative inline-flex ${className}`}>
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        onClick={() => !disabled && setIsOpen(prev => !prev)}
        onKeyDown={handleKeyDown}
        title={title}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        className={`header-tactile-btn w-full flex items-center justify-between border font-extrabold transition-all duration-200 outline-none cursor-pointer select-none group ${sizeClasses} ${variantClasses} ${
          disabled ? 'opacity-50 cursor-not-allowed' : ''
        } ${triggerClassName}`}
      >
        <span className="flex items-center gap-2 min-w-0 truncate">
          {activeDotColor && (
            <span
              className="w-2.5 h-2.5 rounded-full shrink-0 shadow-2xs ring-2 ring-white/60 dark:ring-black/40 transition-transform group-hover:scale-110"
              style={{ backgroundColor: activeDotColor }}
            />
          )}
          {activeIcon && !activeDotColor && (
            <span className="shrink-0 text-slate-400 dark:text-zinc-400 group-hover:text-indigo-500 dark:group-hover:text-indigo-400 transition-colors flex items-center">
              {activeIcon}
            </span>
          )}
          <span className="truncate">
            {selectedOption && !selectedOption.disabled ? selectedOption.label : placeholder}
          </span>
        </span>

        <span
          className={`shrink-0 flex items-center justify-center rounded-md transition-colors ${
            size === 'xs' ? 'w-3.5 h-3.5' : 'w-4 h-4'
          } ${
            isOpen
              ? 'text-indigo-600 dark:text-indigo-400'
              : 'text-slate-400 dark:text-zinc-400 group-hover:text-indigo-500 dark:group-hover:text-indigo-400'
          }`}
        >
          <ChevronDown
            className={`w-3.5 h-3.5 stroke-[2.5] transition-transform duration-300 ${
              isOpen ? 'rotate-180' : ''
            }`}
          />
        </span>
      </button>

      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {isOpen && (
              <motion.div
                ref={menuRef}
                role="listbox"
                initial={{
                  opacity: 0,
                  scale: 0.95,
                  y: coords.openUpward ? 6 : -6,
                }}
                animate={{
                  opacity: 1,
                  scale: 1,
                  y: 0,
                }}
                exit={{
                  opacity: 0,
                  scale: 0.95,
                  y: coords.openUpward ? 6 : -6,
                }}
                transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                style={{
                  position: 'fixed',
                  top: coords.top,
                  bottom: coords.bottom,
                  left: coords.left,
                  minWidth: coords.width,
                  maxWidth: 'min(92vw, 340px)',
                  zIndex: 9999,
                }}
                className="rounded-2xl bg-white/95 dark:bg-[#0f172a]/95 backdrop-blur-xl border border-slate-200/95 dark:border-slate-700/90 shadow-2xl shadow-slate-900/20 dark:shadow-black/70 p-1.5 overflow-hidden"
              >
                {/* Top subtle gradient beam */}
                <div className="absolute inset-x-4 top-0 h-[2px] bg-linear-to-r from-transparent via-indigo-500/60 to-transparent pointer-events-none" />

                <div className="max-h-64 overflow-y-auto custom-scrollbar space-y-0.5 pr-0.5">
                  {options
                    .filter(opt => !opt.disabled)
                    .map((opt, idx) => {
                      const isSelected = String(opt.value) === stringValue;
                      const isHighlighted = idx === highlightedIndex;

                      return (
                        <button
                          key={`${opt.value}-${idx}`}
                          ref={el => {
                            optionRefs.current[idx] = el;
                          }}
                          type="button"
                          role="option"
                          aria-selected={isSelected}
                          onMouseEnter={() => setHighlightedIndex(idx)}
                          onClick={() => {
                            onChange(String(opt.value));
                            closeMenu();
                          }}
                          className={`w-full flex items-center justify-between gap-2.5 px-3 py-2 rounded-xl text-xs transition-all duration-150 cursor-pointer text-left group/opt ${
                            isSelected
                              ? 'bg-linear-to-r from-indigo-500/12 via-indigo-500/8 to-violet-500/10 dark:from-indigo-500/25 dark:via-indigo-500/15 dark:to-violet-500/15 text-indigo-600 dark:text-indigo-300 font-black border border-indigo-500/20 shadow-2xs'
                              : isHighlighted
                              ? 'bg-slate-100/90 dark:bg-slate-800/90 text-slate-900 dark:text-white font-bold translate-x-0.5'
                              : 'text-slate-700 dark:text-zinc-300 font-semibold hover:bg-slate-100/80 dark:hover:bg-slate-800/70'
                          }`}
                        >
                          <span className="flex items-center gap-2 min-w-0 truncate">
                            {opt.dotColor && (
                              <span
                                className="w-2.5 h-2.5 rounded-full shrink-0 shadow-2xs ring-1 ring-black/10 dark:ring-white/20"
                                style={{ backgroundColor: opt.dotColor }}
                              />
                            )}
                            {opt.icon && !opt.dotColor && (
                              <span
                                className={`shrink-0 flex items-center ${
                                  isSelected
                                    ? 'text-indigo-600 dark:text-indigo-400'
                                    : 'text-slate-400 dark:text-zinc-400 group-hover/opt:text-indigo-500'
                                }`}
                              >
                                {opt.icon}
                              </span>
                            )}
                            <span className="truncate">{opt.label}</span>
                          </span>

                          <span className="flex items-center gap-1.5 shrink-0">
                            {opt.badge && (
                              <span className="px-1.5 py-0.5 rounded-md text-[10px] font-black bg-slate-200/70 dark:bg-slate-700 text-slate-600 dark:text-zinc-300">
                                {opt.badge}
                              </span>
                            )}
                            {isSelected && (
                              <span className="w-4 h-4 rounded-full bg-indigo-500/15 dark:bg-indigo-400/20 text-indigo-600 dark:text-indigo-300 flex items-center justify-center">
                                <Check className="w-3 h-3 stroke-[3]" />
                              </span>
                            )}
                          </span>
                        </button>
                      );
                    })}
                </div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </div>
  );
}
