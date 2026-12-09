'use client';

import { useContext } from 'react';
import { StorefrontTextZoomContext } from '@/components/providers/StorefrontTextZoomProvider';

export const useTextZoom = () => {
  const context = useContext(StorefrontTextZoomContext);
  if (!context) {
    throw new Error('useTextZoom must be used within a TextZoomProvider');
  }
  return context;
};
