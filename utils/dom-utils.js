window.DOMUtils = {
  create(tag, className = '', attributes = {}, innerHTML = '') {
    const el = document.createElement(tag);
    if (className) el.className = className;
    for (const [key, value] of Object.entries(attributes)) {
      el.setAttribute(key, value);
    }
    if (innerHTML) el.innerHTML = innerHTML;
    return el;
  },
  
  remove(selectorOrNode) {
    let el = typeof selectorOrNode === 'string' ? document.querySelector(selectorOrNode) : selectorOrNode;
    if (el && el.parentNode) {
      el.parentNode.removeChild(el);
    }
  },

  waitFor(selector, timeout = 10000) {
    return new Promise((resolve) => {
      const el = document.querySelector(selector);
      if (el) return resolve(el);

      const observer = new MutationObserver((mutations, obs) => {
        const el = document.querySelector(selector);
        if (el) {
          obs.disconnect();
          resolve(el);
        }
      });

      observer.observe(document.body || document.documentElement, {
        childList: true,
        subtree: true
      });

      if (timeout > 0) {
        setTimeout(() => {
          observer.disconnect();
          resolve(null);
        }, timeout);
      }
    });
  }
};
