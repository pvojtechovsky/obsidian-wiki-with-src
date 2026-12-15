export interface CopiedSentence {
	text: string;
	/** Headings and list items do not continue the previous sentence. */
	ownLine: boolean;
}

/** Joins sentences into continuous text, with a blank line between paragraphs. */
export function joinParagraphs(paragraphs: CopiedSentence[][]) {
	return paragraphs
		.map(joinSentences)
		.filter((text) => text !== '')
		.join('\n\n');
}

function joinSentences(sentences: CopiedSentence[]) {
	let joined = '';
	let newLine = false;
	for (const { text, ownLine } of sentences) {
		const clean = text.replace(/\s+/g, ' ').trim();
		// Images and separators have no text.
		if (clean === '') continue;
		if (joined !== '') joined += newLine || ownLine ? '\n' : ' ';
		joined += clean;
		newLine = ownLine;
	}
	return joined;
}
