export type ScreenshotNameParts = {
  subject: string;
  viewport: number | 'desktop' | 'mobile';
  mode?: 'hcm';
  state?: 'hover' | 'focus';
  scheme?: 'light' | 'dark';
  direction?: 'rtl';
  fontScale?: 'fs200';
};

export const screenshotFileNamePattern =
  /^[a-z0-9]+(?:-[a-z0-9]+)*--(?:\d+|desktop|mobile)(?:-hcm)?(?:-(?:hover|focus))?(?:-(?:light|dark))?(?:-rtl)?(?:-fs200)?--(?:chrome|safari)\.png$/;
export const textSnapshotFileNamePattern = /^(?!p-)[a-z0-9]+(?:-[a-z0-9]+)*(?:-\d+\.aria\.yml|\.txt)$/;

export const screenshotName = ({
  subject,
  viewport,
  mode,
  state,
  scheme,
  direction,
  fontScale,
}: ScreenshotNameParts): [string] => {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(subject)) {
    throw new Error(`Invalid screenshot subject "${subject}"`);
  }
  const variant = [viewport, mode, state, scheme, direction, fontScale].filter((part) => part !== undefined).join('-');
  // A list, because Playwright shortens a text name over 60 characters in the results folder, which prepare-vrt-snapshots cannot map back.
  return [`${subject}--${variant}.png`];
};
