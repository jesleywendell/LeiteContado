// jsdom has no layout, so it does not implement scrolling. Recent browsers return a
// Promise from it, and an effect that hands that to React crashes the screen: the
// stubs do the same, so the tests see it too.
if (typeof window !== 'undefined') {
  const scroll = (): Promise<void> => Promise.resolve();
  Object.assign(window, { scrollTo: scroll });
  Object.assign(Element.prototype, { scrollIntoView: scroll });
}
