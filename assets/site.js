(function () {
  const root = document.documentElement;

  /* Light / dark switch. The saved choice is applied in each page's <head>. */
  const themeBtn = document.getElementById('themeBtn');
  const labelTheme = () => themeBtn.setAttribute('aria-label',
    root.dataset.theme === 'light' ? 'Switch to dark theme' : 'Switch to light theme');
  labelTheme();
  themeBtn.addEventListener('click', () => {
    root.dataset.theme = root.dataset.theme === 'light' ? 'dark' : 'light';
    try { localStorage.setItem('theme', root.dataset.theme); } catch (e) { /* storage blocked */ }
    labelTheme();
  });

  /* Menu on smaller screens */
  const menuBtn = document.getElementById('menuBtn');
  const setMenu = (open) => {
    root.classList.toggle('menu-open', open);
    menuBtn.setAttribute('aria-expanded', open);
  };
  menuBtn.addEventListener('click', () => setMenu(!root.classList.contains('menu-open')));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && root.classList.contains('menu-open')) { setMenu(false); menuBtn.focus(); }
  });
  window.matchMedia('(min-width: 1241px)').addEventListener('change', () => setMenu(false));

  /* Collection: collection.html#noir opens Noir, so each chocolate can be shared */
  const openFromHash = () => {
    const box = location.hash && document.getElementById(location.hash.slice(1));
    document.querySelectorAll('dialog[open]').forEach(d => { if (d !== box) d.close(); });
    if (box && box.tagName === 'DIALOG' && !box.open) box.showModal();
  };
  /* Arrived straight into a pop-up from another page of ours: closing it goes back there */
  let cameFrom = '';
  try {
    const from = new URL(document.referrer);
    if (location.hash && history.length > 1 && from.origin === location.origin && from.pathname !== location.pathname) cameFrom = location.hash.slice(1);
  } catch (e) { /* no referrer */ }
  document.querySelectorAll('dialog').forEach(d => {
    d.addEventListener('click', (e) => { if (e.target === d || e.target.closest('.close')) d.close(); });
    d.addEventListener('close', () => {
      if (cameFrom === d.id && location.hash === '#' + d.id) { cameFrom = ''; history.back(); return; }
      cameFrom = '';
      if (location.hash === '#' + d.id) history.replaceState(null, '', location.pathname + location.search);
    });
  });
  window.addEventListener('hashchange', openFromHash);
  openFromHash();

  /* Corporate enquiry: opens WhatsApp with the answers filled in. Minimum 100 boxes. */
  const form = document.getElementById('enquiry');
  if (form) {
    const boxes = document.getElementById('boxes');
    const error = document.getElementById('boxesError');
    const checkBoxes = () => {
      const tooFew = boxes.value !== '' && Number(boxes.value) < 100;
      error.hidden = !tooFew;
      boxes.setAttribute('aria-invalid', tooFew);
      return !tooFew;
    };
    boxes.addEventListener('change', checkBoxes);
    boxes.addEventListener('input', () => { if (!error.hidden) checkBoxes(); });

    const date = form.elements['Date needed'];
    const now = new Date();
    date.min = [now.getFullYear(), String(now.getMonth() + 1).padStart(2, '0'), String(now.getDate()).padStart(2, '0')].join('-');

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!checkBoxes()) { boxes.focus(); return; }
      const lines = ["Hi, I'd like to enquire about corporate gifting."];
      form.querySelectorAll('[name]').forEach(f => {
        let value = f.value.trim();
        if (value && f === date) value = new Date(value + 'T00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
        if (value) lines.push(f.name + ': ' + value);
      });
      window.location.href = 'https://wa.me/917090610290?text=' + encodeURIComponent(lines.join('\n'));
    });
  }

  /* Corporate: show the visitor's company name on the gift card, and start the form with it */
  const tryName = document.getElementById('tryName');
  if (tryName && form) {
    tryName.addEventListener('input', () => {
      const name = tryName.value.trim();
      document.getElementById('cardName').textContent = name || 'Your Company';
      form.elements['Company'].value = name;
    });
    document.querySelectorAll('[data-occasion]').forEach(t => t.addEventListener('click', () => {
      form.elements['Occasion'].value = t.dataset.occasion;
    }));
  }

  /* Reviews: a yearly calendar reminder, made on the visitor's own device */
  const remind = document.getElementById('remind');
  if (remind) remind.addEventListener('submit', (e) => {
    e.preventDefault();
    const [y, m, day] = remind.elements['date'].value.split('-').map(Number);
    const stamp = (d) => d.toISOString().slice(0, 10).replace(/-/g, '');
    const start = new Date(Date.UTC(y, m - 1, day - 7));
    /* keep only reminders still to come: an old wedding date starts from its next anniversary */
    const today = new Date();
    while (start < today) start.setUTCFullYear(start.getUTCFullYear() + 1);
    const end = new Date(start); end.setUTCDate(end.getUTCDate() + 1);
    const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//The Chocolate Company//Reminder//EN', 'BEGIN:VEVENT',
      'UID:' + Date.now() + '@thechocolatecompany.co.in', 'DTSTAMP:' + stamp(today) + 'T000000Z',
      'DTSTART;VALUE=DATE:' + stamp(start), 'DTEND;VALUE=DATE:' + stamp(end), 'RRULE:FREQ=YEARLY',
      'SUMMARY:An anniversary is one week away', 'DESCRIPTION:Time to choose the gift. https://thechocolatecompany.co.in',
      'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:An anniversary is one week away', 'TRIGGER:PT9H', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'];
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([lines.join('\r\n') + '\r\n'], { type: 'text/calendar' }));
    a.download = 'anniversary-reminder.ics';
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
    remind.querySelector('[role=status]').textContent = 'Done. Open the file we just made to add it to your calendar.';
  });

  /* Reviews: guest list slider, sent as a WhatsApp message */
  const guests = document.getElementById('guests');
  if (guests) {
    const range = guests.elements['guests'];
    const say = () => { guests.querySelector('output').textContent = range.value + ' guests'; };
    range.addEventListener('input', say); say();
    guests.addEventListener('submit', (e) => {
      e.preventDefault();
      window.open('https://wa.me/917090610290?text=' + encodeURIComponent('Hi, we are planning a wedding with about ' + range.value + ' guests and would like to talk about chocolates for them.'), '_blank', 'noopener');
    });
  }

  /* Footer: who is it for? Opens WhatsApp with the sentence written */
  document.querySelectorAll('.ask').forEach(f => f.addEventListener('submit', (e) => {
    e.preventDefault();
    const who = f.elements['who'].value.trim();
    if (who) window.open('https://wa.me/917090610290?text=' + encodeURIComponent('Hi, I would like help choosing chocolates. They are for: ' + who), '_blank', 'noopener');
  }));

  /* Background animation: a slow glow, with gold dust rising behind the page */
  const backdrop = document.createElement('div');
  backdrop.className = 'backdrop';
  backdrop.setAttribute('aria-hidden', 'true');
  backdrop.innerHTML = '<div class="glow"></div>';
  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const count = window.innerWidth < 700 ? 12 : 26;
    for (let i = 0; i < count; i++) {
      const dust = document.createElement('div');
      const size = 1.5 + Math.random() * 2.5;
      const duration = 12 + Math.random() * 12;
      dust.className = 'ember';
      dust.style.width = dust.style.height = size + 'px';
      dust.style.left = Math.random() * 100 + '%';
      dust.style.setProperty('--drift', (Math.random() * 60 - 30) + 'px');
      dust.style.animationDuration = duration + 's';
      dust.style.animationDelay = -Math.random() * duration + 's'; /* already in motion on load */
      backdrop.appendChild(dust);
    }
  }
  document.body.prepend(backdrop);
})();
