export const GROUP_DIRECTIONS = ['row', 'column'] as const;
export type GroupDirection = (typeof GROUP_DIRECTIONS)[number];
