import { App, TFolder } from 'obsidian';
import { WikiWithSrcSettings } from './settings';
import { originalPath, translationPath } from './sourceRef';

export interface ChapterEntry {
	/** E.g. `GA9C01_1`. */
	id: string;
	/** Short number, e.g. `1.1`, or `A1` for a preface. */
	label: string;
	title: string;
}

/**
 * A book with its chapters, as listed in its contents, e.g. `GA 115/GA 115.md`.
 * The contents has the same id as the book.
 */
export interface Book {
	/** E.g. `GA 115`. */
	id: string;
	title: string;
	translated: boolean;
	chapters: ChapterEntry[];
}

export async function readFile(app: App, path: string) {
	const file = app.vault.getFileByPath(path);
	return file && (await app.vault.cachedRead(file));
}

/** All books of the original, ordered by number. */
export async function listBooks(app: App, settings: WikiWithSrcSettings) {
	const folder = app.vault.getFolderByPath(settings.originalFolder);
	const ids = (folder?.children ?? [])
		.filter((child) => child instanceof TFolder)
		.map((child) => child.name)
		.filter((name) => /^GA \d+$/.test(name))
		.sort((a, b) => bookNumber(a) - bookNumber(b));
	return Promise.all(ids.map((id) => readBook(app, settings, id)));
}

/** Reads the Czech contents of a book, or the German one if there is none. */
export async function readBook(
	app: App,
	settings: WikiWithSrcSettings,
	id: string,
): Promise<Book> {
	const translation = await readFile(app, translationPath(settings, id));
	const text =
		translation ?? (await readFile(app, originalPath(settings, id))) ?? '';
	const title = /^# (.+)$/m.exec(text)?.[1];
	const chapters = [
		...text.matchAll(/\[\[(GA\d+[A-Z]\w*?)(?:_cz)?\|([^\]]+)\]\]/g),
	].map(([, chapter, chapterTitle]) => ({
		id: chapter!,
		label: chapterLabel(chapter!),
		title: withoutGlosses(chapterTitle!),
	}));
	return {
		id,
		title: title ? withoutGlosses(title) : id,
		translated: translation !== null,
		chapters,
	};
}

function bookNumber(id: string) {
	return Number(id.replace(/\D/g, ''));
}

/** `GA9C01_1` → `1.1`, `GA9A02` → `A2` */
function chapterLabel(id: string) {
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
