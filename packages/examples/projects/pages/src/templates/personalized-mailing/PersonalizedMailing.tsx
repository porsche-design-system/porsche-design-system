import type { ExampleMeta } from '../../../lib/meta.ts';
import { TemplatePage } from '../../_layouts/TemplatePage.tsx';
import { Comment } from '../../_partials/Comment.tsx';
import { FeedbackForm } from '../../_partials/feedback/FeedbackForm.tsx';
import { SimpleFooter } from '../../_partials/footer/Footer.tsx';
import { HeroVideo } from '../../_partials/HeroVideo.tsx';
import { Script } from '../../_partials/Script.tsx';
import { CallToActionTile } from '../../_partials/tile/CallToActionTile.tsx';

/** What both variants of the template are, for the description in the `meta` of each page. */
export const description =
  'A personal follow-up page for a configured vehicle, linked from a mailing. It recaps the configuration, recommends further options and hands over to a personal sales advisor.';

/**
 * How the page opens: `video` on a full bleed video of the configured vehicle, which insets into a card while it
 * scrolls away; `no-video` on a giant title the configured vehicle is pulled up into, for a lighter page or when no
 * footage is available. Everything below the opening is the same.
 */
export type PersonalizedMailingVariant = 'video' | 'no-video';

// ---------------------------------------------------------------------------------------------------------------------
// Shared class lists
// ---------------------------------------------------------------------------------------------------------------------

/**
 * Reveal on scroll: the page script marks an element `data-revealed` once it enters the viewport, which plays the
 * `fade-in-up` keyframes of the theme. Without motion the element is simply shown.
 */
const reveal = 'motion-safe:opacity-0 motion-safe:data-revealed:animate-fade-in-up';

/** Staggers a reveal by multiples of the small duration token. */
const delay = (step: number) => (step ? `animation-delay: calc(var(--transition-duration-sm) * ${step})` : undefined);

/**
 * Fades an element of the hero in as the page is first rendered: `starting:` (`@starting-style`) is the opacity it
 * transitions from, so no script has to mark the page as mounted. Without motion it is simply shown.
 */
const mountFade =
  'motion-safe:transition-opacity motion-safe:duration-lg motion-safe:ease-in-out motion-safe:starting:opacity-0';

// ---------------------------------------------------------------------------------------------------------------------
// Data – lives here, next to the markup rendering it
// ---------------------------------------------------------------------------------------------------------------------

/**
 * The exterior colour of the configured vehicle (Carmine Red). It differs per customer, so it is data rather than a
 * token – the page sets it once as `--pm-config-color`, and every brand coloured surface derives from it.
 */
const configColor = '#c4001a';

type Kpi = { label: string; values: { to: number; decimals?: number; unit: string }[] };

const kpis: Kpi[] = [
  { label: 'Maximum engine speed', values: [{ to: 9000, unit: 'rpm' }] },
  { label: 'Acceleration 0–100 km/h', values: [{ to: 3.9, decimals: 1, unit: 's' }] },
  {
    label: 'Power (kW) / Power (PS)',
    values: [
      { to: 375, unit: 'kW' },
      { to: 510, unit: 'PS' },
    ],
  },
];

/** Bar heights of the engine sound waveform in px, repeated across its 30 bars. */
const waveHeights = [8, 14, 22, 28, 18, 24, 12, 20, 15, 10];
const waveDelays = [0.28, 0, 0.1];
const waveBars = Array.from({ length: 30 }, (_, index) => ({
  height: waveHeights[index % waveHeights.length],
  delay: waveDelays[index % waveDelays.length],
}));
/**
 * Width of the waveform in spacing units: its bars and the gaps between them are `0.75` each. The width of the playing
 * pill where `calc-size()` is not supported – a length in `rem`, so it grows with the text size.
 */
const waveWidth = (waveBars.length * 2 - 1) * 0.75;

/**
 * Below this width the contact bar drops the photo of the advisor, so his name still fits on one line – in `rem`, so it
 * follows the text size: a phone reaches it at 200%, never at 100%.
 */
const compactBar = '@max-[15rem]';

type Highlight = { label: string; value: string; src: string; alt: string; layout: string };

const highlights: Highlight[] = [
  {
    label: 'Exterior colour',
    value: 'Carmine Red',
    src: '/examples/media/pm-mosaic-1.webp',
    alt: 'Front of your 911 Targa in Carmine Red, parked in front of a white brick wall',
    layout: 'aspect-3/4 md:row-span-2',
  },
  {
    label: 'Interior colour and material',
    value: 'Leather interior in Carmine Red',
    src: '/examples/media/pm-mosaic-2.webp',
    alt: 'Cockpit of your 911 Targa with steering wheel, dashboard and doors in Carmine Red leather',
    layout: 'aspect-3/2 md:aspect-auto',
  },
  {
    label: 'Exterior',
    value: 'Sports exhaust system with tailpipes in black',
    src: '/examples/media/pm-mosaic-3.webp',
    alt: 'Rear of your 911 Targa in Carmine Red with its Targa bar and two black tailpipes',
    layout: 'aspect-3/2 md:aspect-auto',
  },
];

/** The image of a tile, as the tile takes it – with the intrinsic size the browser reserves its room with. */
type TileImage = Parameters<typeof CallToActionTile>[0]['image'];

type Option = { heading: string; text: string; image: TileImage };

const options: Option[] = [
  {
    heading: 'Burmester® High-End Surround Sound System',
    text: 'Your sound experience, perfected.',
    image: { src: '/examples/media/pm-xsell-burmester.webp', width: 1440, height: 810 },
  },
  {
    heading: 'HD-Matrix LED main headlights',
    text: 'Precise light for every situation.',
    image: { src: '/examples/media/pm-xsell-led.webp', width: 594, height: 456 },
  },
  {
    heading: 'Sport Chrono Package',
    text: 'For the decisive moment.',
    image: { src: '/examples/media/pm-xsell-chrono.webp', width: 1600, height: 900 },
  },
];

type Review = { videoId: string; title: string; quote: string; source: string };

const reviews: Review[] = [
  {
    videoId: 'oK9JB7SpZWw',
    title: 'Porsche 911 Targa tested by auto motor und sport',
    quote: 'The finest roads of the Black Forest and the Porsche 911 – it simply fits.',
    source: 'auto motor und sport',
  },
  {
    videoId: 'cYvm2S3pNp8',
    title: '60 years of the Porsche 911 Targa',
    quote: 'Sixty years of Targa – a silhouette that still turns every head.',
    source: 'Porsche',
  },
  {
    videoId: 'wUGx2ZcxZok',
    title: 'Porsche 911 Targa 4 GTS driving report',
    quote: 'Open-top driving without compromise: in everyday use the Targa stays remarkably composed.',
    source: 'Driving report',
  },
  {
    videoId: 'D6irwZDE1b4',
    title: 'Porsche 911 Targa 4 GTS test report',
    quote: 'Between sports car and grand tourer, the Targa 4 GTS strikes the perfect balance.',
    source: 'Test report',
  },
];

/** The three share cards: where each one fans out to, and when. */
const fanCards = [
  { position: 'z-1 group-data-in-view/fan:-translate-x-[92%] group-data-in-view/fan:-rotate-13' },
  {
    position:
      'z-1 delay-(--transition-duration-sm) group-data-in-view/fan:-translate-x-[8%] group-data-in-view/fan:rotate-13',
  },
  { position: 'z-2 delay-[calc(var(--transition-duration-sm)*2)]' },
];

type Service = { name: string; heading: string; text: string; link: string; image: TileImage };

const services: Service[] = [
  {
    name: 'Porsche Financial Services',
    heading: 'A matter of perspective.',
    text: 'Do some dreams seem far away? Individual instalments for your Targa – calculated transparently, without detours.',
    link: 'Calculate instalments',
    image: { src: '/examples/media/pm-practical-finance.webp', width: 2048, height: 1365 },
  },
  {
    name: 'Porsche Insurance',
    heading: 'What if?',
    text: 'You enjoy the here and now while we take care of everything around your insurance.',
    link: 'Request an offer',
    image: { src: '/examples/media/pm-practical-insurance.webp', width: 2048, height: 1365 },
  },
];

// ---------------------------------------------------------------------------------------------------------------------
// Page level components
// ---------------------------------------------------------------------------------------------------------------------

type GhostTitleProps = {
  id: string;
  lines: string[];
  /** The heading level – the title of a section, or of the page where it opens the page. */
  level?: 'h1' | 'h2';
  /** Placement within the grid of its section. */
  class?: string;
  /** The font size – a ghost title fills the width, so it scales with the viewport. */
  size?: string;
};

/**
 * Giant section title fading from contrast-medium to transparent, which the content of its section overlaps. The fade
 * is a gradient behind transparent text – High Contrast Mode drops the gradient, so it gets a solid text colour there.
 *
 * Each line fits the width at the default text size. Its minimum size is in `rem`, so at a large text size a line can
 * outgrow a narrow screen – it wraps then, hyphenated where the browser knows how, rather than being cut off.
 */
const GhostTitle = ({
  id,
  lines,
  level: Heading = 'h2',
  class: className = '',
  size = 'text-[clamp(3rem,12.5vw,18.75rem)]',
}: GhostTitleProps) => (
  <Heading
    id={id}
    class={`col-full justify-self-center text-center hyphens-auto wrap-break-word font-normal leading-[1.05] bg-linear-to-b from-contrast-medium to-transparent bg-clip-text text-transparent forced-colors:bg-none forced-colors:text-[CanvasText] pointer-events-none ${size} ${className}`}
  >
    {lines.map((line) => (
      <span key={line} class="block">
        {line}
      </span>
    ))}
  </Heading>
);

/** Scrolls the page on by most of a viewport – the hint at the bottom of either hero, faded out by the page script. */
const ScrollNext = () => (
  <p-button-pure
    id="pm-scroll-next"
    class="fixed inset-x-0 bottom-fluid-md z-20 mx-auto w-fit"
    type="button"
    icon="arrow-down"
    hide-label="true"
    size="md"
  >
    Scroll down
  </p-button-pure>
);

/**
 * Video hero: the full bleed video insets into a rounded card while the hero scrolls away. The page script writes the
 * inset and the radius as custom properties of the frame, everything else is a utility.
 *
 * It is at least as tall as the viewport, and taller when its content needs it – at a large text size. Its two rows
 * keep the content below the wordmark: the wordmark sizes the first, the content sits at the end of the second, and the
 * video spans both.
 */
const VideoHero = () => (
  <section
    id="pm-hero"
    class="col-full grid grid-cols-subgrid grid-rows-[auto_1fr] min-h-svh bg-surface"
    aria-labelledby="pm-hero-heading"
  >
    <div
      class={`col-full row-span-full self-end h-2/5 bg-linear-to-b from-transparent via-(--pm-config-color) via-45% to-(--pm-config-color) delay-(--transition-duration-md) ${mountFade}`}
      aria-hidden="true"
    />

    <div
      id="pm-hero-frame"
      class={`col-full row-span-full grid grid-cols-subgrid grid-rows-subgrid overflow-hidden [clip-path:inset(var(--pm-hero-inset,0)_round_var(--pm-hero-radius,0))] delay-(--transition-duration-md) ${mountFade}`}
    >
      <HeroVideo
        sizedByContent
        label="A 911 Targa in Carmine Red on a country road at sunset"
        poster="/examples/media/pm-hero.webp"
        sources={[
          { src: '/examples/media/pm-hero.webm', type: 'video/webm' },
          { src: '/examples/media/pm-hero.mp4', type: 'video/mp4' },
        ]}
      >
        <div
          class="z-1 col-full row-span-full bg-linear-to-b from-black/35 via-transparent via-30% to-black/40 pointer-events-none"
          aria-hidden="true"
        />
        <div
          class={`z-1 col-extended row-start-2 self-end flex flex-col items-center gap-fluid-sm pb-[calc(var(--spacing-fluid-xl)+var(--spacing-static-2xl))] text-center delay-(--transition-duration-lg) ${mountFade}`}
        >
          <p-heading id="pm-hero-heading" tag="h1" size="2xl" align="center">
            Mr. Doe, your 911 Targa.
          </p-heading>
          <p-text class="max-w-prose" size="md" color="contrast-medium" align="center">
            Configured together with your Porsche Centre – tailored to your style, in Carmine Red. Your personal road
            movie, Mr. Doe.
          </p-text>
        </div>
      </HeroVideo>
    </div>

    <div
      class={`z-2 col-full row-start-1 self-start justify-self-center pt-fluid-lg pb-fluid-md pointer-events-none ${mountFade}`}
    >
      <p-wordmark aria="{ 'aria-label': 'Porsche' }" />
    </div>

    <ScrollNext />
  </section>
);

/**
 * Title hero: a giant title on a fade into the configured colour, which the configured vehicle at the start of the
 * chapter below is pulled up into. It is as tall as its content, so the chapter follows right below the title. Like
 * every section with a ghost title it clips horizontally.
 */
const TitleHero = () => (
  <section
    id="pm-hero"
    class="relative col-full grid grid-cols-subgrid overflow-x-clip bg-surface"
    aria-labelledby="pm-hero-heading"
  >
    <div
      class="absolute inset-0 bg-linear-to-b from-transparent via-(--pm-config-color) via-45% to-(--pm-config-color)"
      aria-hidden="true"
    />
    <div class={`z-1 col-full justify-self-center pt-fluid-lg pointer-events-none ${mountFade}`}>
      <p-wordmark aria="{ 'aria-label': 'Porsche' }" />
    </div>
    <GhostTitle id="pm-hero-heading" level="h1" lines={['A choice', 'with character.']} class="z-1 mt-fluid-xl" />
    <ScrollNext />
  </section>
);

/** The lead of the chapter, the arrival of the configured vehicle. */
const Lead = ({ style }: { style?: string }) => (
  <p-text class={`max-w-prose ${reveal}`} data-reveal style={style} size="lg" align="center">
    Your 911 Targa in Carmine Red has arrived with us – a combination that shows attitude. Now the best part begins: the
    way to your Porsche. Take the next step and talk to your personal advisor.
  </p-text>
);

type ChapterCarProps = {
  /** Shows the model signature behind the car. */
  signature: boolean;
  /** Placement within the chapter. */
  class?: string;
  style?: string;
};

/** The configured vehicle, the centrepiece of the chapter, revealed on scroll like the rest of it. */
const ChapterCar = ({ signature, class: className = '', style }: ChapterCarProps) => (
  <div class={`relative w-full ${reveal} ${className}`} data-reveal style={style}>
    {signature && (
      <div class="absolute left-1/2 top-2/5 w-4/5 max-w-[900px] -translate-1/2 pointer-events-none" aria-hidden="true">
        {/* With `size="inherit"` the signature has no width of its own, so it takes the one of the wrapper. */}
        <p-model-signature class="w-full" model="911" color="contrast-low" size="inherit" />
      </div>
    )}
    <img
      class="relative z-1 w-full"
      src="/examples/media/pm-chapter-car.webp"
      width="1600"
      height="900"
      alt="Your 911 Targa in Carmine Red, front view"
    />
  </div>
);

// ---------------------------------------------------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------------------------------------------------

type PersonalizedMailingProps = {
  /** The `meta` the page exports. */
  meta: ExampleMeta;
  variant: PersonalizedMailingVariant;
};

/**
 * Personalized mailing – the landing page a customer reaches from a mailing about their configured vehicle. Its two
 * pages render it in either variant.
 *
 * The configured exterior colour is a single custom property on the main landmark: every brand coloured surface derives
 * from it, so the page can be generated for another colour by changing one value.
 */
export const PersonalizedMailing = ({ meta, variant }: PersonalizedMailingProps) => (
  <TemplatePage meta={meta}>
    <Comment>
      Dark by design, independent of the color scheme of the page, like the footer, the contact bar and the video modal.
    </Comment>
    <main
      id="main"
      class="scheme-only-dark bg-canvas grid-template gap-y-0"
      style={`--pm-config-color: ${configColor}`}
    >
      {variant === 'video' ? <VideoHero /> : <TitleHero />}

      {/* A new chapter: lead, configured car, engine sound and key figures on the configured colour. Its curved lower edge
          overlaps the highlights below, which is why it is lifted above them. Without the video it opens on the car,
          pulled up into the title of the hero, and leaves out the chapter heading the title takes the place of. */}
      <section
        class="relative z-1 col-full grid grid-cols-subgrid gap-y-fluid-lg py-fluid-2xl rounded-b-4xl bg-(--pm-config-color)"
        {...(variant === 'video' ? { 'aria-labelledby': 'pm-chapter-heading' } : { 'aria-label': 'Your 911 Targa' })}
      >
        <div class="col-narrow flex flex-col items-center gap-fluid-lg text-center">
          {variant === 'video' ? (
            <>
              <Lead />
              <ChapterCar signature={true} style={delay(1)} />
              <div class={`flex flex-col items-center gap-fluid-sm max-w-prose ${reveal}`} data-reveal style={delay(2)}>
                <p-heading id="pm-chapter-heading" tag="h2" size="xl" align="center">
                  A new chapter
                </p-heading>
                <p-text size="md" color="primary" align="center">
                  Since 1963 the 911 has moved people – across generations. Your Targa continues this chapter. Some cars
                  are admired. Yours will be remembered.
                </p-text>
              </div>
            </>
          ) : (
            <>
              <ChapterCar signature={false} class="-mt-[clamp(7.5rem,22vw,20rem)]" />
              <Lead style={delay(1)} />
            </>
          )}

          {/* Engine sound: while it plays, the label crossfades into the waveform and the pill widens. The label stays in
              the flow and sizes the pill at rest; playing, the pill grows by a fixed amount past it – whatever the
              length, font or size of the label – and the waveform on top spreads across it. Without `calc-size()` the
              pill takes the width of the waveform instead. It never grows past its column, though: at a large text
              size the label is cut with an ellipsis, and the bars of the waveform get thinner. */}
          <div
            id="pm-sound"
            class={`group/sound flex max-w-full items-center gap-static-md rounded-full bg-frosted backdrop-blur-frosted py-static-xs ps-static-xs pe-static-md ${reveal}`}
            data-reveal
            style={delay(2)}
          >
            <p-button id="pm-sound-toggle" class="shrink-0" type="button" icon="play-filled" hide-label="true">
              Play engine sound
            </p-button>
            <div
              class={`relative flex h-7 min-w-0 items-center overflow-hidden [interpolate-size:allow-keywords] motion-safe:transition-[width] motion-safe:duration-lg motion-safe:ease-in-out group-data-playing/sound:w-${waveWidth} supports-[width:calc-size(auto,size)]:group-data-playing/sound:w-[calc-size(auto,size_+_2.5rem)]`}
            >
              <p-text
                class="min-w-0 motion-safe:transition-opacity motion-safe:duration-md motion-safe:ease-in-out group-data-playing/sound:opacity-0"
                size="sm"
                ellipsis={true}
              >
                Sports exhaust system
              </p-text>
              <div
                class="absolute inset-0 flex items-center justify-between gap-px opacity-0 motion-safe:transition-opacity motion-safe:duration-md motion-safe:ease-in-out group-data-playing/sound:opacity-100"
                aria-hidden="true"
              >
                {waveBars.map(({ height, delay: wait }, index) => (
                  <span
                    key={index}
                    class="w-0.75 min-w-px rounded-full bg-primary forced-colors:forced-color-adjust-none forced-colors:bg-[CanvasText] scale-y-50 motion-safe:group-data-playing/sound:animate-sound-wave"
                    style={`height: ${height}px; animation-delay: ${wait}s`}
                  />
                ))}
              </div>
            </div>
            {/* biome-ignore lint/a11y/useMediaCaption: engine sound sample without spoken content */}
            <audio id="pm-sound-audio" src="/examples/media/pm-engine-sound.mp3" preload="none" />
          </div>
        </div>

        {/* Each figure is a term and its value. The value is shown above its term, and counts up from zero – so the
            visible number is hidden from assistive technology, which reads the final value instead.
            The figures take the width of their content and wrap once they no longer fit side by side – with a fluid
            font size and at any text size. They get a wider column than the text above, so all three fit in a row
            on desktop widths. A value with several units wraps between them as a last resort. While a number counts
            up, the final one, invisible, keeps its width. */}
        <dl
          id="pm-kpis"
          class={`col-basic flex flex-wrap justify-center gap-fluid-lg ${reveal}`}
          data-reveal
          style={delay(3)}
        >
          {kpis.map(({ label, values }) => (
            <div key={label} class="flex max-w-full flex-col-reverse items-center gap-static-xs text-center">
              <dt>
                <p-text tag="span" size="sm" color="primary" align="center">
                  {label}
                </p-text>
              </dt>
              <dd>
                <span class="sr-only">
                  {values.map(({ to, decimals = 0, unit }) => `${to.toFixed(decimals)} ${unit}`).join(' / ')}
                </span>
                <span class="flex flex-wrap items-baseline justify-center gap-x-static-xs" aria-hidden="true">
                  {values.map(({ to, decimals = 0, unit }, index) => (
                    <span key={unit} class="flex items-baseline gap-static-xs">
                      <p-text size="3xl">
                        <span class="grid justify-items-end">
                          <span class="invisible col-start-1 row-start-1">{to.toFixed(decimals)}</span>
                          <span class="col-start-1 row-start-1" data-countup={to} data-decimals={decimals}>
                            {to.toFixed(decimals)}
                          </span>
                        </span>
                      </p-text>
                      <p-text size="sm" weight="semibold">
                        {unit}
                      </p-text>
                      {index < values.length - 1 && <p-text size="3xl">/</p-text>}
                    </span>
                  ))}
                </span>
              </dd>
            </div>
          ))}
        </dl>
      </section>

      {/* Highlights: carries the configured colour onward and sits behind the curved lower edge of the chapter. */}
      <section
        class="col-full grid grid-cols-subgrid gap-y-fluid-xl -mt-(--radius-4xl) pt-[calc(var(--radius-4xl)+var(--spacing-fluid-2xl))] pb-fluid-2xl bg-linear-to-b from-(--pm-config-color)/22 via-(--pm-config-color)/4 via-70% to-surface"
        aria-labelledby="pm-mosaic-heading"
      >
        <div class={`col-basic flex flex-col items-center gap-fluid-sm text-center ${reveal}`} data-reveal>
          <p-heading id="pm-mosaic-heading" tag="h2" size="xl" align="center">
            What makes your 911 Targa.
          </p-heading>
          <p-text class="max-w-prose" size="md" color="contrast-high" align="center">
            The equipment you chose – a combination that exists in this form only once.
          </p-text>
        </div>

        <div class="col-extended grid grid-cols-1 gap-fluid-md md:grid-cols-2 md:grid-rows-2">
          {/* A highlight keeps its aspect ratio, and grows past it when its text needs the room – at a large text size.
              That automatic minimum height only holds while the tile does not clip its content, so it is the photo,
              not the tile, that rounds its corners. */}
          {highlights.map(({ label, value, src, alt, layout }, index) => (
            <div
              key={src}
              class={`relative isolate flex flex-col justify-end rounded-3xl ${layout} ${reveal}`}
              data-reveal
              style={delay(index + 1)}
            >
              <img
                class="absolute inset-0 -z-1 size-full rounded-[inherit] object-cover"
                src={src}
                alt={alt}
                loading="lazy"
              />
              {/* The text lies on a fade like the `gradient` of a link tile, which reaches past the text by its top
                  padding. Aligned to the end, the padding only takes room where the text sizes the tile. */}
              <div class="flex flex-col gap-static-xs p-fluid-md pt-[calc(var(--spacing-fluid-md)+var(--spacing-fluid-lg))] rounded-b-[inherit] bg-fade-to-t">
                <p-text size="sm" color="contrast-high">
                  {label}
                </p-text>
                <p-text size="lg">{value}</p-text>
              </div>
            </div>
          ))}
        </div>

        <div class={`col-basic flex justify-center ${reveal}`} data-reveal style={delay(4)}>
          <p-link href="#">To the configurator</p-link>
        </div>
      </section>

      {/* Cross-sell: options other drivers chose, below a ghost title the lead overlaps. */}
      <section
        class="col-full grid grid-cols-subgrid gap-y-fluid-md pt-fluid-lg pb-fluid-2xl overflow-hidden bg-linear-to-b from-surface to-[color-mix(in_srgb,var(--pm-config-color)_45%,black)]"
        aria-labelledby="pm-crosssell-heading"
      >
        <GhostTitle id="pm-crosssell-heading" lines={['Extend', 'your dream.']} />

        <div class={`z-1 col-extended -mt-[6vw] ${reveal}`} data-reveal>
          <p-text class="max-w-prose" size="lg" color="contrast-high">
            Options other drivers particularly value on the 911 Targa.
          </p-text>
        </div>

        <p-carousel
          class={`z-1 col-full ${reveal}`}
          data-reveal
          style={delay(1)}
          width="extended"
          slides-per-page="{ base: 1, s: 2 }"
          controls-layout="rail"
          controls-background="frosted"
          pagination="true"
          rewind={true}
          aria="{ 'aria-label': 'Recommended options' }"
        >
          {/* Each option is a call to action tile of the tile patterns, as high as the highest of them. It is upright
              and becomes square where it is wide, since it would be higher than the window otherwise: from `xs` to
              `sm`, where a single slide is shown, and from `lg` on. It takes the padding of the pattern from `md` on
              only, where it is large enough for it. */}
          {options.map(({ heading, text, image }) => (
            <CallToActionTile
              key={image.src}
              aspect="aspect-3/4 xs:max-sm:aspect-square lg:aspect-square"
              heading={heading}
              tag="h3"
              text={text}
              tagLabel="Popular"
              padding={{ base: 'md', md: 'lg' }}
              stretch
              link={{ label: 'To the configurator', href: '#' }}
              image={{ ...image, loading: 'lazy' }}
            />
          ))}
        </p-carousel>
      </section>

      {/* Reviews: each play button opens its clip in the video modal at the end of the page. */}
      <section
        id="pm-voices"
        class="col-full grid grid-cols-subgrid gap-y-fluid-md py-fluid-2xl overflow-hidden bg-surface"
        aria-labelledby="pm-voices-heading"
      >
        <GhostTitle id="pm-voices-heading" lines={['Expert opinions', '& reviews.']} size="text-5xl" />

        {/* A review sets its clip beside its quote while there is room for both. The room depends on the text size, so the
            card queries its own width in `rem` – at a larger text size the clip moves above the quote sooner. */}
        <ul class="z-1 col-extended -mt-[3vw] grid gap-fluid-md md:grid-cols-2">
          {reviews.map(({ videoId, title, quote, source }, index) => (
            <li
              key={videoId}
              class={`@container grid rounded-lg bg-frosted p-fluid-sm backdrop-blur-frosted ${reveal}`}
              data-reveal
              style={delay(index)}
            >
              <div class="flex items-center gap-fluid-md @max-2xs:flex-col @max-2xs:items-stretch">
                <div class="relative isolate aspect-video shrink-0 basis-[clamp(7.5rem,38%,21.25rem)] overflow-hidden rounded-md @max-2xs:basis-auto">
                  <img
                    class="absolute inset-0 size-full object-cover"
                    src={`https://img.youtube.com/vi/${videoId}/hqdefault.jpg`}
                    alt=""
                    loading="lazy"
                  />
                  <p-button
                    class="absolute top-1/2 left-1/2 -translate-1/2"
                    type="button"
                    icon="play-filled"
                    hide-label="true"
                    aria="{ 'aria-haspopup': 'dialog' }"
                    data-video-id={videoId}
                    data-video-title={title}
                  >
                    Play video: {title}
                  </p-button>
                </div>
                <div class="flex flex-col gap-static-xs">
                  <p-text size="md">“{quote}”</p-text>
                  <p-text size="sm" color="contrast-medium">
                    {source}
                  </p-text>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* Sharing: a fan of share cards that spreads out once it enters the viewport. */}
      <section
        class="col-full grid grid-cols-subgrid gap-y-fluid-lg pt-fluid-lg pb-fluid-2xl overflow-hidden bg-surface"
        aria-labelledby="pm-share-heading"
      >
        <GhostTitle id="pm-share-heading" lines={['Joy that', 'is shared.']} />

        <div id="pm-fan" class="group/fan relative z-1 col-basic -mt-[10vw] h-[clamp(20rem,34vw,30rem)]">
          {fanCards.map(({ position }) => (
            <img
              key={position}
              class={`absolute left-1/2 top-1/2 w-[clamp(12rem,20vw,18rem)] rounded-lg shadow-lg -translate-1/2 scale-90 opacity-0 motion-safe:transition motion-safe:duration-lg motion-safe:ease-in-out group-data-in-view/fan:scale-100 group-data-in-view/fan:opacity-100 ${position}`}
              src="/examples/media/pm-share-card.webp"
              alt=""
              loading="lazy"
            />
          ))}
        </div>

        <div class="col-basic flex flex-col items-center gap-fluid-lg">
          <p-text class={`max-w-prose ${reveal}`} data-reveal size="lg" color="contrast-high" align="center">
            A 911 is a feeling – and anticipation grows when it is shared. Show your loved ones what you are looking
            forward to.
          </p-text>
          <p-link
            class={reveal}
            data-reveal
            style={delay(1)}
            href="/examples/media/pm-share-card.webp"
            download="911-targa-share-card.webp"
            icon="download"
          >
            Save
          </p-link>
        </div>
      </section>

      <section
        class="col-full grid grid-cols-subgrid gap-y-fluid-lg py-fluid-2xl"
        aria-labelledby="pm-services-heading"
      >
        <p-heading
          id="pm-services-heading"
          class={`col-basic justify-self-center max-w-prose ${reveal}`}
          data-reveal
          tag="h2"
          size="xl"
          align="center"
        >
          Useful things on your way to the 911.
        </p-heading>

        <div class="col-basic grid grid-cols-1 gap-fluid-md md:grid-cols-2">
          {/* Each service is a call to action tile of the tile patterns, revealed by a wrapper of its own. It is square
              in the single column and upright once there are two, so it takes less padding than the pattern. Its tag
              names the service, in the light scheme, since the photos are bright at the top. */}
          {services.map(({ name, heading, text, link, image }, index) => (
            <div key={image.src} class={reveal} data-reveal style={delay(index)}>
              <CallToActionTile
                aspect="aspect-square md:aspect-3/4"
                heading={heading}
                tag="h3"
                text={text}
                tagLabel={name}
                tagScheme="light"
                padding="md"
                link={{ label: link, href: '#' }}
                image={{ ...image, loading: 'lazy' }}
              />
            </div>
          ))}
        </div>
      </section>

      <section
        id="pm-contact"
        class="col-full grid grid-cols-subgrid pt-fluid-md pb-fluid-2xl"
        aria-labelledby="pm-contact-heading"
      >
        <div class={`col-basic flex flex-col items-center gap-fluid-lg text-center ${reveal}`} data-reveal>
          <img
            class="size-26 shrink-0 rounded-full object-cover object-[50%_28%]"
            src="/examples/media/pm-advisor.webp"
            alt="Alex Taylor"
          />
          <div class="flex flex-col items-center gap-static-sm">
            <p-heading id="pm-contact-heading" tag="h2" size="xl" align="center">
              Mr. Doe,
              <br />
              Alex Taylor is here for you.
            </p-heading>
            <p-text size="sm" color="contrast-medium" align="center">
              Sales advisor · Porsche Centre
            </p-text>
            <div class="flex flex-wrap items-center justify-center gap-static-md">
              <p-link-pure icon="phone" size="sm" underline={true}>
                <a href="#">+49 123 4567890</a>
              </p-link-pure>
              {/* An address has no space to wrap at, so at a large text size on a small screen it may break anywhere. */}
              <p-link-pure class="wrap-anywhere" icon="email" size="sm" underline={true}>
                <a href="#">alex.taylor@example.com</a>
              </p-link-pure>
            </div>
          </div>
          <p-text class="max-w-prose" size="md" color="contrast-medium" align="center">
            From confirmation to key handover, your personal advisor accompanies you – directly, uncomplicated and with
            an open ear for every question about your 911 Targa.
          </p-text>
        </div>
      </section>

      <section
        class="col-extended justify-self-center w-full max-w-prose grid gap-fluid-md justify-items-center py-fluid-md"
        aria-label="Feedback"
      >
        <FeedbackForm restartable />
      </section>
    </main>

    {/* The page is a destination of its own, so its footer carries the legal information only, no site navigation. */}
    <SimpleFooter class="scheme-only-dark" />

    {/* Contact bar: slides in once the hero has scrolled away and steps aside while the contact section or the footer
        is on screen. Inert while it is out of view, so its links are no tab stops. The narrower it gets, the less it
        shows: first the role of the advisor goes, then – at a large text size on a small screen – his photo. Both are
        container queries in `rem`, so they follow the text size.
        The bar slides, the pill fades: a `backdrop-filter` only blurs what lies behind it while no ancestor is
        translucent, so the fade sits on the frosted pill itself – on the bar it would blur nothing until it is opaque,
        like the `p-banner` splits its slide and fade. */}
    <aside
      id="pm-contact-bar"
      class="scheme-only-dark group/bar fixed inset-x-0 bottom-0 z-50 flex justify-center px-fluid-md pb-fluid-md translate-y-[130%] pointer-events-none motion-safe:transition-[translate] motion-safe:duration-lg motion-safe:ease-in-out data-shown:translate-y-0 data-shown:pointer-events-auto"
      aria-label="Your sales advisor"
      inert
    >
      {/* The query container is a wrapper, not the bar: on the sliding, fixed bar it made clicks in WebKit flaky. */}
      <div class="@container flex w-full justify-center">
        {/* The end padding matches the space above and below the round links, so they sit concentric in the rounded end:
            the photo sets the height while it is shown, the links once it is dropped. */}
        <div
          class={`flex max-w-full items-center gap-static-sm rounded-full bg-frosted backdrop-blur-frosted py-static-sm ps-static-sm pe-static-md shadow-lg opacity-0 motion-safe:transition-opacity motion-safe:duration-lg motion-safe:ease-in-out group-data-shown/bar:opacity-100 ${compactBar}:pe-static-sm`}
        >
          <img
            class={`size-12 shrink-0 rounded-full object-cover object-[50%_28%] ${compactBar}:hidden`}
            src="/examples/media/pm-advisor.webp"
            alt=""
          />
          <div class={`flex min-w-0 flex-col ${compactBar}:ps-static-sm`}>
            <p-text size="sm" weight="semibold">
              Alex Taylor
            </p-text>
            <p-text class="@max-xl:hidden" size="xs" color="contrast-medium">
              Sales advisor · Porsche Centre
            </p-text>
          </div>
          <div class={`ms-static-md flex shrink-0 items-center gap-static-xs ${compactBar}:ms-0`}>
            <p-link href="#" variant="secondary" icon="phone" hide-label="true" compact="true">
              Call Alex Taylor
            </p-link>
            <p-link href="#" variant="secondary" icon="email" hide-label="true" compact="true">
              Email Alex Taylor
            </p-link>
          </div>
        </div>
      </div>
    </aside>

    {/* Video modal: the clip is loaded when it opens and unloaded when it closes, which stops its playback. The player
        has no width of its own, so the modal is given one – otherwise it would shrink to its minimum. The player
        reaches past the padding of the modal to its edges, and as a replaced element it takes no width from its
        margins, so it is given the padded width explicitly. */}
    <p-modal
      id="pm-video-modal"
      class="scheme-only-dark [--p-modal-width:min(960px,calc(100%-2rem))]"
      aria="{ 'aria-label': 'Play video' }"
    >
      <iframe
        id="pm-video-iframe"
        class="block -mt-(--ref-p-modal-pt) -mx-(--ref-p-modal-px) -mb-(--ref-p-modal-pb) w-[calc(100%+2*var(--ref-p-modal-px))] aspect-video border-0 bg-canvas"
        title="Video"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
        referrerpolicy="strict-origin-when-cross-origin"
        allowFullScreen
      />
    </p-modal>

    <Script>{
      /* language=JavaScript */ `
      // Behaviour of the hero: ${variant === 'video' ? 'insets the video frame while it scrolls away and ' : ''}fades the scroll hint.

      const hero = document.getElementById('pm-hero');${variant === 'video' ? "\n      const heroFrame = document.getElementById('pm-hero-frame');" : ''}
      const scrollNext = document.getElementById('pm-scroll-next');
      const heroReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      const clamp01 = (value) => Math.min(1, Math.max(0, value));${
        variant === 'video' ? '\n      const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);' : ''
      }

      let heroFrameRequest = 0;

      const updateHero = () => {
        const progress = clamp01(-hero.getBoundingClientRect().top / (window.innerHeight * 0.85));${
          variant === 'video'
            ? `
        const eased = heroReducedMotion ? 0 : easeInOut(progress);

        heroFrame.style.setProperty('--pm-hero-inset', eased * 6 + 'vh ' + eased * 6 + 'vw');
        heroFrame.style.setProperty('--pm-hero-radius', eased * 1.5 + 'rem');`
            : ''
        }

        const hintOpacity = clamp01(1 - progress * 2.5);
        scrollNext.style.opacity = String(hintOpacity);
        scrollNext.inert = hintOpacity === 0;
      };

      window.addEventListener('scroll', () => {
        cancelAnimationFrame(heroFrameRequest);
        heroFrameRequest = requestAnimationFrame(updateHero);
      }, { passive: true });
      window.addEventListener('resize', updateHero);

      scrollNext.addEventListener('click', () => {
        window.scrollBy({ top: window.innerHeight * 0.9, behavior: heroReducedMotion ? 'auto' : 'smooth' });
      });

      updateHero();
    `
    }</Script>

    <Script>{
      /* language=JavaScript */ `
      // Behaviour of the reveal on scroll: every marked element plays its entrance once it enters the viewport.

      const revealObserver = new IntersectionObserver((entries, observer) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.dataset.revealed = '';
          observer.unobserve(entry.target);
        }
      });

      for (const element of document.querySelectorAll('[data-reveal]')) {
        revealObserver.observe(element);
      }
    `
    }</Script>

    <Script>{
      /* language=JavaScript */ `
      // Behaviour of the key figures: they count up from zero once they enter the viewport.

      const kpiGrid = document.getElementById('pm-kpis');
      const countUps = [...kpiGrid.querySelectorAll('[data-countup]')];

      if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        for (const element of countUps) {
          element.textContent = (0).toFixed(Number(element.dataset.decimals));
        }

        const countUpObserver = new IntersectionObserver((entries, observer) => {
          if (!entries.some((entry) => entry.isIntersecting)) return;
          observer.disconnect();

          for (const element of countUps) {
            const target = Number(element.dataset.countup);
            const decimals = Number(element.dataset.decimals);
            let start;

            const tick = (time) => {
              start ??= time;
              const progress = Math.min(1, (time - start) / 1400);
              element.textContent = (target * (1 - (1 - progress) ** 3)).toFixed(decimals);
              if (progress < 1) requestAnimationFrame(tick);
            };

            requestAnimationFrame(tick);
          }
        }, { threshold: 0.4 });

        countUpObserver.observe(kpiGrid);
      }
    `
    }</Script>

    <Script>{
      /* language=JavaScript */ `
      // Behaviour of the engine sound: plays and pauses the sample and follows its actual state.

      const soundPlayer = document.getElementById('pm-sound');
      const soundToggle = document.getElementById('pm-sound-toggle');
      const soundAudio = document.getElementById('pm-sound-audio');

      const syncSoundPlayer = () => {
        const playing = !soundAudio.paused;
        soundPlayer.toggleAttribute('data-playing', playing);
        soundToggle.icon = playing ? 'pause' : 'play-filled';
        soundToggle.textContent = playing ? 'Pause engine sound' : 'Play engine sound';
      };

      soundToggle.addEventListener('click', () => {
        if (soundAudio.paused) {
          soundAudio.play();
        } else {
          soundAudio.pause();
        }
      });

      for (const type of ['play', 'pause', 'ended']) {
        soundAudio.addEventListener(type, syncSoundPlayer);
      }
    `
    }</Script>

    <Script>{
      /* language=JavaScript */ `
      // Behaviour of the share cards: they fan out once they enter the viewport – right away without motion.

      const fan = document.getElementById('pm-fan');

      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        fan.dataset.inView = '';
      } else {
        const fanObserver = new IntersectionObserver((entries, observer) => {
          if (!entries.some((entry) => entry.isIntersecting)) return;
          fan.dataset.inView = '';
          observer.disconnect();
        }, { threshold: 0.15 });

        fanObserver.observe(fan);
      }
    `
    }</Script>

    <Script>{
      /* language=JavaScript */ `
      // Behaviour of the reviews: a play button opens its clip in the modal, closing the modal unloads the player. The
      // player and the modal are named after the selected review, so it is identified once the focus moves into them.

      const videoModal = document.getElementById('pm-video-modal');
      const videoFrame = document.getElementById('pm-video-iframe');

      for (const button of document.getElementById('pm-voices').querySelectorAll('[data-video-id]')) {
        button.addEventListener('click', () => {
          videoFrame.src = 'https://www.youtube-nocookie.com/embed/' + button.dataset.videoId + '?autoplay=1&rel=0';
          videoFrame.title = button.dataset.videoTitle;
          videoModal.aria = { 'aria-label': button.dataset.videoTitle };
          videoModal.open = true;
        });
      }

      videoModal.addEventListener('dismiss', () => {
        videoModal.open = false;
        videoFrame.removeAttribute('src');
      });
    `
    }</Script>

    <Script>{
      /* language=JavaScript */ `
      // Behaviour of the contact bar: shown once the hero has scrolled away, unless the contact section or the footer
      // is on screen.

      const contactBar = document.getElementById('pm-contact-bar');
      const contactSection = document.getElementById('pm-contact');
      const pageFooter = document.querySelector('footer');
      const coveringSections = new Set();

      const syncContactBar = () => {
        const shown = window.scrollY > window.innerHeight * 0.7 && coveringSections.size === 0;
        contactBar.toggleAttribute('data-shown', shown);
        contactBar.inert = !shown;
      };

      const contactBarObserver = new IntersectionObserver((entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            coveringSections.add(entry.target);
          } else {
            coveringSections.delete(entry.target);
          }
        }
        syncContactBar();
      });

      contactBarObserver.observe(contactSection);
      contactBarObserver.observe(pageFooter);
      window.addEventListener('scroll', syncContactBar, { passive: true });
      syncContactBar();
    `
    }</Script>
  </TemplatePage>
);
