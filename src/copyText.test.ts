import assert from 'node:assert/strict';
import { test } from 'node:test';
import { joinParagraphs } from './copyText';

const sentence = (text: string) => ({ text, ownLine: false });
const line = (text: string) => ({ text, ownLine: true });

test('joins sentences with a space and paragraphs with a blank line', () => {
	assert.equal(
		joinParagraphs([
			[sentence('Erster Satz.'), sentence(' Zweiter\nSatz. ')],
			[sentence('Dritter Satz.')],
		]),
		'Erster Satz. Zweiter Satz.\n\nDritter Satz.',
	);
});

test('keeps headings and list items on their own line', () => {
	assert.equal(
		joinParagraphs([
			[line('Titel'), sentence('Eins.'), sentence('Zwei.'), line('Punkt')],
		]),
		'Titel\nEins. Zwei.\nPunkt',
	);
});

test('leaves out sentences and paragraphs without text', () => {
	assert.equal(
		joinParagraphs([[sentence('Eins.'), sentence('')], [sentence(' ')]]),
		'Eins.',
	);
});
