import {
  Utensils, 
  Car, 
  Home, 
  Film, 
  HeartPulse, 
  GraduationCap, 
  Shirt, 
  PawPrint, 
  Sofa, 
  Landmark, 
  TrendingUp, 
  Laptop, 
  Sparkles, 
  Gift, 
  CircleEllipsis, 
  Briefcase, 
  Coffee, 
  Music, 
  ShoppingBag, 
  Plane, 
  Gamepad2, 
  Wrench, 
  Scissors, 
  Zap,
  LucideIcon
} from 'lucide-react';

export interface IconOption {
  name: string;
  icon: LucideIcon;
  label: string;
}

export const ICON_OPTIONS: IconOption[] = [
  { name: 'Utensils', icon: Utensils, label: 'Alimentação' },
  { name: 'Car', icon: Car, label: 'Transporte' },
  { name: 'Home', icon: Home, label: 'Moradia' },
  { name: 'Film', icon: Film, label: 'Lazer' },
  { name: 'HeartPulse', icon: HeartPulse, label: 'Saúde' },
  { name: 'GraduationCap', icon: GraduationCap, label: 'Educação' },
  { name: 'Shirt', icon: Shirt, label: 'Vestuário' },
  { name: 'PawPrint', icon: PawPrint, label: 'Pets' },
  { name: 'Sofa', icon: Sofa, label: 'Casa' },
  { name: 'Landmark', icon: Landmark, label: 'Finanças' },
  { name: 'TrendingUp', icon: TrendingUp, label: 'Investimentos' },
  { name: 'Laptop', icon: Laptop, label: 'Tecnologia' },
  { name: 'Sparkles', icon: Sparkles, label: 'Beleza' },
  { name: 'Gift', icon: Gift, label: 'Presentes' },
  { name: 'Briefcase', icon: Briefcase, label: 'Trabalho' },
  { name: 'Coffee', icon: Coffee, label: 'Café' },
  { name: 'Music', icon: Music, label: 'Música' },
  { name: 'ShoppingBag', icon: ShoppingBag, label: 'Compras' },
  { name: 'Plane', icon: Plane, label: 'Viagem' },
  { name: 'Gamepad2', icon: Gamepad2, label: 'Games' },
  { name: 'Wrench', icon: Wrench, label: 'Serviços' },
  { name: 'Scissors', icon: Scissors, label: 'Cuidados' },
  { name: 'Zap', icon: Zap, label: 'Energia' },
  { name: 'CircleEllipsis', icon: CircleEllipsis, label: 'Outros' },
];

export interface ColorGroup {
  group: string;
  colors: { name: string; hex: string }[];
}

export const COLOR_PALETTE_GROUPS: ColorGroup[] = [
  {
    group: 'Índigos & Violetas',
    colors: [
      { name: 'Índigo', hex: '#6366f1' },
      { name: 'Violeta', hex: '#8b5cf6' },
      { name: 'Púrpura', hex: '#7c3aed' },
      { name: 'Lavanda', hex: '#a855f7' },
    ],
  },
  {
    group: 'Azuis & Cianos',
    colors: [
      { name: 'Azul Finanças', hex: '#3b82f6' },
      { name: 'Cobalto', hex: '#2563eb' },
      { name: 'Ciano Neón', hex: '#06b6d4' },
      { name: 'Azul Céu', hex: '#0ea5e9' },
    ],
  },
  {
    group: 'Verdes & Esmeraldas',
    colors: [
      { name: 'Esmeralda', hex: '#10b981' },
      { name: 'Verde Jade', hex: '#059669' },
      { name: 'Teal Moderno', hex: '#14b8a6' },
      { name: 'Verde Lima', hex: '#84cc16' },
    ],
  },
  {
    group: 'Laranjas & Dourados',
    colors: [
      { name: 'Âmbar Dourado', hex: '#f59e0b' },
      { name: 'Laranja Solar', hex: '#f97316' },
      { name: 'Dourado Real', hex: '#eab308' },
      { name: 'Terracota', hex: '#ea580c' },
    ],
  },
  {
    group: 'Vermelhos & Rosas',
    colors: [
      { name: 'Rose Elegante', hex: '#f43f5e' },
      { name: 'Vermelho Ruby', hex: '#ef4444' },
      { name: 'Rosa Chiclete', hex: '#ec4899' },
      { name: 'Fúcsia Vibrante', hex: '#d946ef' },
    ],
  },
  {
    group: 'Neutros & Sofisticados',
    colors: [
      { name: 'Slate Metálico', hex: '#64748b' },
      { name: 'Grafite Escuro', hex: '#475569' },
      { name: 'Bronze Fosco', hex: '#78350f' },
      { name: 'Noite Profunda', hex: '#1e293b' },
    ],
  },
];

export const PRESET_COLORS: string[] = COLOR_PALETTE_GROUPS.flatMap(g => g.colors.map(c => c.hex));

export const ACCOUNT_SUGGESTIONS: string[] = [
  'Nubank',
  'Itaú',
  'Inter',
  'Bradesco',
  'Santander',
  'C6 Bank',
  'Carteira (Dinheiro)',
  'XP Investimentos',
  'BTG Pactual',
  'Banco do Brasil'
];

export type SettingsTab = 'perfil' | 'aparencia' | 'categorias' | 'contas' | 'orcamentos' | 'seguranca' | 'dados';
