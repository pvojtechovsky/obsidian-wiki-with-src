import { ViewStateResult } from 'obsidian';
import { ChapterView } from './chapterView';
import { SourceRef } from './sourceRef';

export const SOURCE_VIEW_TYPE = 'wiki-with-src';

/** Side panel with the Czech text of a chapter, scrolled to the cited paragraph. */
export class SourceView extends ChapterView {
	icon = 'book-open-text';
	private ref: SourceRef | null = null;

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
			const ref = {
				chapter: state.chapter,
				anchor: state.anchor,
				quote: state.quote,
			};
			this.ref = ref;
			const rendered = await this.renderChapter(
				ref.chapter,
				(el) => el.createSpan({ text: ref.chapter }),
				ref.anchor,
			);
			if (!rendered) return;
			if (ref.quote) rendered.searchBar.searchQuote(ref.quote);
			this.scrollToCited();
		}
	}

	protected renderEmpty() {
		this.contentEl.createDiv({
			cls: 'pane-empty',
			text: 'Klikni ve wiki na odkaz na zdroj.',
		});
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
}
