import assert from 'node:assert/strict';
import { test } from 'node:test';
import { chapterLabel, parseBookContents } from './bookContents';

// Shortened from src_cz_ai/GA 9/GA 9_cz.md.
const GA9 = `---
author: Rudolf Steiner
GA: "9"
---
# Teosofie ⟨Theosophie⟩
Tento základní spis… ^p001

[[GA9A01_cz|K novému vydání tohoto spisu (1922)]] ^p002

1. [[GA9C01_cz|Podstata ⟨Wesen⟩ člověka]] %%? „Wesen“: podstata, nebo bytost%% ^p007
- [[GA9C01_1_cz|Tělesná bytost ⟨Wesenheit⟩ člověka]] ^p008
2. [[GA9C02_cz|Znovuvtělení ducha a osud (reinkarnace a karma)]] ^p012
`;

test('reads the title and the chapters in order, without glosses', () => {
	assert.deepEqual(parseBookContents(GA9), {
		title: 'Teosofie',
		chapters: [
			{
				id: 'GA9A01',
				label: 'A1',
				title: 'K novému vydání tohoto spisu (1922)',
			},
			{ id: 'GA9C01', label: '1', title: 'Podstata člověka' },
			{ id: 'GA9C01_1', label: '1.1', title: 'Tělesná bytost člověka' },
			{
				id: 'GA9C02',
				label: '2',
				title: 'Znovuvtělení ducha a osud (reinkarnace a karma)',
			},
		],
	});
});

test('reads the German contents, whose links have no _cz', () => {
	const { chapters } = parseBookContents(
		'# Theosophie\n[[GA9A02|Vorrede Zur Neunten Auflage]] ^p003\n',
	);
	assert.deepEqual(chapters, [
		{ id: 'GA9A02', label: 'A2', title: 'Vorrede Zur Neunten Auflage' },
	]);
});

test('has no title when the contents has no heading', () => {
	assert.equal(parseBookContents('').title, undefined);
});

test('labels chapters, subchapters and prefaces', () => {
	assert.equal(chapterLabel('GA115C12'), '12');
	assert.equal(chapterLabel('GA9C03_6'), '3.6');
	assert.equal(chapterLabel('GA10A03'), 'A3');
	assert.equal(chapterLabel('GA 9'), 'GA 9');
});
