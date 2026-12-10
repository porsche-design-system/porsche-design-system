import { PText } from '@porsche-design-system/components-react/ssr';
import type { Pangram as PangramContract } from '@porsche-design-system/docs-components/widgets/Pangram';
import { PANGRAMS } from '@porsche-design-system/docs-components/widgets/Pangram/data';
import type { ReactComponentOf } from '@/models/docsComponents';

export const Pangram: ReactComponentOf<typeof PangramContract> = ({ lang }) => {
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
