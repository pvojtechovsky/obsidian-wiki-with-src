import { Sentence } from './chapter';

export interface Match {
	/** Indexes of the sentences the found text spans. */
	sentences: number[];
	/** Whether the text was found in the German original. */
	inOriginal: boolean;
}

/**
 * Finds a text in both languages. Ignores case, accents and punctuation; `…` in
 * the query stands for any omitted text.
 */
export function findMatches(sentences: Sentence[], query: string): Match[] {
	const matches = search(sentences, query, ' ');
	// Quotes may differ from the source in spaces and hyphens. A single word
	// would be found across word boundaries, e.g. "Art" in "war tief".
	return matches.length === 0 && /\S\s+\S/.test(query)
		? search(sentences, query, '')
		: matches;
}

function search(sentences: Sentence[], query: string, separator: string) {
	const parts = query
		.split(/…|\.{3}/)
		.map((part) => normalize(part, separator))
		.filter((part) => part !== '');
	if (parts.length === 0) return [];
	const pattern = new RegExp(parts.join('.*?'), 'g');

	// One match per place, even if the text is there several times.
	const matches = new Map<string, Match>();
	for (const language of ['text', 'original'] as const) {
		let chapter = '';
		const ranges = sentences.map((sentence) => {
			const from = chapter.length;
			chapter += normalize(sentence[language] ?? '', separator);
			const to = chapter.length;
			chapter += separator;
			return { from, to };
		});
		for (const { index, 0: found } of chapter.matchAll(pattern)) {
			const spanned = ranges.flatMap(({ from, to }, i) =>
				from < index + found.length && to > index ? [i] : [],
			);
			matches.set(spanned.join(), {
				sentences: spanned,
				inOriginal: language === 'original',
			});
		}
	}
	return [...matches.values()].sort(
		(a, b) => a.sentences[0]! - b.sentences[0]!,
	);
}

/** Keeps only letters without accents and digits, with words joined by the separator. */
function normalize(text: string, separator: string) {
	return text
		.replace(/<sup>\w+<\/sup>/g, '')
		.toLowerCase()
		.replace(/ß/g, 'ss')
		.normalize('NFD')
		.replace(/\p{M}/gu, '')
		.split(/[^\p{L}\p{N}]+/u)
		.filter((word) => word !== '')
		.join(separator);
}
