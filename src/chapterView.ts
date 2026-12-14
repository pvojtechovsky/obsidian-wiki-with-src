import {
	Component,
	ItemView,
	Keymap,
	MarkdownRenderer,
	TFile,
	WorkspaceLeaf,
} from 'obsidian';
import { readFile } from './books';
import { Paragraph, parseChapter } from './chapter';
import type WikiWithSrcPlugin from './main';
import { SearchBar } from './searchBar';
import { originalPath, parseSourceRef, translationPath } from './sourceRef';

/**
 * Side panel with the Czech text of a chapter: the German original of the
 * sentences, search and the wiki notes citing each paragraph.
 */
export abstract class ChapterView extends ItemView {
	navigation = false;
	private content: Component | null = null;
	/** The "cited in" element of each paragraph, by its link, e.g. `GA115C02#^p015`. */
	private citations = new Map<string, HTMLDetailsElement>();
	private renderCount = 0;

	constructor(
		leaf: WorkspaceLeaf,
		protected plugin: WikiWithSrcPlugin,
	) {
		super(leaf);
	}

	protected abstract renderEmpty(): void;

	protected async onOpen() {
		this.contentEl.addClass('wiki-with-src-view');
		this.renderEmpty();
		this.registerDomEvent(this.contentEl, 'click', (evt) =>
			this.onClick(evt),
		);
		this.registerEvent(
			this.app.metadataCache.on('resolved', () => this.updateCitations()),
		);
	}

	/**
	 * Shows a chapter, with the paragraph `cited` highlighted.
	 *
	 * @param renderTitle Fills the left part of the header.
	 * @returns null when another chapter was requested in the meantime.
	 */
	protected async renderChapter(
		chapter: string,
		renderTitle: (el: HTMLElement) => void,
		cited?: string,
	) {
		const renderId = ++this.renderCount;
		const { settings } = this.plugin;
		const path = translationPath(settings, chapter);
		const [original, translation] = await Promise.all([
			readFile(this.app, originalPath(settings, chapter)),
			readFile(this.app, path),
		]);
		const content = new Component();
		const chapterEl = createDiv({ cls: 'wiki-with-src-chapter' });
		const citations = new Map<string, HTMLDetailsElement>();
		const paragraphs =
			original === null ? [] : parseChapter(original, translation);
		if (original === null) {
			chapterEl.createDiv({
				cls: 'pane-empty',
				text: `Kapitola ${chapter} neexistuje.`,
			});
		} else {
			if (translation === null) {
				chapterEl.createDiv({
					cls: 'wiki-with-src-warning',
					text: 'Kapitola nemá český překlad, zobrazuje se originál.',
				});
			}
			await Promise.all(
				paragraphs.map((paragraph) => {
					const el = chapterEl.createDiv({
						cls: 'wiki-with-src-paragraph',
					});
					el.toggleClass('is-cited', paragraph.anchor === cited);
					const rendered = this.renderSentences(
						paragraph,
						el,
						path,
						content,
					);
					if (paragraph.anchor) {
						el.setAttr('data-anchor', paragraph.anchor);
						citations.set(
							`${chapter}#^${paragraph.anchor}`,
							el.createEl('details'),
						);
					}
					return rendered;
				}),
			);
		}
		if (renderId !== this.renderCount) {
			content.unload();
			return null;
		}

		if (this.content) this.removeChild(this.content);
		this.content = this.addChild(content);
		this.citations = citations;
		this.updateCitations();
		this.contentEl.empty();
		const header = this.renderHeader(renderTitle);
		this.contentEl.append(chapterEl);

		const sentenceEls = chapterEl.findAll('.wiki-with-src-sentence');
		const searchBar = new SearchBar(
			header,
			paragraphs.flatMap(({ sentences }) => sentences),
			sentenceEls,
			sentenceEls.findIndex((el) => el.closest('.is-cited')),
		);
		return { chapterEl, searchBar };
	}

	private renderHeader(renderTitle: (el: HTMLElement) => void) {
		const header = this.contentEl.createDiv({
			cls: 'wiki-with-src-header',
		});
		renderTitle(header.createDiv({ cls: 'wiki-with-src-title' }));
		const button = header.createEl('button', {
			text: 'DE',
			attr: { 'aria-label': 'Zobrazit německý originál u všech vět' },
		});
		const update = () =>
			button.toggleClass(
				'mod-cta',
				this.contentEl.hasClass('show-originals'),
			);
		button.addEventListener('click', () => {
			this.contentEl.toggleClass(
				'show-originals',
				!this.contentEl.hasClass('show-originals'),
			);
			update();
		});
		update();
		return header;
	}

	private renderSentences(
		paragraph: Paragraph,
		el: HTMLElement,
		path: string,
		component: Component,
	) {
		const render = (text: string, target: HTMLElement) =>
			MarkdownRenderer.render(this.app, text, target, path, component);
		return Promise.all(
			paragraph.sentences.flatMap(({ text, original }) => {
				const sentence = el.createDiv({
					cls: 'wiki-with-src-sentence',
				});
				const rendered = [render(text, sentence.createDiv())];
				// Images and separators are the same in both languages.
				if (original && original !== text) {
					rendered.push(
						render(
							original,
							sentence.createDiv({
								cls: 'wiki-with-src-original',
								attr: { lang: 'de' },
							}),
						),
					);
				}
				return rendered;
			}),
		);
	}

	private updateCitations() {
		const citing = this.findCitations();
		for (const [link, el] of this.citations) {
			const files = citing.get(link) ?? new Set();
			el.empty();
			el.toggle(files.size > 0);
			el.createEl('summary', { text: `Citováno ve wiki: ${files.size}` });
			for (const file of files) {
				el.createDiv().createEl('a', {
					cls: 'internal-link',
					text: file.basename,
					attr: { 'data-href': file.path },
				});
			}
		}
	}

	/** Wiki notes by the paragraph link they contain. */
	private findCitations() {
		const citing = new Map<string, Set<TFile>>();
		const notes = this.app.vault
			.getMarkdownFiles()
			.filter((file) => this.plugin.isWikiNote(file.path))
			.sort((a, b) => a.basename.localeCompare(b.basename, 'cs'));
		for (const file of notes) {
			const links = this.app.metadataCache.getFileCache(file)?.links;
			for (const { link } of links ?? []) {
				const files = citing.get(link) ?? new Set();
				citing.set(link, files.add(file));
			}
		}
		return citing;
	}

	/** Opens a link of the panel; returns false to let the panel open it the usual way. */
	protected openLink(_href: string, _evt: MouseEvent) {
		return false;
	}

	private onClick(evt: MouseEvent) {
		const target = evt.target as HTMLElement;
		const href = target
			.closest('a.internal-link')
			?.getAttribute('data-href');
		if (href) {
			evt.preventDefault();
			if (this.openLink(href, evt)) return;
			const ref = parseSourceRef(href);
			if (ref) {
				void this.plugin.openSource(ref, evt);
			} else {
				void this.app.workspace.openLinkText(
					href,
					'',
					Keymap.isModEvent(evt),
				);
			}
			return;
		}
		// A click that ends a text selection does not toggle the original.
		if (activeWindow.getSelection()?.isCollapsed === false) return;
		const sentence = target.closest('.wiki-with-src-sentence');
		sentence?.classList.toggle('is-open');
	}
}
