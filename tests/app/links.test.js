const { isAllowedLink } = require('../../src/app/links');

describe('isAllowedLink', () => {
  it('opens Icy Veins pages and the Ko-fi page', () => {
    expect(isAllowedLink('https://www.icy-veins.com/d2/some-build')).toBe(true);
    expect(isAllowedLink('https://ko-fi.com/luciferkhanh')).toBe(true);
  });
  it('refuses anything else', () => {
    expect(isAllowedLink('http://ko-fi.com/luciferkhanh')).toBe(false);
    expect(isAllowedLink('https://ko-fi.com.evil.example/x')).toBe(false);
    expect(isAllowedLink('https://ko-fi.com/luciferkhanh/../../x')).toBe(false);
    expect(isAllowedLink('file:///C:/Windows')).toBe(false);
    expect(isAllowedLink(null)).toBe(false);
  });
});
