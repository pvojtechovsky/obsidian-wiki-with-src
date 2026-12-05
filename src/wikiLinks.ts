import { Prec, RangeSetBuilder } from '@codemirror/state';
import {
	Decoration,
	DecorationSet,
	EditorView,
	ViewPlugin,
	ViewUpdate,
	WidgetType,
} from '@codemirror/view';
import {
	editorInfoField,
	editorLivePreviewField,
	MarkdownPostProcessor,
	setTooltip,
} from 'obsidian';
import type WikiWithSrcPlugin from './main';
import { parseQuote, parseSourceRef, SourceRef } from './sourceRef';

/** Turns a link to a source into a short mark that opens the source panel. */
function setupMark(
	el: HTMLElement,
	ref: SourceRef,
	plugin: WikiWithSrcPlugin,
) {
	el.setText(ref.anchor);
	el.addClass('wiki-with-src-mark');
	setTooltip(el, `${ref.chapter}#^${ref.anchor}`);
	el.addEventListener('click', (evt) => {
		evt.preventDefault();
		evt.stopPropagation();
		void plugin.openSource(ref, evt);
	});
}

/** Short marks in the reading view. */
export function sourceLinkPostProcessor(
	plugin: WikiWithSrcPlugin,
): MarkdownPostProcessor {
	return (el, ctx) => {
		if (!plugin.isWikiNote(ctx.sourcePath)) return;
		for (const link of el.findAll('a.internal-link')) {
			const ref = parseSourceRef(link.getAttribute('data-href') ?? '');
			if (!ref) continue;
			const rest = activeDocument.createRange();
			rest.selectNodeContents(link.parentElement!);
			rest.setStartAfter(link);
			ref.quote = parseQuote(rest.toString());
			setupMark(link, ref, plugin);
		}
	};
}

class SourceMarkWidget extends WidgetType {
	constructor(
		private ref: SourceRef,
		private plugin: WikiWithSrcPlugin,
	) {
		super();
	}

	eq(other: SourceMarkWidget) {
		return (
			this.ref.chapter === other.ref.chapter &&
			this.ref.anchor === other.ref.anchor &&
			this.ref.quote === other.ref.quote
		);
	}

	toDOM() {
		const el = createEl('a', { cls: 'internal-link' });
		setupMark(el, this.ref, this.plugin);
		// Keeps the cursor in place; moving it here would reveal the full link.
		el.addEventListener('mousedown', (evt) => evt.preventDefault());
		return el;
	}
}

/** Short marks in Live Preview; the link under the cursor stays editable. */
export function sourceLinkEditorExtension(plugin: WikiWithSrcPlugin) {
	const build = (view: EditorView): DecorationSet => {
		const builder = new RangeSetBuilder<Decoration>();
		const { state } = view;
		const path = state.field(editorInfoField).file?.path;
		if (
			!state.field(editorLivePreviewField) ||
			!path ||
			!plugin.isWikiNote(path)
		) {
			return builder.finish();
		}
		for (const { from, to } of view.visibleRanges) {
			const text = state.sliceDoc(from, to);
			for (const match of text.matchAll(/\[\[([^\]|]+)\]\]/g)) {
				const ref = parseSourceRef(match[1]!);
				const start = from + match.index;
				const end = start + match[0].length;
				const isEdited = state.selection.ranges.some(
					(range) => range.from <= end && range.to >= start,
				);
				if (ref && !isEdited) {
					ref.quote = parseQuote(
						state.sliceDoc(end, state.doc.lineAt(end).to),
					);
					builder.add(
						start,
						end,
						Decoration.replace({
							widget: new SourceMarkWidget(ref, plugin),
						}),
					);
				}
			}
		}
		return builder.finish();
	};

	return Prec.highest(
		ViewPlugin.fromClass(
			class {
				decorations: DecorationSet;

				constructor(view: EditorView) {
					this.decorations = build(view);
				}

				update(update: ViewUpdate) {
					if (
						update.docChanged ||
						update.viewportChanged ||
						update.selectionSet ||
						update.startState.field(editorLivePreviewField) !==
							update.state.field(editorLivePreviewField)
					) {
						this.decorations = build(update.view);
					}
				}
			},
			{ decorations: (value) => value.decorations },
		),
	);
}
