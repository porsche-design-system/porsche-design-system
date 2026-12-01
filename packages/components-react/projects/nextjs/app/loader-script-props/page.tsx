import { getLoaderScript } from '@porsche-design-system/components-react/partials';
import { PButton } from '@porsche-design-system/components-react/ssr';

// The loader script is rendered within the page for this test only, so that the other pages stay without it.
// Don't copy this placement into an application: the script the loader appends to `<body>` can end up between the
// nodes React hydrates, which is a hydration error in a new create-next-app project. Render the loader script as the
// first child of `<body>` in the root layout instead.
export default function LoaderScriptPropsPage() {
  return (
    <>
      <PButton id="loader-script-button" variant="secondary">
        Button registered by the loader script
      </PButton>
      {getLoaderScript({ format: 'jsx' })}
    </>
  );
}
