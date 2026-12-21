/**
 * What the Storefront gives a project that writes one of its outputs: the knowledge skill, which
 * `projects/skills` writes into the wrappers. It is the one module of the Storefront that project imports, so the
 * dependency has one direction and one place: the skills project depends on the Storefront, never the other way round.
 */

export { outputFile } from './files';
export {
  getKnowledgeSources,
  getReleaseStorefrontUrl,
  knowledgeSkillOutput,
  SKILL_INDEX,
  skillReference,
} from './knowledgeSkill';
export { indexSections } from './outputIndex';
