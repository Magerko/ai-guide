// I open every <details> that contains the link target: old browsers do not do it themselves,
// and a repeated click on the same link fires no hashchange.
(function () {
  function reveal(id) {
    if (!id) return;
    var el;
    try { el = document.getElementById(decodeURIComponent(id)); } catch (e) { return; }
    if (!el) return;
    var opened = false;
    for (var d = el.closest('details'); d; d = d.parentElement && d.parentElement.closest('details')) {
      if (!d.open) { d.open = true; opened = true; }
    }
    // The block was collapsed when the browser tried to scroll, so I scroll once it has a size.
    if (opened) el.scrollIntoView();
  }
  function fromHash() { reveal(location.hash.slice(1)); }
  document.addEventListener('DOMContentLoaded', fromHash);
  window.addEventListener('hashchange', fromHash);
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href*="#"]');
    if (!a || a.origin !== location.origin || a.pathname !== location.pathname) return;
    reveal(a.hash.slice(1));
  });
})();
