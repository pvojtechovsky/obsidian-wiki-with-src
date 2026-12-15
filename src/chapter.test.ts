import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseChapter } from './chapter';

const ORIGINAL = `---
date: 1909-10-25
---
# Anthroposophie II
Vorgestern haben wir.
Wir haben sie nicht bunt durcheinander geworfen.[^1] ^p001

Wir begannen mit dem Lebenssinn. ^p002
`;

const TRANSLATION = `---
date: 1909-10-25
---
# Anthroposophie II
Předevčírem jsme.
Nenaházeli jsme je pestře přes sebe.[^1] ^p001

Začali jsme životním smyslem. ^p002
`;

test('pairs line N of the translation with line N of the original', () => {
	const [first, second] = parseChapter(ORIGINAL, TRANSLATION);
	assert.equal(first!.anchor, 'p001');
	assert.deepEqual(first!.sentences, [
		{ text: '# Anthroposophie II', original: '# Anthroposophie II' },
		{ text: 'Předevčírem jsme.', original: 'Vorgestern haben wir.' },
		{
			text: 'Nenaházeli jsme je pestře přes sebe.<sup>1</sup>',
			original: 'Wir haben sie nicht bunt durcheinander geworfen.<sup>1</sup>',
		},
	]);
	assert.equal(second!.anchor, 'p002');
});

test('shows the original alone when there is no translation', () => {
	const paragraphs = parseChapter(ORIGINAL, null);
	assert.equal(paragraphs.length, 2);
	assert.deepEqual(paragraphs[1]!.sentences, [
		{ text: 'Wir begannen mit dem Lebenssinn.' },
	]);
});

test('a blank line ends a paragraph without an anchor', () => {
	const paragraphs = parseChapter('Titel\n\nText ^p001\n', null);
	assert.deepEqual(
		paragraphs.map(({ anchor }) => anchor),
		[undefined, 'p001'],
	);
});
