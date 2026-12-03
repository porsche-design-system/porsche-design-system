import { getBasePath } from '@/utils/getBasePath';

export type PagefindSubResult = { title: string; url: string; excerpt: string; anchor?: { id: string } };
export type PagefindFragment = {
  url: string;
  content: string;
  excerpt: string;
  meta: Record<string, string>;
  weighted_locations: { weight: number; balanced_score: number; location: number }[];
  sub_results: PagefindSubResult[];
};
export type PagefindResult = {
  id: string;
  score: number;
  matchedMetaFields?: string[];
  data: () => Promise<PagefindFragment>;
};
export type SearchItem = { result: PagefindResult; data: PagefindFragment };

type Pagefind = {
  options: (options: { baseUrl: string }) => Promise<void>;
  init: () => Promise<void>;
  search: (query: string, options?: { filters?: Record<string, string> }) => Promise<{ results: PagefindResult[] }>;
};

export const SEARCH_RESULT_LIMIT = 30;

let pagefind: Promise<Pagefind> | undefined;
let failedLoads = 0;

export const loadPagefind = (): Promise<Pagefind> => {
  if (!pagefind) {
    const basePath = getBasePath() ? `/${getBasePath()}` : '';
    // Chrome keeps a failed dynamic import for its exact address until reload, so a retry needs a new address.
    const retry = failedLoads ? `?retry=${failedLoads}` : '';
    pagefind = import(/* webpackIgnore: true */ `${basePath}/pagefind/pagefind.js${retry}`)
      .then(async (module: Pagefind) => {
        // Next.js adds the base path to links, so result addresses must stay without it.
        await module.options({ baseUrl: '/' });
        await module.init();
        return module;
      })
      .catch((error: unknown) => {
        failedLoads++;
        pagefind = undefined;
        throw error;
      });
  }
  return pagefind;
};

export const searchPagefind = async (
  query: string,
  category?: string
): Promise<{ items: SearchItem[]; total: number }> => {
  const loading = loadPagefind();
  try {
    const { results } = await (await loading).search(query, category ? { filters: { category } } : undefined);
    const items = await Promise.all(
      results.slice(0, SEARCH_RESULT_LIMIT).map(async (result) => ({ result, data: await result.data() }))
    );
    return { items, total: results.length };
  } catch (error) {
    // Pagefind keeps a failed index load and throws it on every search. A new import gets a new instance.
    if (pagefind === loading) {
      failedLoads++;
      pagefind = undefined;
    }
    throw error;
  }
};
