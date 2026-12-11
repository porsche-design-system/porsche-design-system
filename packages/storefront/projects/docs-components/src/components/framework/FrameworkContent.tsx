'use client';

import type { ReactNode } from 'react';
import { useStorefrontFramework } from '@/hooks/useStorefrontFramework';
import type { FrameworkWithNext } from '@/models/framework';

type FrameworkContentProps = {
  /**
   * The content per framework, resolved on the server. A framework without content renders nothing; Next.js renders
   * the content of React unless it has its own.
   */
  content: Partial<Record<FrameworkWithNext, ReactNode>>;
};

/**
 * The client part of every framework-aware MDX component: the server resolves the content for each framework, and this
 * renders the one selected. Only rendered content crosses to the client, never the functions that build it.
 */
export const FrameworkContent = ({ content }: FrameworkContentProps) => {
  const { storefrontFramework, framework } = useStorefrontFramework();

  return content[storefrontFramework] ?? content[framework] ?? null;
};
