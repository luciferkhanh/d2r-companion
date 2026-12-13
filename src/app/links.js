'use strict';
// External links the app may open in the user's browser: Icy Veins build pages and the author's Ko-fi page.
const ALLOWED = [/^https:\/\/(www\.)?icy-veins\.com\//, /^https:\/\/(www\.)?ko-fi\.com\/[A-Za-z0-9_]+\/?$/];

function isAllowedLink(url) {
  return typeof url === 'string' && ALLOWED.some((re) => re.test(url));
}

module.exports = { isAllowedLink };
