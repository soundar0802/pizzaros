/* Opening hours table, read live from the same store details as the Info page on /order-now.
   If the hours cannot be loaded, the section stays hidden. */
window.includesReady.then(function () {
    'use strict';

    /* the store the hours come from */
    var SITE = 'pizzarrosonline.com';

    /* the time on the end skips the server's 30 second cache, so a change shows on the next refresh */
    var URL = 'https://' + SITE + '/api/consumer/store?app_name=CUSTOMER&host=' + SITE + '&date=' + Date.now();
    var DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

    var section = document.querySelector('.hours');
    if (!section) { return; }

    /* { MON: ['MON 12:00 - 22:00'], ... } -> for each day, a list of [open, close] */
    function readWeek(week) {
        if (!week || !/\d:\d|closed/i.test(JSON.stringify(week))) { return null; }
        return DAYS.map(function (day) {
            return [].concat(week[day.slice(0, 3).toUpperCase()] || []).map(function (s) {
                return (String(s).match(/\d{1,2}:\d{2}/g) || []).slice(0, 2);
            }).filter(function (t) { return t.length === 2; });
        });
    }

    /* 22:00 -> 10:00 PM, 00:00 -> 12:00 AM */
    function clock(t) {
        var h = Number(t.split(':')[0]) % 24;
        return (h % 12 || 12) + ':' + t.split(':')[1] + (h < 12 ? ' AM' : ' PM');
    }

    function cell(times) {
        var td = document.createElement('td');
        if (!times.length) { td.textContent = 'Closed'; }
        times.forEach(function (t) {
            var line = document.createElement('span');
            var from = document.createElement('i');
            var to = document.createElement('i');
            from.textContent = clock(t[0]) + ' -';
            to.textContent = clock(t[1]);
            line.append(from, ' ', to);
            td.appendChild(line);
        });
        return td;
    }

    /* the same hours for search engines */
    function schema(week) {
        var tag = document.getElementById('schema');
        if (!tag) { return; }
        var data = JSON.parse(tag.textContent);
        data.openingHours = [];
        week.forEach(function (times, i) {
            times.forEach(function (t) { data.openingHours.push(DAYS[i].slice(0, 2) + ' ' + t.join('-')); });
        });
        tag.textContent = JSON.stringify(data);
    }

    var stop = window.AbortController ? new AbortController() : null;
    var timer = setTimeout(function () { if (stop) { stop.abort(); } }, 10000);

    fetch(URL, { headers: { store: SITE }, signal: stop ? stop.signal : undefined }).then(function (res) {
        if (!res.ok) { throw new Error(res.status); }
        return res.json();
    }).then(function (store) {
        var all = store.opening_hours.advanced || store.opening_hours.gpin;
        var pickup = readWeek(all.Collection);
        var delivery = readWeek(all.Delivery);
        if (!pickup && !delivery) { throw new Error('no hours in the store details'); }
        var body = section.querySelector('tbody');
        DAYS.forEach(function (day, i) {
            var tr = document.createElement('tr');
            var th = document.createElement('th');
            th.scope = 'row';
            /* phones show Mon, Tue... so every time fits on one line */
            var rest = document.createElement('span');
            rest.textContent = day.slice(3);
            th.append(day.slice(0, 3), rest);
            tr.append(th, cell((pickup || delivery)[i]), cell((delivery || pickup)[i]));
            body.appendChild(tr);
        });
        schema(pickup || delivery);
        section.hidden = false;
        window.dispatchEvent(new Event('hours'));
    }).catch(function (err) {
        console.warn('Opening hours not loaded:', err);
    }).then(function () { clearTimeout(timer); });
});
