import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findMatches } from './search';

const SENTENCES = [
	{ text: 'Duše žije v těle.', original: 'Die Seele lebt im Leibe.' },
	{ text: 'Duch je věčný.', original: 'Der Geist ist ewig.' },
];

test('ignores case and accents', () => {
	assert.deepEqual(findMatches(SENTENCES, 'DUSE'), [
		{ sentences: [0], inOriginal: false },
	]);
});

test('finds the German original', () => {
	assert.deepEqual(findMatches(SENTENCES, 'geist'), [
		{ sentences: [1], inOriginal: true },
	]);
});

test('… stands for omitted text, also across sentences', () => {
	assert.deepEqual(findMatches(SENTENCES, 'v těle … věčný'), [
		{ sentences: [0, 1], inOriginal: false },
	]);
});

test('a single word is not found across word boundaries', () => {
	assert.deepEqual(findMatches(SENTENCES, 'tele'), [
		{ sentences: [0], inOriginal: false },
	]);
	assert.deepEqual(findMatches(SENTENCES, 'ejev'), []);
});
