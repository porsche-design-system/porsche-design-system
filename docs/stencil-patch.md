# Stencil Patch

One [`patch-package`](https://www.npmjs.com/package/patch-package) file changes the Stencil runtime:
`patches/@stencil+core+<version>.patch`. The root `postinstall` script applies it on every install.

Stencil version used when this document was last updated: `5.0.0-rc.21`

The patch only touches `node_modules/@stencil/core/dist/runtime/client/runtime.js`, the runtime Stencil bundles into the
`loader-bundle` and `www` output targets (`lazy.js` next to it is only used with `externalRuntime`). Every change is
wrapped in `//========= PDS PATCH START` and `//========= PDS PATCH END`.

| Section                                       | What it does                                                             | Patched in `runtime.js`                                                                                 |
| --------------------------------------------- | ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------- |
| [SSR](#ssr-patch)                             | Clears the shadow root of the server before the component's first render | `attachShadowRoot`, `updateComponent`                                                                   |
| [SSR streaming](#ssr-streaming-patch)         | Holds a server rendered host until the HTML parser has read all of it    | `isParsed`, `mayStillBeParsing`, `deferUntilParsed`, constructor, `connectedCallback`, `__attachShadow` |
| [SSR props](#ssr-props-patch)                 | Applies the props of the server before the component's first render      | `connectedCallback`                                                                                     |
| [boolean attribute](#boolean-attribute-patch) | Keeps `="false"` on a boolean attribute meaning `false`                  | `parsePropertyValue`, `attributeChangedCallback`                                                        |

The three SSR sections only do something for a host that `@porsche-design-system/components-react/ssr` rendered on the
server. The boolean attribute section applies to every component.

## Server rendered markup

The SSR sections read markers the React SSR wrapper writes on the server. This is what the server sends for
`<PButton variant="secondary">Label</PButton>`:

```html
<p-button data-dsr data-ssr data-ssr-props='{"variant":"secondary"}'>
  <template shadowrootmode="open" shadowrootclonable="true">
    <!-- styles and markup of the button, rendered by the DSR component -->
  </template>
  Label
  <!--dsr-end-->
</p-button>
```

| Marker                      | Meaning                                                           | Written by                                                     | Removed by                                                                    |
| --------------------------- | ----------------------------------------------------------------- | -------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| `<template shadowrootmode>` | The shadow root of the server (Declarative Shadow DOM)            | DSR component (`generateDSRComponents.ts`)                     | The HTML parser turns it into a shadow root, the SSR patch clears that one    |
| `data-dsr`                  | "Rendered on the server: wait until all of my markup has arrived" | Wrapper, on the server only (`NextJsReactWrapperGenerator.ts`) | The component when it starts, or the wrapper once React has hydrated the host |
| `<!--dsr-end-->`            | "All of my markup has arrived", always the last child of the host | DSR component, as `<frame><!--dsr-end--></frame>`              | The component when it starts                                                  |
| `data-ssr-props`            | The props that differ from their default, as JSON                 | Wrapper, on the server only (`serializeSsrProps.ts`)           | The component when it starts, or the wrapper's layout effect after hydration  |
| `data-ssr`                  | A host of the React SSR wrapper, on the server and in the browser | Wrapper                                                        | Never                                                                         |

The generator scripts are in `packages/components/scripts/`, the wrapper's helpers in
`packages/components-react/projects/react-ssr-wrapper/src/`.

## Patches

### SSR patch

The server renders a DSR component into a declarative shadow root, and the browser shows it without JavaScript. The web
component doesn't reuse that markup: it renders its own. Without the patch both would end up in the shadow root.

**1. `attachShadowRoot` in `bootstrapLazy` remembers where the shadow root came from.**

```diff
- if (cmpMeta.$flags$ & CMP_FLAGS.shadowDomEncapsulation && !(cmpMeta.$flags$ & CMP_FLAGS.shadowNeedsScopedCss) && !getShadowRoot(elm)) createShadowRoot.call(elm, cmpMeta);
+ if (cmpMeta.$flags$ & CMP_FLAGS.shadowDomEncapsulation && !(cmpMeta.$flags$ & CMP_FLAGS.shadowNeedsScopedCss)) {
+   if (!getShadowRoot(elm)) {
+     createShadowRoot.call(elm, cmpMeta);
+     elm.hasDSR = false;
+   } else if (elm.hasDSR === void 0) elm.hasDSR = true;
+ }
```

- No shadow root yet: Stencil creates one, as without the patch, and `hasDSR` becomes `false`.
- A shadow root exists and `hasDSR` was never set: Stencil didn't create it, so the parser did from the `<template>` of
  the server. `hasDSR` becomes `true`.
- A shadow root exists and `hasDSR` is set: nothing happens. That is why `hasDSR` starts as `undefined` and not as
  `false`: a host that connects a second time has the shadow root Stencil created, which must not be taken for one of
  the server.

The answer is only right once the parser has read the `<template>` of the host. Asked earlier, a server rendered host
has no shadow root yet, Stencil would create one, and the parser could no longer attach the declarative one. So the
question is never asked too early. The [SSR streaming patch](#ssr-streaming-patch) decides when `attachShadowRoot` runs:

| Called from         | When                                                                                                                                                                                                                  |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The constructor     | Only if the parser can't add a shadow root anymore: the document has loaded, or the host is in it and not waiting for its end marker. Not for a host the parser has just created.                                     |
| The parse gate      | For a held host, once it counts as parsed: its end marker has arrived, React has hydrated it, or the document has loaded. In each case the parser has read the `<template>`, so the declarative shadow root is there. |
| `connectedCallback` | For every host that starts. For a host that was held, the answer is already known and nothing happens.                                                                                                                |

**2. `updateComponent` clears the shadow root of the server right before the first render.**

```diff
+ if (elm.hasDSR) {
+   elm.shadowRoot.innerHTML = "";
+   elm.hasDSR = false;
+ }
```

It runs before `callRender`, so the markup of the server stays visible until the component replaces it, and it runs
once, because `hasDSR` is `false` afterwards.

What a user did with the markup of the server is lost at this point, e.g. text typed into a field and the focus
([#4890](https://github.com/porsche-design-system/porsche-design-system/issues/4890)).

### SSR streaming patch

#### The problem

A page can send markup after the components were defined: Next.js streams a Suspense boundary, or the loader script
registers the components before the rest of the document arrives. The parser then creates each host with its definition
at hand. It runs the constructor and `connectedCallback` at the opening tag, before it has read anything inside the
host:

```text
<p-button data-dsr …>                             ← constructor and connectedCallback run here
  <template shadowrootmode="open">…</template>    ← not read yet
  Label                                           ← not read yet
  <!--dsr-end-->                                  ← not read yet
</p-button>
```

A component that starts at that point goes wrong in two ways:

- It attaches its own shadow root. The browser then rejects the declarative one
  (`A second declarative shadow root cannot be created on a host`), the `<template>` stays among the children and breaks
  React's hydration ([#4162](https://github.com/porsche-design-system/porsche-design-system/issues/4162)).
- It renders without its children. A `p-input-text` that starts before its slotted label has arrived never renders the
  label and has no accessible name.

So a server rendered host has to wait until the parser has read all of it.

#### Stencil's parse gate

Stencil 5 has this mechanism (`src/runtime/parse-gate.ts`). The patch enables it and teaches it our markers, it doesn't
replace it. These are its parts, all in `runtime.js`:

| Part                      | What it is                                                                                                                                         |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `mayStillBeParsing(elm)`  | Asked in the constructor: can the parser still give this host a declarative shadow root? If so, Stencil attaches none yet.                         |
| `deferUntilParsed(elm)`   | Asked in `connectedCallback`: does this host have to wait? If so, it is put into `pending` and `connectedCallback` returns before anything starts. |
| `isParsed(elm)`           | Has the parser read all of this host? Yes, if its end marker is its last child or the document has loaded. Stencil's own hosts also with `s-end`.  |
| `pending`                 | The held hosts in the order they connected, which is document order. Each one has a `MutationObserver` on its direct children and on `s-end`.      |
| `parsedHosts`             | The hosts whose end marker was seen once. They stay parsed, whatever happens to their children afterwards.                                         |
| `hasPendingAncestor(elm)` | Is a host around this one still held? It also walks out of shadow roots (`parentOf`).                                                              |
| `flush()`                 | Looks at all held hosts again and releases those that can start. Runs when a held host gets a child or `s-end`, and on `DOMContentLoaded`.         |
| `elm.__attachShadow()`    | Lets the gate call `attachShadowRoot` of a host.                                                                                                   |

A host that is held has done nothing yet: it has no shadow root of its own, its component is not loaded and it has not
rendered.

#### The life of a streamed host

For the `p-button` above, with the components already defined:

1. **Opening tag, constructor.** The parser creates the element. It has no parent and no attributes yet, the parser adds
   both after the constructor. `mayStillBeParsing` sees a host without a parent in a document that is still loading, so
   no shadow root is attached.
2. **Opening tag, `connectedCallback`.** The parser has inserted the element, with its attributes. `deferUntilParsed`
   finds `data-dsr` and no end marker: the host is put into `pending`, an observer watches its children, and
   `connectedCallback` returns.
3. **`<template shadowrootmode>`.** The host still has no shadow root, so the parser attaches the declarative one.
4. **Children.** Every child the parser adds calls `flush`, which finds the host not parsed yet.
5. **`<!--dsr-end-->`.** `flush` finds the end marker as the last child. The host is parsed, and since no host around it
   is held, it is released: `flush` calls `__attachShadow` (the shadow root exists, so the SSR patch sets `hasDSR` to
   `true`), takes it out of `pending` and calls `connectedCallback` again.
6. **Second `connectedCallback`.** `deferUntilParsed` lets the host pass. The patch removes `data-dsr` and the end
   marker, and the [SSR props patch](#ssr-props-patch) applies `data-ssr-props`. Stencil starts the component as usual.
7. **First render.** The [SSR patch](#ssr-patch) clears the shadow root of the server, and the component renders, with
   the props of the server and all its children.

A host whose end marker never arrives, e.g. because something between the server and the browser removes comments, is
released when React has hydrated it (see below) or on `DOMContentLoaded`.

#### Parent and child

Server rendered hosts are nested in two ways, and the gate treats both the same:

- **In the light DOM** of another host: a `PButton` that is a child of a `PAccordion`.
- **In the shadow root of the server** of another host: the `p-icon` a DSR component renders into its `<template>`. The
  wrapper marks it with `data-dsr` as well, and it has a `<template>` and an end marker of its own.

Two rules decide when a host starts:

1. **A host starts when it is parsed itself and no host around it is still held.** A child is always parsed before its
   parent, because its end marker comes first. It then waits: `hasPendingAncestor` finds the parent in `pending`.
2. **Held hosts are released in document order.** `pending` keeps the order in which the hosts connected. When the end
   marker of the parent arrives, `flush` goes through `pending` once: it releases the parent, and the children after it
   no longer have a held host around them, so they are released in the same pass.

So a parent always starts before its children, and with all of them in place. This is the order without streaming too:
the parser connects a parent before its children.

An example, with what happens at each numbered point:

```text
<p-accordion data-dsr>                              ← 1
  <template shadowrootmode="open">                  ← 2
    <p-icon data-dsr>                               ← 3
      <template shadowrootmode="open">…</template>
      <!--dsr-end-->                                ← 4
    </p-icon>
  </template>
  <p-button data-dsr>                               ← 5
    <template shadowrootmode="open">…</template>
    Label
    <!--dsr-end-->                                  ← 6
  </p-button>
  <!--dsr-end-->                                    ← 7
</p-accordion>
```

| Point | The parser reads            | What the gate does                                                                                                                     | `pending`               |
| ----- | --------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- | ----------------------- |
| 1     | `<p-accordion>`             | Not parsed: the accordion is held.                                                                                                     | accordion               |
| 2     | Its `<template>`            | Nothing. The parser attaches the declarative shadow root, since the accordion has none of its own.                                     | accordion               |
| 3     | `<p-icon>`                  | Not parsed: the icon is held.                                                                                                          | accordion, icon         |
| 4     | End marker of the icon      | The icon is parsed and gets `hasDSR`. It stays held, because the accordion around its shadow root is.                                  | accordion, icon         |
| 5     | `<p-button>`                | Not parsed: the button is held.                                                                                                        | accordion, icon, button |
| 6     | End marker of the button    | The button is parsed and gets `hasDSR`. It stays held, because the accordion is.                                                       | accordion, icon, button |
| 7     | End marker of the accordion | The accordion is parsed and nothing around it is held: it starts. Then the icon and the button start, in this order, in the same pass. | empty                   |

After that the two kinds of children go different ways:

- **The button** is a child in the light DOM. It stays where it is, starts like any server rendered host and replaces
  its own shadow root of the server.
- **The icon** is part of the accordion's shadow root of the server. The accordion's first render clears that shadow
  root (SSR patch) and renders a new `p-icon`. That one is created by Stencil, has no `data-dsr` and is never held. The
  icon of the server still has to be marked and held: it would otherwise attach its own shadow root at point 3, and the
  parser could no longer attach its declarative one.

#### When a host is not held

| Host                                                         | Why it passes                                                                                                          |
| ------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------- |
| Without `data-dsr`: plain markup, or rendered in the browser | `deferUntilParsed` only looks at server rendered hosts. It starts when it connects, as without the gate.               |
| In a document that is no longer loading                      | `isParsed` is `true` for every host, e.g. on a page that is not streamed and loads the components after it was parsed. |
| React has hydrated it                                        | The wrapper has removed `data-dsr` (`syncHydratedRef.ts`), see change 4 below.                                         |
| It has started once                                          | See change 2 below.                                                                                                    |

One thing changes for every component, marked or not: a host created while the document is loading and not yet in it, by
the parser or with `document.createElement()`, gets its shadow root when it connects instead of in the constructor. In
its constructor a host can't tell whether the parser is about to give it a declarative shadow root.

#### What the patch changes

**1. The gate is enabled** at the three places `bootstrapLazy` uses it. Stencil only compiles it into builds with an
`ssr` output target (`BUILD.hydrateClientSide`).

The constructor:

```diff
- if (BUILD$1.shadowDom && !(BUILD$1.hydrateClientSide && mayStillBeParsing(self))) attachShadowRoot(self);
+ if (BUILD$1.shadowDom && !mayStillBeParsing(self)) attachShadowRoot(self);
```

`connectedCallback`:

```diff
- if (BUILD$1.hydrateClientSide && deferUntilParsed(this)) return;
+ if (!(hostRef.$flags$ & HOST_FLAGS.hasConnected) && deferUntilParsed(this)) return;
```

The method the gate calls to attach the shadow root of a host:

```diff
- if (BUILD$1.hydrateClientSide && BUILD$1.shadowDom) HostElement.prototype.__attachShadow = function() {
+ if (BUILD$1.shadowDom) HostElement.prototype.__attachShadow = function() {
```

**2. A host that has started once is never held again.** This is the `hasConnected` check in the line above. Stencil
sets the flag when a host starts for the first time. A host can connect again while the document is still loading, e.g.
when React moves a streamed Suspense boundary into place, and must not wait a second time.

**3. The gate knows our markers.** Stencil's own server rendering marks a host with `s-id` and ends it with
`<!--e.{s-id}-->`. Ours uses `data-dsr` and `<!--dsr-end-->`.

A new helper, used wherever Stencil asked for `s-id`:

```diff
+ const isServerRendered = (elm) => elm.hasAttribute("s-id") || elm.hasAttribute("data-dsr");
- const mayStillBeParsing = (elm) => win.document?.readyState === "loading" && (!elm.parentNode || elm.hasAttribute("s-id") && !isParsed(elm));
+ const mayStillBeParsing = (elm) => win.document?.readyState === "loading" && (!elm.parentNode || isServerRendered(elm) && !isParsed(elm));
```

`mayStillBeParsing` is `true` in a loading document for a host without a parent (the parser has just created it), and
for a server rendered host that is in the document but not parsed yet (the components were defined while the parser was
inside it).

In `deferUntilParsed`:

```diff
- if (!win.document || !elm.hasAttribute("s-id")) return false;
+ if (!win.document || !isServerRendered(elm)) return false;
```

In `isParsed`, the comment it waits for:

```diff
- return n?.nodeType === NODE_TYPE.CommentNode && n.nodeValue === `e.${elm.getAttribute("s-id")}` && !!parsedHosts.add(elm);
+ return n?.nodeType === NODE_TYPE.CommentNode && n.nodeValue === (elm.hasAttribute("data-dsr") ? "dsr-end" : `e.${elm.getAttribute("s-id")}`) && !!parsedHosts.add(elm);
```

`n` is the last child of the host, or the one before it if the last one is text: whitespace may follow the marker.

Also in `isParsed`, the attribute that ends a host. Stencil's own wrappers set `s-end` on a host they know is complete,
and the gate takes such a host for parsed. Nothing of PDS sets it, so a host with `data-dsr` ignores it. Otherwise a
host that has the attribute in the markup of the server, e.g. because an application passes it to the wrapper, which
forwards it to the host, would start at its opening tag, and one a script sets it on would start without its children:

```diff
- if (parsedHosts.has(elm) || win.document.readyState !== "loading" || elm.hasAttribute("s-end")) return true;
+ if (parsedHosts.has(elm) || win.document.readyState !== "loading" || elm.hasAttribute("s-end") && !elm.hasAttribute("data-dsr")) return true;
```

**4. A host React has hydrated passes.** The children of our hosts belong to React. Once it has hydrated a host it may
replace them, the end marker included, before the components are loaded: a label that changes in an effect is enough.
Such a host would wait for a marker that is gone, until the document is parsed, which takes as long as the response is
streamed. React only hydrates markup that is complete, so the wrapper removes `data-dsr` when React attaches the ref of
the host (`syncHydratedRef.ts`), and the gate takes a host without the attribute for parsed. This is the usual order in
an application, where the provider loads the components in an effect.

A host that connects without `data-dsr` already passes in `deferUntilParsed` (change 3). A host that is held when React
removes the attribute needs two more lines. `isParsed`, so that `flush` releases it:

```diff
  if (parsedHosts.has(elm) || win.document.readyState !== "loading" || elm.hasAttribute("s-end") && !elm.hasAttribute("data-dsr")) return true;
+ if (!isServerRendered(elm)) return true;
```

And the observer of a held host in `deferUntilParsed`, so that `flush` runs at all. Stencil watches the children and its
own `s-end` attribute, and removing `data-dsr` changes neither:

```diff
  const observer = new MutationObserver(flush);
- observer.observe(elm, { childList: true, attributeFilter: [HOST_END_ATTR] });
+ observer.observe(elm, { childList: true, attributeFilter: [HOST_END_ATTR, "data-dsr"] });
```

**5. The markers are removed when the host starts**, in `connectedCallback`, right after the gate has let it pass:

```diff
  if (!(hostRef.$flags$ & HOST_FLAGS.hasConnected) && deferUntilParsed(this)) return;
+ this.removeAttribute("data-dsr");
+ if (!(hostRef.$flags$ & HOST_FLAGS.hasConnected) && this.hasAttribute("data-ssr")) {
+   for (let n = this.lastChild; n; n = n.previousSibling) if (n.nodeType === NODE_TYPE.CommentNode && n.nodeValue === "dsr-end") {
+     n.remove();
+     break;
+   }
+ }
```

- `data-dsr` goes because a clone of a started host has no end marker anymore, and would be held until the document is
  parsed if it still had the attribute.
- The end marker goes because a component that reads its children must not find it: `p-segmented-control-item` reads
  them to tell whether it only has an icon. It is searched among all children, not only at the end, since React may have
  added children after it (change 4). Only a host of the React SSR wrapper (`data-ssr`) can have one, and it is searched
  once, on the first start.

#### Why not another way

- **Why not build with an `ssr` output target, which enables the gate?** It would also make Stencil hydrate the markup
  of the server. That markup comes from the DSR components and has no hydration markers, so it has to be cleared and
  rendered again (SSR patch).
- **Why an end marker, and not "the host has a next sibling"?** A script can insert a sibling while the parser is still
  inside the host: a portal container appended to the body, or the `<script>` of the core chunk, which our own loader
  appends to the body. The host would start without its declarative shadow root, with half of it, or without its
  children ([stenciljs/core#7049](https://github.com/stenciljs/core/issues/7049)).
- **Why `data-dsr`, and not `data-ssr` or `data-ssr-props`?** The wrapper renders `data-ssr` in the browser too, so it
  says nothing about the server. `data-ssr-props` is left out when every prop has its default.
- **Why is the comment written into a `<frame>`?** React can't render a comment. The HTML parser drops the tags of a
  `<frame>` outside of a `<frameset>` and keeps what is in it, so the browser only gets the comment. That holds wherever
  a component can be, also in a table cell and in the declarative shadow root of another component, which other tags the
  parser drops don't. React's hydration skips comments that are not its own. React's client renderer checks the nesting
  of `<frame>`, which only shows in the unit tests of the React SSR wrapper, where it renders what the server renders.
- **Why does the wrapper remove `data-dsr`, instead of the gate waiting for the marker in any case?** See change 4:
  React may have removed the marker.
- **Why does the wrapper remove `data-dsr`, and not set Stencil's `s-end`?** Since `5.0.0-rc.21` Stencil's own React
  output target tells the gate the same thing by setting `s-end` on a host React has hydrated
  ([stenciljs/core#7097](https://github.com/stenciljs/core/pull/7097)). Only Stencil's client hydration removes that
  attribute again, which our build doesn't have, and `data-dsr` has to go when the host starts in any case (change 5).
  It is no replacement for the end marker either: React hydrates a host later than the parser has read it. So our hosts
  keep their own signal and ignore `s-end` (change 3).

#### Tests

- `packages/components-js/tests/e2e/specs/streaming.e2e.ts` streams a document in chunks, in every browser: the
  declarative shadow root while it is streamed, nested hosts, a node a script inserts meanwhile, the components being
  loaded while a host is parsed, a host without end marker, a host with an `s-end` attribute, a host in a shadow root
  that is not its own, a host React has hydrated or changed, and the clone of a started host.
- `packages/components-react/projects/nextjs/tests/e2e/specs/streaming.e2e.ts` covers Suspense boundaries, and holds a
  streamed response in the middle of a host while a script inserts a node. `pages.e2e.ts` next to it checks on every
  page that no marker of the server is left once the components have started.
- The unit tests of the React SSR wrapper check that every server rendered host ends with the marker, and that the HTML
  parser turns it into a comment.

### SSR props patch

The React SSR wrapper renders the props into the DSR component only. In the browser, its layout effect sets them as
properties once React hydrates. A component that starts before that, because it is streamed in through a Suspense
boundary or registered by the loader script, would render its default props until then. So the wrapper also writes the
props that differ from their default into `data-ssr-props`, and the component applies them before its first render.

The patch is in `connectedCallback` of `bootstrapLazy`, after the parse gate has let the host pass and after
`attachShadowRoot` has set `hasDSR`:

```diff
+ const ssrProps = this.getAttribute("data-ssr-props");
+ if (ssrProps !== null) {
+   this.removeAttribute("data-ssr-props");
+   if (this.hasDSR) try {
+     for (const [propName, value] of Object.entries(JSON.parse(ssrProps))) {
+       const member = cmpMeta.$members$[propName];
+       if (member && member[0] & MEMBER_FLAGS.Prop && !((propName === "href" || propName === "skipLinkTarget") && typeof value === "string" && /^(java|vb)script:/i.test(value.replace(/[\u0000-\u0020]/g, "")))) this[propName] = value;
+     }
+   } catch {}
+ }
```

Line by line:

- `removeAttribute`: the attribute is removed whether or not it is applied, so the props are applied once at most. The
  wrapper's layout effect removes it too, so a component that starts after hydration never applies props of the server
  over the ones React has set since.
- `if (this.hasDSR)`: only the markup of the server is trusted, see below.
- `try … catch {}`: JSON that can't be parsed is ignored.
- `member && member[0] & MEMBER_FLAGS.Prop`: only a declared `@Prop()` is set, nothing else on the element.
- The regular expression: a script URL is never applied to a prop that ends up in the `href` of a link, see below.
- `this[propName] = value`: the prop is set as a property, with its type, before the component is loaded and renders.

The attribute sets props an HTML sanitizer can't check: it keeps `data-*` attributes, but only validates the value of
attributes like `href`. An application that renders sanitized user content with `p-*` elements must not get the props of
that content applied. Two checks limit this:

- **Only the markup of the server is trusted.** The props are applied if the host has a declarative shadow root
  (`hasDSR`, set by the SSR patch). Only the parser of a document attaches one; markup a script inserts with `innerHTML`
  or `insertAdjacentHTML` never gets one. The parse gate holds a streamed host until its shadow root is parsed, so this
  also holds for a host that is streamed in while its component is already defined.
- **A script URL is never applied to a link.** For the props that end up in the `href` of a link, `href` and the
  `skipLinkTarget` of the carousel, a string that starts with `javascript:` or `vbscript:` is not applied, ignoring the
  whitespace and control characters a browser ignores. It is left to React, which sets the prop on hydration. Every
  other prop keeps such a string: the value of a search field may be `JavaScript: The Good Parts`. A prop that is
  rendered into an `href` has to be added here, which `packages/components/src/components/hrefProps.spec.ts` checks.

A declarative shadow root is no proof that the markup came from the server. Untrusted markup the server itself embeds
with one passes the first check, and so does markup a script inserts with `setHTMLUnsafe()` or with `setHTML()`, the
sanitizer of the browser, which attaches declarative shadow roots and, depending on its configuration, keeps `data-*`
attributes on the elements it allows. So `data-ssr-props` has to be removed from all untrusted HTML, which is up to the
application and is what the Next.js page of the storefront tells consumers.

**Why one attribute with JSON, and not one attribute per prop?** Removing an attribute per prop after hydration would
make Stencil set the prop to `null` or `false` and run its `@Watch` handlers, and objects would depend on every
component parsing JSON strings.

### boolean attribute patch

Stencil 5 treats a boolean attribute as `true` whatever its value, like native elements, so `<p-modal open="false">`
would be an open modal. Props that default to `true`, e.g. `dismiss-button` of `p-modal`, can only be turned off in
markup with `="false"`, so the patch keeps `="false"` meaning `false` in two places. It goes with the next major
version, see [#4887](https://github.com/porsche-design-system/porsche-design-system/issues/4887).

`parsePropertyValue`, which coerces a value that is set as a property:

```diff
- if (BUILD$1.propBoolean && propType & MEMBER_FLAGS.Boolean) return propValue === "" || !!propValue;
+ if (BUILD$1.propBoolean && propType & MEMBER_FLAGS.Boolean) return propValue === "false" ? false : propValue === "" || !!propValue;
```

`attributeChangedCallback` in `proxyComponent`, which turns the value of an attribute into the value of the prop. The
patch also drops the warning dev builds log for `="false"`:

```diff
- if (BUILD$1.isDev && newValue === "false") consoleDevWarn(`…`);
- newValue = newValue !== null;
+ newValue = newValue !== null && newValue !== "false";
```

The patch can't change what the browser does: it disables a form-associated custom element for any `disabled` attribute,
whatever its value. `<p-input-text disabled="false">` therefore ends up disabled through `formDisabledCallback`, and the
host of `<p-button disabled="false">` matches `:disabled`.

## How to update

1. After updating Stencil and installing the dependencies, the patch is either applied or the install fails with a
   message about a failed patch.
2. If it fails, check what changed in Stencil and adjust the patch. The table at the top names the function of every
   change, and every section above shows the lines before and after.
3. Change `runtime.js` in `node_modules` and run `npx patch-package @stencil/core` to create a new patch file in
   `patches/`, then commit it. `patch-package` installs a clean copy of Stencil to compare against, so for a version
   that is still inside the [release-age cooldown](dependencies.md#release-age-cooldown-supply-chain-protection) it
   fails without a message. Once the exception is agreed, run it as
   `npm_config_min_release_age=0 npx patch-package @stencil/core`.
4. Build `components` and `components-js` and check that the sections made it into the build, since Stencil removes code
   behind build flags. Each of these has to print a count above 0:
   `for s in hasDSR data-ssr-props data-dsr dsr-end '=== "false"'; do grep -c "$s" packages/components/dist/esm/runtime-*.js; done`
5. Update the Stencil version at the top of this document, and the sections whose lines changed.
