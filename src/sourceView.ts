import {
	Component,
	ItemView,
	Keymap,
	MarkdownRenderer,
	TFile,
	ViewStateResult,
	WorkspaceLeaf,
} from 'obsidian';
import { Paragraph, parseChapter } from './chapter';
import type WikiWithSrcPlugin from './main';
import { SearchBar } from './searchBar';
import {
	originalPath,
	parseSourceRef,
	SourceRef,
	translationPath,
} from './sourceRef';

export const SOURCE_VIEW_TYPE = 'wiki-with-src';

/** Side panel with the Czech text of a chapter, scrolled to the cited paragraph. */
export class SourceView extends ItemView {
	navigation = false;
	icon = 'book-open-text';
	private ref: SourceRef | null = null;
	private content: Component | null = null;
	/** The "cited in" element of each paragraph, by its link, e.g. `GA115C02#^p015`. */
	private citations = new Map<string, HTMLDetailsElement>();

	constructor(
		leaf: WorkspaceLeaf,
		private plugin: WikiWithSrcPlugin,
	) {
		super(leaf);
	}

	getViewType() {
		return SOURCE_VIEW_TYPE;
	}

	getDisplayText() {
		return 'Zdroj';
	}

	getState() {
		return { ...this.ref };
	}

	async setState(state: Partial<SourceRef>, result: ViewStateResult) {
		await super.setState(state, result);
		if (state.chapter && state.anchor) {
			this.ref = {
				chapter: state.chapter,
				anchor: state.anchor,
				quote: state.quote,
			};
			await this.render(this.ref);
		}
	}

	protected async onOpen() {
		this.contentEl.addClass('wiki-with-src-view');
		this.contentEl.createDiv({
			cls: 'pane-empty',
			text: 'Klikni ve wiki na odkaz na zdroj.',
		});
		this.registerDomEvent(this.contentEl, 'click', (evt) =>
			this.onClick(evt),
		);
		this.registerEvent(
			this.app.metadataCache.on('resolved', () => this.updateCitations()),
		);
	}

	private async render(ref: SourceRef) {
		const { settings } = this.plugin;
		const path = translationPath(settings, ref.chapter);
		const [original, translation] = await Promise.all([
			this.read(originalPath(settings, ref.chapter)),
			this.read(path),
		]);
		const content = new Component();
		const chapterEl = createDiv({ cls: 'wiki-with-src-chapter' });
		const citations = new Map<string, HTMLDetailsElement>();
		const paragraphs =
			original === null ? [] : parseChapter(original, translation);
		if (original === null) {
			chapterEl.createDiv({
				cls: 'pane-empty',
				text: `Kapitola ${ref.chapter} neexistuje.`,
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
					el.toggleClass('is-cited', paragraph.anchor === ref.anchor);
					const rendered = this.renderSentences(
						paragraph,
						el,
						path,
						content,
					);
					if (paragraph.anchor) {
						citations.set(
							`${ref.chapter}#^${paragraph.anchor}`,
							el.createEl('details'),
						);
					}
					return rendered;
				}),
			);
		}
		// Another link was clicked in the meantime.
		if (this.ref !== ref) return;

		if (this.content) this.removeChild(this.content);
		this.content = this.addChild(content);
		this.citations = citations;
		this.updateCitations();
		this.contentEl.empty();
		const header = this.renderHeader(ref);
		this.contentEl.append(chapterEl);

		const sentenceEls = chapterEl.findAll('.wiki-with-src-sentence');
		const searchBar = new SearchBar(
			header,
			paragraphs.flatMap(({ sentences }) => sentences),
			sentenceEls,
			sentenceEls.findIndex((el) => el.closest('.is-cited')),
		);
		if (ref.quote) searchBar.searchQuote(ref.quote);
		this.scrollToCited();
	}

	/** Scrolls to the quoted sentence, or to the cited paragraph. */
	scrollToCited() {
		const sentence = this.contentEl.querySelector('.is-current');
		if (sentence) {
			sentence.scrollIntoView({ block: 'center' });
		} else {
			this.contentEl.querySelector('.is-cited')?.scrollIntoView();
		}
	}

	private async read(path: string) {
		const file = this.app.vault.getFileByPath(path);
		return file && (await this.app.vault.cachedRead(file));
	}

	private renderHeader(ref: SourceRef) {
		const header = this.contentEl.createDiv({
			cls: 'wiki-with-src-header',
		});
		header.createSpan({ text: ref.chapter });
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

	private onClick(evt: MouseEvent) {
		const target = evt.target as HTMLElement;
		const href = target
			.closest('a.internal-link')
			?.getAttribute('data-href');
		if (href) {
			evt.preventDefault();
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
