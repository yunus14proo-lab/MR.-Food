'use client';

import { create } from 'zustand';

import type { Product } from '@/types';

export type ToastKind = 'success' | 'info' | 'error';

interface ToastState {
  id: number;
  text: string;
  kind: ToastKind;
}

interface UiState {
  /* Mahsulot bottom sheet */
  sheetProduct: Product | null;
  openProduct: (product: Product) => void;
  closeProduct: () => void;

  /* Katalog filtrlari */
  searchQuery: string;
  activeCategory: string;
  setSearchQuery: (query: string) => void;
  setActiveCategory: (categoryId: string) => void;

  /* Stories */
  activeStory: number | null;
  openStory: (index: number) => void;
  closeStory: () => void;

  /* Toast */
  toast: ToastState | null;
  showToast: (text: string, kind?: ToastKind) => void;
  hideToast: () => void;
}

let toastSeq = 0;

export const useUiStore = create<UiState>((set) => ({
  sheetProduct: null,
  openProduct: (product) => set({ sheetProduct: product }),
  closeProduct: () => set({ sheetProduct: null }),

  searchQuery: '',
  activeCategory: 'all',
  setSearchQuery: (searchQuery) => set({ searchQuery }),
  setActiveCategory: (activeCategory) => set({ activeCategory }),

  activeStory: null,
  openStory: (activeStory) => set({ activeStory }),
  closeStory: () => set({ activeStory: null }),

  toast: null,
  showToast: (text, kind = 'success') => {
    toastSeq += 1;
    set({ toast: { id: toastSeq, text, kind } });
  },
  hideToast: () => set({ toast: null }),
}));
