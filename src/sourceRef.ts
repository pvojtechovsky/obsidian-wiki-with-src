import { WikiWithSrcSettings } from './settings';

/** A paragraph of a book chapter, e.g. `GA115C02#^p015`. */
export interface SourceRef {
	chapter: string;
	anchor: string;
	/** The quote from the paragraph that follows the link in the wiki. */
	quote?: string;
}

/** Returns null when the link does not point to a paragraph of a chapter. */
export function parseSourceRef(linktext: string): SourceRef | null {
	const match = /^(GA\d+[A-Z]\w*?)(?:_cz)?#\^([\w-]+)$/.exec(linktext);
	return match ? { chapter: match[1]!, anchor: match[2]! } : null;
}

/** Finds the quote right after a link, e.g. ` (pozn. 3) „um dem …“`. */
export function parseQuote(textAfterLink: string): string | undefined {
	return /^\s*(?:\([^)]*\)\s*)?„([^“]+)“/.exec(textAfterLink)?.[1];
}

export function originalPath(settings: WikiWithSrcSettings, chapter: string) {
	return `${settings.originalFolder}/${bookFolder(chapter)}/${chapter}.md`;
}

export function translationPath(
	settings: WikiWithSrcSettings,
	chapter: string,
) {
	return `${settings.translationFolder}/${bookFolder(chapter)}/${chapter}_cz.md`;
}

/** `GA115C02` → `GA 115` */
function bookFolder(chapter: string) {
	return chapter.replace(/^GA(\d+).*/, 'GA $1');
}
