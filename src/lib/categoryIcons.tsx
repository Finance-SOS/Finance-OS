import React from 'react';
import {
  Utensils, Car, Home, Film, HeartPulse, GraduationCap, CircleEllipsis,
  Shirt, PawPrint, Sofa, Landmark, TrendingUp, Laptop, Sparkles, Gift,
  Briefcase, Coffee, Music, ShoppingBag, Plane, Gamepad2, Wrench, Scissors, Zap,
  Receipt, CircleDollarSign
} from 'lucide-react';
import { resolveCategoryKey } from './settings';
import { formatDate } from './utils';

export const CATEGORY_ICON_MAP: Record<string, React.ElementType> = {
  Utensils,
  Car,
  Home,
  Film,
  HeartPulse,
  GraduationCap,
  Shirt,
  PawPrint,
  Dog: PawPrint,
  Sofa,
  Armchair: Sofa,
  Landmark,
  Receipt,
  TrendingUp,
  Laptop,
  Sparkles,
  Gift,
  Briefcase,
  Coffee,
  Music,
  ShoppingBag,
  Plane,
  Gamepad2,
  Wrench,
  Scissors,
  Zap,
  CircleDollarSign,
  CircleEllipsis,
};

export function getCategoryIcon(category: string, customCats: any[] = []): React.ReactNode {
  const canonical = resolveCategoryKey(category, customCats);
  switch (canonical) {
    case 'alimentacao': return <Utensils className="w-4 h-4 text-orange-500" />;
    case 'transporte': return <Car className="w-4 h-4 text-blue-500" />;
    case 'moradia': return <Home className="w-4 h-4 text-violet-500" />;
    case 'lazer': return <Film className="w-4 h-4 text-pink-500" />;
    case 'saude': return <HeartPulse className="w-4 h-4 text-emerald-500" />;
    case 'educacao': return <GraduationCap className="w-4 h-4 text-amber-500" />;
    case 'vestuario': return <Shirt className="w-4 h-4 text-purple-500" />;
    case 'pet': return <PawPrint className="w-4 h-4 text-teal-500" />;
    case 'casa': return <Sofa className="w-4 h-4 text-indigo-500" />;
    case 'impostos': return <Landmark className="w-4 h-4 text-red-500" />;
    case 'investimentos': return <TrendingUp className="w-4 h-4 text-green-500" />;
    case 'tecnologia': return <Laptop className="w-4 h-4 text-sky-500" />;
    case 'beleza': return <Sparkles className="w-4 h-4 text-rose-500" />;
    case 'presentes': return <Gift className="w-4 h-4 text-amber-400" />;
    default: {
      const customCat = customCats.find((c) => c.id === canonical || c.id === category);
      if (customCat && (customCat as any).icon && CATEGORY_ICON_MAP[(customCat as any).icon]) {
        const Icon = CATEGORY_ICON_MAP[(customCat as any).icon];
        return <Icon className="w-4 h-4" style={{ color: customCat.color }} />;
      }
      return <CircleEllipsis className="w-4 h-4 text-gray-500" />;
    }
  }
}

export function formatFullDate(dateString: string): string {
  if (!dateString) return '-';
  const parts = dateString.split('-');
  if (parts.length === 3) {
    const [year, month, day] = parts;
    return `${day}/${month}/${year}`;
  }
  return formatDate(dateString);
}
