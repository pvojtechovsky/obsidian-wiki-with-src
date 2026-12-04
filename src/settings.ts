import { PluginSettingTab, SettingDefinitionItem } from 'obsidian';

export interface WikiWithSrcSettings {
	wikiFolder: string;
	originalFolder: string;
	translationFolder: string;
}

export const DEFAULT_SETTINGS: WikiWithSrcSettings = {
	wikiFolder: 'prj_wiki/wiki',
	originalFolder: 'src',
	translationFolder: 'src_cz_ai',
};

/** Obsidian renders the definitions and saves the values to `plugin.settings`. */
export class WikiWithSrcSettingTab extends PluginSettingTab {
	getSettingDefinitions(): SettingDefinitionItem<
		keyof WikiWithSrcSettings
	>[] {
		return [
			{
				name: 'Složka wiki',
				desc: 'V poznámkách této složky plugin zkracuje odkazy na zdroje a hledá citace.',
				control: { type: 'folder', key: 'wikiFolder' },
			},
			{
				name: 'Složka s originálem',
				desc: 'Německé kapitoly, např. GA 115/GA115C02.md.',
				control: { type: 'folder', key: 'originalFolder' },
			},
			{
				name: 'Složka s překladem',
				desc: 'České kapitoly, např. GA 115/GA115C02_cz.md.',
				control: { type: 'folder', key: 'translationFolder' },
			},
		];
	}
}
