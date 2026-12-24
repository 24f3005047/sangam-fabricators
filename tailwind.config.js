// Used only to rebuild assets/css/tailwind.css (see README)
module.exports = {
  content: ['./index.html', './404.html', './privacy.html', './assets/js/luxury.js'],
  future: {
    // Hover styles only apply with a real mouse, so they don't stick after a tap
    hoverOnlyWhenSupported: true
  },
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        serif: ['"Cinzel"', 'serif'],
        display: ['"Cinzel"', 'serif'],
        editorial: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        mono: ['"Space Grotesk"', 'monospace']
      }
    }
  }
};
