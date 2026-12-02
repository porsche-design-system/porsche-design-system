'use client';

import { useContext } from 'react';
import { StorefrontDirectionContext } from '@/components/providers/StorefrontDirectionProvider';

export const useDirection = () => {
  const context = useContext(StorefrontDirectionContext);
  if (!context) {
    throw new Error('useDirection must be used within a DirectionProvider');
  }
  return context;
};
