// Kept free of component imports: the VRT spec reads these lists in Node, where a vanilla-extract `.css.ts` file throws
export const styleSolutions = ['tailwindcss', 'scss', 'emotion', 'vanilla-extract'] as const;
export const styles = [
  'blur',
  'border',
  'color',
  'focus-visible',
  'gradient',
  'grid',
  'media-query',
  'motion',
  'shadow',
  'skeleton',
  'spacing',
  'typography',
] as const;
