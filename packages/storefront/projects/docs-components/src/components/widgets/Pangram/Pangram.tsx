import { PText } from '@porsche-design-system/components-react/ssr';
import type { ReactProps } from '../../../react';
import type { PangramProps } from './Pangram.contract';
import { PANGRAMS } from './Pangram.contract';

export const Pangram = ({ lang }: ReactProps<PangramProps>) => {
  const entry = PANGRAMS[lang];
  if (!entry) return null;

  return (
    <>
      <PText lang={lang} dir={entry.dir}>
        Porsche 911: {entry.text}
      </PText>
      <PText lang={lang} dir={entry.dir} weight="semibold">
        Porsche 911: {entry.text}
      </PText>
      <PText lang={lang} dir={entry.dir} weight="bold">
        Porsche 911: {entry.text}
      </PText>
    </>
  );
};
