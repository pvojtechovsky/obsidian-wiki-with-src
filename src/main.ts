import { Keymap, Plugin } from 'obsidian';
import {
	DEFAULT_SETTINGS,
	WikiWithSrcSettings,
	WikiWithSrcSettingTab,
} from './settings';
import { originalPath, SourceRef } from './sourceRef';
import { SOURCE_VIEW_TYPE, SourceView } from './sourceView';
import { sourceLinkEditorExtension, sourceLinkPostProcessor } from './wikiLinks';

export default class WikiWithSrcPlugin extends Plugin {
	settings!: WikiWithSrcSettings;

	async onload() {
		this.settings = Object.assign(
			{},
			DEFAULT_SETTINGS,
			(await this.loadData()) as Partial<WikiWithSrcSettings>,
		);
		this.addSettingTab(new WikiWithSrcSettingTab(this.app, this));
		this.registerView(
			SOURCE_VIEW_TYPE,
			(leaf) => new SourceView(leaf, this),
		);
		this.registerMarkdownPostProcessor(sourceLinkPostProcessor(this));
		this.registerEditorExtension(sourceLinkEditorExtension(this));
	}

	isWikiNote(path: string) {
		return path.startsWith(`${this.settings.wikiFolder}/`);
	}

	/** Shows the source in the side panel; with Ctrl/Cmd opens the German file. */
	async openSource(ref: SourceRef, evt: MouseEvent) {
		const { workspace } = this.app;
		const newLeaf = Keymap.isModEvent(evt);
		if (newLeaf) {
			const path = originalPath(this.settings, ref.chapter);
			await workspace.openLinkText(`${path}#^${ref.anchor}`, '', newLeaf);
		} else {
			const leaf = await workspace.ensureSideLeaf(
				SOURCE_VIEW_TYPE,
				'right',
				{ active: false, state: ref },
			);
			// The panel could not scroll while it was hidden.
			if (leaf.view instanceof SourceView) leaf.view.scrollToCited();
		}
	}
}
