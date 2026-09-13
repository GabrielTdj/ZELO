'use strict';

const fontCss = `
@font-face {
  font-family: 'Zelo Test Font';
  font-style: normal;
  font-weight: 100 900;
  src: url(zelo-test-font.woff2) format('woff2');
}
`;

// next/font indexes this object by its generated Google Fonts URL. Tests need
// deterministic local bytes for every requested family, without network I/O.
module.exports = new Proxy({}, {
  get(_target, property) {
    return typeof property === 'string' ? fontCss : undefined;
  },
});
