'use client';

import * as components from '@porsche-design-system/components-react/ssr';
import type { ColorScheme } from '@porsche-design-system/shared';
import { pascalCase } from 'change-case';
import { createElement, type Dispatch, type ElementType, type ReactNode, type SetStateAction, useState } from 'react';
import type { ElementConfig, EventConfig, HTMLTagOrComponent } from '../element';
import type { Story, StoryState } from '../story';

type State = StoryState<HTMLTagOrComponent>;
type SetState = Dispatch<SetStateAction<State>>;

/** `p-link-tile` → `PLinkTile` of `@porsche-design-system/components-react/ssr`. */
const getComponent = (tag: string): ElementType => {
  const component = (components as unknown as Record<string, ElementType | undefined>)[pascalCase(tag)];
  if (!component) {
    throw new Error(`No React component of @porsche-design-system/components-react/ssr renders <${tag}>`);
  }
  return component;
};

const createEventHandler =
  ({ prop, eventValueKey, negateValue, value, preventDefault, toggleValue }: EventConfig, setState: SetState) =>
  (event: any) => {
    preventDefault && event?.preventDefault?.();
    const eventValue = eventValueKey ? event.detail[eventValueKey] : value;
    setState((prev) => ({
      ...prev,
      properties: {
        ...prev.properties,
        // `toggleValue` flips the current state (needs `prev`); otherwise apply the (optionally negated) event/static value.
        [prop]: toggleValue ? !(prev.properties as any)?.[prop] : negateValue ? !eventValue : eventValue,
      },
    }));
  };

/** The properties that hold a URL; `srcSet` holds several. */
const URL_PROPERTIES = new Set(['src', 'srcSet', 'poster', 'source', 'iconSource', 'href']);

/** `assets/lights.jpg`, but not `/assets/lights.jpg`, `#top`, `?page=2`, `https://…` or `data:…`. */
const isRelativeUrl = (url: string): boolean => url !== '' && !/^(?:[a-z][a-z\d+.-]*:|[/#?])/i.test(url);

const resolveUrl = (url: string, baseUrl: string): string => (isRelativeUrl(url) ? `${baseUrl}${url}` : url);

/** The value of a URL property with its relative URLs below `baseUrl`, each candidate of a `srcSet` included. */
const resolveUrlProperty = (name: string, value: string, baseUrl: string): string =>
  name === 'srcSet'
    ? value
        .split(',')
        .map((candidate) => {
          const [url, ...descriptors] = candidate.trim().split(/\s+/);
          return [resolveUrl(url, baseUrl), ...descriptors].join(' ');
        })
        .join(', ')
    : resolveUrl(value, baseUrl);

const renderElement = (
  config: string | ElementConfig<HTMLTagOrComponent> | undefined,
  key: number,
  setState: SetState,
  baseUrl: string | undefined
): ReactNode => {
  if (!config) return null;
  if (typeof config === 'string') return config;

  const { tag, properties = {}, events = {}, children = [] } = config;
  const resolvedProperties =
    baseUrl === undefined
      ? properties
      : Object.fromEntries(
          Object.entries(properties).map(([name, value]) => [
            name,
            URL_PROPERTIES.has(name) && typeof value === 'string' ? resolveUrlProperty(name, value, baseUrl) : value,
          ])
        );
  const eventHandlers = Object.fromEntries(
    Object.entries(events).map(([eventName, eventConfig]) => [eventName, createEventHandler(eventConfig, setState)])
  );

  return createElement(
    tag.startsWith('p-') ? getComponent(tag) : tag,
    { key, ...resolvedProperties, ...eventHandlers },
    ...children.map((child, index) => renderElement(child, index, setState, baseUrl))
  );
};

export type StoryPreviewProps = {
  story: Story<HTMLTagOrComponent>;
  /** The state to render the story in. Without it, the preview keeps its own state, starting with the story's. */
  state?: State;
  /** Receives the state changes the story's `events` make, e.g. `open: false` when a modal is dismissed. */
  onStateChange?: SetState;
  /**
   * What the relative URLs of the story resolve against, as `<base href>` does for a page: with `/docs/`, the story's
   * `assets/lights.jpg` loads `/docs/assets/lights.jpg`. Ends with a slash. Without it, they stay relative to the page.
   */
  baseUrl?: string;
  /** The color scheme class of the page the preview is rendered on, for a story whose markup depends on it. */
  colorScheme?: ColorScheme;
};

/** Renders a story with the React components of the Porsche Design System. */
export const StoryPreview = ({ story, state, onStateChange, baseUrl, colorScheme }: StoryPreviewProps) => {
  const [ownState, setOwnState] = useState<State>(story.state ?? {});
  const isControlled = state !== undefined;
  const currentState = isControlled ? state : ownState;
  const setState: SetState = isControlled ? (onStateChange ?? (() => {})) : setOwnState;

  return (
    <>
      {story
        .generator(currentState, { colorScheme })
        .map((config, index) => renderElement(config, index, setState, baseUrl))}
    </>
  );
};
