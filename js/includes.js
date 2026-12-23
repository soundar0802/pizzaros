/* Puts includes/header.html and includes/footer.html into the page.
   Needs a web server (Live Server or the live site): browsers block this on a double-clicked file. */
window.includesReady = Promise.all(Array.prototype.map.call(document.querySelectorAll('[data-include]'), function (slot) {
    return fetch(slot.getAttribute('data-include')).then(function (res) {
        if (!res.ok) { throw new Error(res.status + ' ' + res.url); }
        return res.text();
    }).then(function (html) {
        slot.outerHTML = html;
    }).catch(function (err) {
        console.error('Include not loaded:', err);
    });
}));
