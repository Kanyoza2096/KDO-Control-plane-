export interface SearchDocument {
  id: string;
  title: string;
  description?: string;
  keywords?: readonly string[];
  type: string;
  href?: string;
  command?: string;
}

export interface SearchResult {
  document: SearchDocument;
  score: number;
  matches: number;
}

const normalize = (value: string): string =>
  value
    .normalize('NFKC')
    .toLocaleLowerCase()
    .replace(/[^\p{L}\p{N}\s:_/-]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();

export function rankSearchResults(
  query: string,
  documents: readonly SearchDocument[],
  limit = 20,
): SearchResult[] {
  const q = normalize(query).slice(0, 200);
  if (!q) return [];

  const terms = q.split(' ').filter(Boolean);
  if (terms.length === 0) return [];

  return documents
    .map((document) => {
      const title = normalize(document.title);
      const description = normalize(document.description ?? '');
      const keywords = normalize((document.keywords ?? []).join(' '));
      const haystack = `${title} ${description} ${keywords}`;

      let score = 0;
      let matches = 0;

      for (const term of terms) {
        if (title.includes(term)) {
          score += 10;
          matches += 1;
        } else if (keywords.includes(term)) {
          score += 6;
          matches += 1;
        } else if (description.includes(term)) {
          score += 3;
          matches += 1;
        }
      }

      if (title.startsWith(q)) score += 12;
      if (haystack.includes(q)) score += 4;

      return { document, score, matches };
    })
    .filter((result) => result.score > 0)
    .sort(
      (a, b) =>
        b.score - a.score ||
        a.document.title.localeCompare(b.document.title) ||
        a.document.id.localeCompare(b.document.id),
    )
    .slice(0, Math.max(1, Math.min(limit, 50)));
}

export function createSearchDocuments(
  documents: readonly SearchDocument[],
): SearchDocument[] {
  const seen = new Set<string>();
  const output: SearchDocument[] = [];

  for (const document of documents) {
    const id = document.id.trim();
    const title = document.title.trim();

    if (!id || !title || seen.has(id)) continue;

    seen.add(id);
    output.push({
      ...document,
      id,
      title,
      description: document.description?.slice(0, 500),
      keywords: document.keywords?.slice(0, 50),
    });
  }

  return output;
}
