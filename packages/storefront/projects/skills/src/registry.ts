/**
 * The registry of every skill the Porsche Design System distributes inside its wrapper packages, and
 * the single source of truth for their identities — the ids and the naming convention derived from
 * them and the frameworks of `shared`.
 *
 * This module depends on nothing but `shared`'s framework vocabulary, so it can be imported from
 * anywhere — the generation pipeline, the CI gates and the storefront (through the `./registry`
 * package export). Anything that needs the filesystem, the component metadata or the MDX runtime
 * belongs in the generation modules, not here, and so does a skill's content — including its SKILL.md
 * frontmatter.
 *
 * The ids and their naming live in `shared`'s models, next to the framework vocabulary they combine with, so the
 * Storefront and its Markdown render skill names without depending on this package. Adding a skill means adding its id
 * to `SKILL_IDS` there and its generator to `SKILL_GENERATORS` in `generators.ts`; the distributed directory names are
 * derived from the id.
 */

export { getSkillName, SKILL_IDS, type SkillId } from '@porsche-design-system/shared';
