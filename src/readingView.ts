import {
	App,
	debounce,
	Keymap,
	Menu,
	setIcon,
	setTooltip,
	ViewStateResult,
} from 'obsidian';
import { Book, listBooks, readBook } from './books';
import { ChapterView } from './chapterView';
import { bookFolder, parseChapterLink } from './sourceRef';

export const READING_VIEW_TYPE = 'wiki-with-src-reading';

const POSITION_KEY = 'wiki-with-src-reading';

/** Where the reading stopped. The contents of a book has the id of the book. */
export interface ReadingPosition {
	chapter: string;
	/** The first paragraph in view. */
	anchor?: string;
}

export function loadReadingPosition(app: App) {
	return app.loadLocalStorage(POSITION_KEY) as ReadingPosition | null;
}

/** Side panel for reading a book chapter by chapter; remembers the position. */
export class ReadingView extends ChapterView {
	icon = 'book-open';
	private position: ReadingPosition | null = null;
	private chapterEl: HTMLElement | null = null;
	/** The position could not be scrolled to while the panel was hidden. */
	private scrollPending = false;

	getViewType() {
		return READING_VIEW_TYPE;
	}

	getDisplayText() {
		return 'Čtení';
	}

	getState() {
		return { ...this.position };
	}

	async setState(state: Partial<ReadingPosition>, result: ViewStateResult) {
		await super.setState(state, result);
		if (state.chapter) {
			await this.show({ chapter: state.chapter, anchor: state.anchor });
		}
	}

	protected async onOpen() {
		await super.onOpen();
		this.registerDomEvent(
			this.contentEl,
			'scroll',
			debounce(() => this.savePosition(), 300, true),
			{ capture: true },
		);
	}

	onResize() {
		if (this.scrollPending) this.scrollToPosition();
	}

	protected renderEmpty() {
		const header = this.contentEl.createDiv({
			cls: 'wiki-with-src-header',
		});
		this.renderBookButton(
			header.createDiv({ cls: 'wiki-with-src-title' }),
			null,
		);
		this.contentEl.createDiv({
			cls: 'pane-empty',
			text: 'Vyber knihu.',
		});
	}

	/** Shows a chapter, or the contents of a book, at the paragraph `anchor`. */
	async show(position: ReadingPosition) {
		this.position = position;
		this.save();
		const book = await readBook(
			this.app,
			this.plugin.settings,
			bookFolder(position.chapter),
		);
		const rendered = await this.renderChapter(position.chapter, (el) =>
			this.renderNavigation(el, book, position.chapter),
		);
		if (!rendered) return;
		this.chapterEl = rendered.chapterEl;
		this.scrollToPosition();
	}

	private scrollToPosition() {
		const { chapterEl, position } = this;
		if (!chapterEl || !position) return;
		// A hidden panel cannot scroll; onResize tries again when it is shown.
		this.scrollPending = chapterEl.clientHeight === 0;
		if (this.scrollPending) return;
		const paragraph = position.anchor
			? chapterEl.querySelector(`[data-anchor="${position.anchor}"]`)
			: null;
		if (paragraph) {
			paragraph.scrollIntoView({ block: 'start' });
		} else {
			chapterEl.scrollTop = 0;
		}
	}

	/** Remembers the first paragraph in view. */
	private savePosition() {
		const { chapterEl, position } = this;
		if (!chapterEl || !position || this.scrollPending) return;
		const top = chapterEl.getBoundingClientRect().top;
		const paragraph = chapterEl
			.findAll('[data-anchor]')
			.find((el) => el.getBoundingClientRect().bottom > top);
		const anchor =
			chapterEl.scrollTop > 0
				? (paragraph?.getAttribute('data-anchor') ?? undefined)
				: undefined;
		if (anchor === position.anchor) return;
		this.position = { chapter: position.chapter, anchor };
		this.save();
	}

	private save() {
		this.app.saveLocalStorage(POSITION_KEY, this.position);
		this.app.workspace.requestSaveLayout();
	}

	/** Book, chapter, previous and next chapter. */
	private renderNavigation(el: HTMLElement, book: Book, chapter: string) {
		this.renderBookButton(el, book);
		// The contents of the book comes first, before the chapters.
		const sequence = [
			{ id: book.id, label: '', title: 'Obsah' },
			...book.chapters,
		];
		const index = sequence.findIndex(({ id }) => id === chapter);
		const current = sequence[index];

		const chapterButton = el.createEl('button', {
			cls: 'wiki-with-src-chapter-button',
			text: current
				? `${current.label} ${current.title}`.trim()
				: chapter,
		});
		setTooltip(chapterButton, 'Vybrat kapitolu');
		chapterButton.addEventListener('click', (evt) => {
			const menu = new Menu();
			for (const { id, label, title } of sequence) {
				menu.addItem((item) =>
					item
						.setTitle(`${label} ${title}`.trim())
						.setChecked(id === chapter)
						.onClick(() => void this.show({ chapter: id })),
				);
			}
			menu.showAtMouseEvent(evt);
		});

		const step = (icon: string, tooltip: string, offset: number) => {
			const target = index < 0 ? undefined : sequence[index + offset];
			const button = el.createEl('button', {
				cls: 'clickable-icon',
			});
			setIcon(button, icon);
			setTooltip(button, tooltip);
			button.disabled = !target;
			button.addEventListener('click', () => {
				if (target) void this.show({ chapter: target.id });
			});
		};
		step('chevron-left', 'Předchozí kapitola', -1);
		step('chevron-right', 'Další kapitola', 1);
	}

	private renderBookButton(el: HTMLElement, book: Book | null) {
		const button = el.createEl('button', {
			cls: 'wiki-with-src-book-button',
			text: book?.id ?? 'Kniha',
		});
		setTooltip(button, book ? `${book.title}\nVybrat knihu` : 'Vybrat knihu');
		button.addEventListener('click', (evt) => {
			void listBooks(this.app, this.plugin.settings).then((books) => {
				const menu = new Menu();
				for (const { id, title, translated } of books) {
					menu.addItem((item) =>
						item
							.setTitle(
								`${id} ${title}${translated ? '' : ' (jen DE)'}`,
							)
							.setChecked(id === book?.id)
							.onClick(() => void this.show({ chapter: id })),
					);
				}
				menu.showAtMouseEvent(evt);
			});
		});
	}

	/** Links of the contents open the chapter in this panel. */
	protected openLink(href: string, evt: MouseEvent) {
		const chapter = parseChapterLink(href);
		if (!chapter || Keymap.isModEvent(evt)) return false;
		void this.show({ chapter });
		return true;
	}
}
