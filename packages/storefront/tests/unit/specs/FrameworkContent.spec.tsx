import { PorscheDesignSystemProvider } from '@porsche-design-system/components-react/ssr';
import { Notification } from '@porsche-design-system/docs-components/content/Notification';
import { FrameworkCodeBlock } from '@porsche-design-system/docs-components/framework/FrameworkCodeBlock';
import { FrameworkLink } from '@porsche-design-system/docs-components/framework/FrameworkLink';
import {
  FrameworkName,
  FrameworkPackage,
  FrameworkSkill,
} from '@porsche-design-system/docs-components/framework/FrameworkName';
import { FrameworkOnly } from '@porsche-design-system/docs-components/framework/FrameworkOnly';
import { fireEvent, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it } from 'vitest';
import { StorefrontFrameworkProvider } from '@/components/providers/StorefrontFrameworkProvider';
import { useStorefrontFramework } from '@/hooks/useStorefrontFramework';

const FrameworkSwitch = () => {
  const { setStorefrontFramework } = useStorefrontFramework();

  return (
    <button type="button" onClick={() => setStorefrontFramework('react')}>
      Select React
    </button>
  );
};

const renderWithFrameworkSwitch = (children: ReactNode) =>
  render(
    <PorscheDesignSystemProvider>
      <StorefrontFrameworkProvider>
        {children}
        <FrameworkSwitch />
      </StorefrontFrameworkProvider>
    </PorscheDesignSystemProvider>
  );

const selectReact = () => fireEvent.click(screen.getByRole('button', { name: 'Select React' }));

describe('framework-aware MDX components', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('FrameworkCodeBlock highlights normalized code and updates it with the selected framework', () => {
    renderWithFrameworkSwitch(
      <FrameworkCodeBlock
        language="bash"
        render={({ componentPackageName }) => `
            npm install ${componentPackageName}
          `}
      />
    );

    const getCode = () => document.querySelector('code');

    expect(getCode()).toHaveTextContent(/^npm install @porsche-design-system\/components-js$/);
    expect(getCode()).toHaveClass('language-bash');
    expect(getCode()?.closest('pre')).toHaveClass('hljs');

    selectReact();

    expect(getCode()).toHaveTextContent(/^npm install @porsche-design-system\/components-react$/);
  });

  it('FrameworkName, FrameworkPackage and FrameworkSkill render the values of the selected framework', () => {
    renderWithFrameworkSwitch(
      <p data-testid="values">
        <FrameworkName />|<FrameworkName format="name" />|<FrameworkPackage />|<FrameworkSkill />|
        <FrameworkSkill skill="audit-deprecations" />
      </p>
    );

    const values = screen.getByTestId('values');
    expect(values).toHaveTextContent(
      'js|Vanilla JS|@porsche-design-system/components-js|pds-knowledge-js|pds-audit-deprecations-js'
    );

    selectReact();

    expect(values).toHaveTextContent(
      'react|React|@porsche-design-system/components-react|pds-knowledge-react|pds-audit-deprecations-react'
    );
  });

  it('FrameworkLink links the route of the selected framework', () => {
    renderWithFrameworkSwitch(
      <FrameworkLink href={({ framework }) => `/developing/${framework}/getting-started`}>
        Getting Started
      </FrameworkLink>
    );

    const getLink = () => screen.getByRole('link', { name: 'Getting Started' });

    expect(getLink()).toHaveAttribute('href', '/developing/vanilla-js/getting-started');

    selectReact();

    expect(getLink()).toHaveAttribute('href', '/developing/react/getting-started');
  });

  it('Notification with frameworks only renders while one of them is selected', () => {
    renderWithFrameworkSwitch(
      <Notification frameworks={['react']} heading="Input Event Handling">
        Use onInput.
      </Notification>
    );

    expect(document.querySelector('p-inline-notification')).toBeNull();

    selectReact();

    const notification = document.querySelector('p-inline-notification');
    expect(notification).toHaveTextContent('Use onInput.');
    expect(notification).toHaveProperty('heading', 'Input Event Handling');
  });

  it('FrameworkOnly only renders while one of its frameworks is selected', () => {
    renderWithFrameworkSwitch(
      <>
        <FrameworkOnly frameworks={['react']}>
          <p>Write a property in camelCase.</p>
        </FrameworkOnly>
        <FrameworkOnly frameworks={['vanilla-js', 'angular']}>
          <p>Use the tags of the components.</p>
        </FrameworkOnly>
      </>
    );

    expect(screen.queryByText('Write a property in camelCase.')).toBeNull();
    expect(screen.getByText('Use the tags of the components.')).toBeDefined();

    selectReact();

    expect(screen.getByText('Write a property in camelCase.')).toBeDefined();
    expect(screen.queryByText('Use the tags of the components.')).toBeNull();
  });
});
