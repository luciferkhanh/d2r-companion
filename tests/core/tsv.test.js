const path = require('path');
const { parseTsv, readTsv } = require('../../src/core/tsv');

describe('parseTsv', () => {
  it('maps header columns to values', () => {
    expect(parseTsv('a\tb\n1\t2\n')).toEqual([{ a: '1', b: '2' }]);
  });
  it('skips blank lines and Expansion separator rows', () => {
    expect(parseTsv('a\tb\n1\t2\n\nExpansion\n3\t4\n')).toEqual([{ a: '1', b: '2' }, { a: '3', b: '4' }]);
  });
  it('accepts CRLF', () => {
    expect(parseTsv('a\tb\r\n1\t2\r\n')).toEqual([{ a: '1', b: '2' }]);
  });
  it('fills missing trailing columns with empty string', () => {
    expect(parseTsv('a\tb\tc\n1\n')).toEqual([{ a: '1', b: '', c: '' }]);
  });
});

describe('readTsv', () => {
  it('reads a file from disk', () => {
    const rows = readTsv(path.join(__dirname, '../fixtures/tsv/sample.txt'));
    expect(rows).toEqual([{ name: 'Foo', code: 'f1', level: '5' }, { name: 'Bar', code: 'b1', level: '' }]);
  });
});
