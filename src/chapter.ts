export interface Sentence {
	text: string;
	/** The German original; missing when the chapter has no translation. */
	original?: string;
}

export interface Paragraph {
	anchor?: string;
	sentences: Sentence[];
}

const ANCHOR = /\s\^([\w-]+)\s*$/;

/**
 * Splits a chapter into paragraphs. Line N of the translation is the
 * translation of line N of the original.
 */
export function parseChapter(
	original: string,
	translation: string | null,
): Paragraph[] {
	const originalLines = original.split(/\r?\n/);
	const translatedLines = translation?.split(/\r?\n/);
	const paragraphs: Paragraph[] = [];
	let sentences: Sentence[] = [];

	const endParagraph = (anchor?: string) => {
		if (sentences.length > 0) paragraphs.push({ anchor, sentences });
		sentences = [];
	};

	for (let i = contentStart(originalLines); i < originalLines.length; i++) {
		const line = originalLines[i]!;
		if (/^>?\s*$/.test(line)) {
			endParagraph();
			continue;
		}
		const text = cleanLine(line);
		sentences.push(
			translatedLines
				? { text: cleanLine(translatedLines[i] ?? ''), original: text }
				: { text },
		);
		const anchor = ANCHOR.exec(line)?.[1];
		if (anchor) endParagraph(anchor);
	}
	endParagraph();
	return paragraphs;
}

/** Index of the first line after the frontmatter. */
function contentStart(lines: string[]) {
	return lines[0] === '---' ? lines.indexOf('---', 1) + 1 : 0;
}

/**
 * Prepares a line for being rendered on its own: without the anchor and the
 * indentation, and with footnote marks that need no footnote definition.
 */
function cleanLine(line: string) {
	return line
		.replace(ANCHOR, '')
		.replace(/\[\^(\w+)\]:?/g, '<sup>$1</sup>')
		.trim();
}
