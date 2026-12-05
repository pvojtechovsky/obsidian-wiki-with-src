import { SearchComponent } from 'obsidian';
import { Sentence } from './chapter';
import { findMatches, Match } from './search';

/** Search field of the source panel; highlights the sentences with the found text. */
export class SearchBar {
	private field: SearchComponent;
	private countEl: HTMLElement;
	private matches: Match[] = [];
	private current = 0;

	/**
	 * @param sentenceEls The elements of the sentences, in the same order.
	 * @param start Index of the sentence to search from.
	 */
	constructor(
		parentEl: HTMLElement,
		private sentences: Sentence[],
		private sentenceEls: HTMLElement[],
		private start: number,
	) {
		const el = parentEl.createDiv({ cls: 'wiki-with-src-search' });
		this.field = new SearchComponent(el)
			.setPlaceholder('Hledat česky i německy')
			.onChange((query) => this.search(query));
		this.field.inputEl.addEventListener('keydown', (evt) => {
			if (evt.key === 'Enter' && this.matches.length > 0) {
				this.show(this.current + (evt.shiftKey ? -1 : 1));
			}
		});
		this.countEl = el.createSpan();
	}

	/** Searches for a quote from the wiki; does nothing if it is not in the chapter. */
	searchQuote(quote: string) {
		if (findMatches(this.sentences, quote).length === 0) return;
		this.field.setValue(quote);
		this.search(quote);
	}

	private search(query: string) {
		this.matches = findMatches(this.sentences, query);
		for (const el of this.sentenceEls) {
			el.removeClasses(['is-found', 'is-found-original', 'is-current']);
		}
		for (const { sentences, inOriginal } of this.matches) {
			for (const i of sentences) {
				this.sentenceEls[i]?.addClass('is-found');
				if (inOriginal)
					this.sentenceEls[i]?.addClass('is-found-original');
			}
		}
		this.countEl.setText(query.trim() ? '0/0' : '');
		if (this.matches.length > 0) {
			const next = this.matches.findIndex(
				({ sentences }) => sentences[0]! >= this.start,
			);
			this.show(Math.max(next, 0));
		}
	}

	private show(index: number) {
		const count = this.matches.length;
		this.current = (index + count) % count;
		this.countEl.setText(`${this.current + 1}/${count}`);
		const { sentences } = this.matches[this.current]!;
		this.sentenceEls.forEach((el, i) =>
			el.toggleClass('is-current', sentences.includes(i)),
		);
		this.sentenceEls[sentences[0]!]?.scrollIntoView({ block: 'center' });
	}
}
