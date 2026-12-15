export interface ChapterEntry {
	/** E.g. `GA9C01_1`. */
	id: string;
	/** Short number, e.g. `1.1`, or `A1` for a preface. */
	label: string;
	title: string;
}

/** The title and the chapters of the contents of a book, e.g. `GA 9_cz.md`. */
export function parseBookContents(text: string) {
	const title = /^# (.+)$/m.exec(text)?.[1];
	const chapters: ChapterEntry[] = [
		...text.matchAll(/\[\[(GA\d+[A-Z]\w*?)(?:_cz)?\|([^\]]+)\]\]/g),
	].map(([, id, chapterTitle]) => ({
		id: id!,
		label: chapterLabel(id!),
		title: withoutGlosses(chapterTitle!),
	}));
	return { title: title && withoutGlosses(title), chapters };
}

/** `GA9C01_1` → `1.1`, `GA9A02` → `A2` */
export function chapterLabel(id: string) {
	const match = /^GA\d+([A-Z])(\d+)((?:_\d+)*)$/.exec(id);
	if (!match) return id;
	const [, kind, number, parts] = match;
	const label = `${Number(number)}${parts!.replace(/_/g, '.')}`;
	return kind === 'C' ? label : `${kind}${label}`;
}

/** Drops the German words added to the translation, e.g. `bytost ⟨Wesenheit⟩`. */
function withoutGlosses(text: string) {
	return text.replace(/\s*⟨[^⟩]*⟩/g, '').trim();
}
