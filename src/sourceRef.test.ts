import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
	bookFolder,
	originalPath,
	parseChapterLink,
	parseQuote,
	parseSourceRef,
	translationPath,
} from './sourceRef';

test('parses a link to a paragraph, also of the translation', () => {
	const ref = { chapter: 'GA115C02', anchor: 'p015' };
	assert.deepEqual(parseSourceRef('GA115C02#^p015'), ref);
	assert.deepEqual(parseSourceRef('GA115C02_cz#^p015'), ref);
	assert.deepEqual(parseSourceRef('GA9C01_4#^p040'), {
		chapter: 'GA9C01_4',
		anchor: 'p040',
	});
});

test('a link without an anchor is a chapter, not a paragraph', () => {
	assert.equal(parseSourceRef('GA115C02'), null);
	assert.equal(parseChapterLink('GA115C02'), 'GA115C02');
	assert.equal(parseChapterLink('GA9C01_1_cz'), 'GA9C01_1');
	assert.equal(parseChapterLink('GA115C02#^p015'), null);
	assert.equal(parseChapterLink('Duše'), null);
});

test('finds the quote after a link, also after a note', () => {
	assert.equal(parseQuote(' „Er ist von Lebenskraft“ dále'), 'Er ist von Lebenskraft');
	assert.equal(parseQuote(' (pozn. 3) „um dem …“'), 'um dem …');
	assert.equal(parseQuote(' a pak „citát“'), undefined);
});

const settings = {
	wikiFolder: 'prj_wiki/wiki',
	originalFolder: 'src',
	translationFolder: 'src_cz_ai',
};

test('the contents of a book is in the folder of the book', () => {
	assert.equal(bookFolder('GA115C02'), 'GA 115');
	assert.equal(bookFolder('GA 115'), 'GA 115');
	assert.equal(
		originalPath(settings, 'GA 115'),
		'src/GA 115/GA 115.md',
	);
	assert.equal(
		translationPath(settings, 'GA9C01_1'),
		'src_cz_ai/GA 9/GA9C01_1_cz.md',
	);
});
