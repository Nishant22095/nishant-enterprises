// ===== Phone ka menu kholna aur band karna =====
var mn = document.getElementById('mn');

document.getElementById('bg').onclick = function () {
  mn.classList.toggle('open');
};

mn.onclick = function () {
  mn.classList.remove('open');
};
// ===== Menu se page badalna =====
function go(p, scrollTo) {
  // Agar aisa page nahi hai to Home dikhao
  if (!document.getElementById('pg-' + p)) p = 'home';

  // Sab pages se 'on' hatao, sirf chune hue par lagao
  document.querySelectorAll('.pg').forEach(function (e) {
    e.classList.toggle('on', e.id === 'pg-' + p);
  });

  // Menu mein jo page khula hai use narangi karo
  document.querySelectorAll('nav a.l').forEach(function (a) {
    a.classList.toggle('act', a.dataset.p === p);
  });

  // Address bar mein #/services likho
  try { history.replaceState(null, '', '#/' + p); } catch (e) {}

  // Ya to kisi cheez tak scroll karo, ya page ke upar jao
  if (scrollTo) {
    var t = document.getElementById(scrollTo);
    if (t) { t.scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
  }
  window.scrollTo(0, 0);
}

// Jab kisi link par dabein
document.addEventListener('click', function (e) {
  var a = e.target.closest('a[data-p]');           // menu, logo, Home link
  if (a) { e.preventDefault(); go(a.dataset.p); return; }

  a = e.target.closest('a[href="#enquiry"]');      // "Request a quote"
  if (a) { e.preventDefault(); go('home', 'enquiry'); }
});

// Page khulte hi sahi page dikhao
go((location.hash || '').replace('#/', '').replace('#', ''));
// ===== Our Work: photo gallery =====

// Yahan apni photos ke naam likhna (abhi khaali hai)
var PHOTOS = {
  gate:      [],
  tent:      [],
  tractor:   [],
  centering: [],
  pump:      []
};

// Har service ka naam aur emoji
var NAMES = {
  gate:      ['Gate & Grill', '🚪'],
  tent:      ['Tent & Decoration', '⛺'],
  tractor:   ['Tractor Work', '🚜'],
  centering: ['Centering', '🏗️'],
  pump:      ['Diesel Pump', '💧']
};

// Chuni hui service ki photos dikhana
function showGallery(key) {
  var list = PHOTOS[key];
  var count = list.length || 12;   // photo nahi to 12 khaali dabbe
  var html = '';

  for (var i = 0; i < count; i++) {
    if (list[i]) {
      html += '<div class="p"><img loading="lazy" src="' + list[i] + '" alt="' + NAMES[key][0] + ' ' + (i + 1) + '"></div>';
    } else {
      html += '<div class="t"><b>' + NAMES[key][1] + '</b>' + NAMES[key][0] + '<br>Photo ' + (i + 1) + '</div>';
    }
  }
  document.getElementById('gal').innerHTML = html;

  // Chuna hua tab narangi karo
  document.querySelectorAll('#gt button').forEach(function (b) {
    b.classList.toggle('on', b.dataset.g === key);
  });
}

// Tab dabane par us service ki photos dikhao
document.getElementById('gt').onclick = function (e) {
  var b = e.target.closest('button');
  if (b) showGallery(b.dataset.g);
};

// Photo par dabane par bada dikhana
var lb = document.createElement('div');
lb.className = 'lb';
document.body.appendChild(lb);
lb.onclick = function () { lb.classList.remove('on'); };

document.getElementById('gal').onclick = function (e) {
  var img = e.target.closest('img');
  if (img) {
    lb.innerHTML = '<img src="' + img.src + '" alt="">';
    lb.classList.add('on');
  }
};

// Page khulte hi pehla tab (Gate) dikhao
showGallery('gate');
// ===== Quotation form: WhatsApp par message bhejna =====
document.getElementById('f').onsubmit = function (e) {
  e.preventDefault();   // page reload mat karo

  // Form mein jo likha hai wo padho
  var name    = document.getElementById('n').value;
  var phone   = document.getElementById('p').value;
  var service = document.getElementById('s').value;
  var need    = document.getElementById('m').value;

  // WhatsApp ka message banao
  var msg = 'Hello, I am ' + name
          + '. Service: ' + service
          + '. Phone: ' + phone
          + '. Requirement: ' + (need || 'I would like to know the rates');

  // "Open WhatsApp" button mein asli link bharo
  var link = document.getElementById('wl');
  link.href = 'https://wa.me/919798667967?text=' + encodeURIComponent(msg);

  // "Enquiry taiyar hai" dabba dikhao, aur WhatsApp khol do
  document.getElementById('ok').style.display = 'block';
  link.click();
};
// ===== Laptop par call/email ka popup =====
document.addEventListener('click', function (e) {
  var a = e.target.closest('a[href^="tel:"], a[href^="mailto:"]');
  if (!a) return;

  // Phone par seedha call/mail lagne do
  if (/Android|iPhone|iPad|Mobi/i.test(navigator.userAgent)) return;

  e.preventDefault();   // laptop par popup dikhao
  var isMail = a.getAttribute('href').indexOf('mailto:') === 0;
  var box = document.querySelector('#md .mb');
  var nums = box.querySelectorAll('.num');

  box.querySelector('h3').textContent = isMail ? 'Email us' : 'Call us';
  box.querySelector('p').textContent = isMail
    ? 'Touch and hold the email to copy it'
    : 'Touch and hold the number to copy, then dial';

  // Email ho to sirf email dikhao, call ho to teeno number
  nums[0].textContent = isMail ? 'nishu22575@gmail.com' : '9798667967';
  nums[0].style.fontSize = isMail ? '1.05rem' : '';
  nums.forEach(function (x, i) {
    x.style.display = (isMail && i > 0) ? 'none' : '';
  });

  document.getElementById('md').classList.add('on');
});

// Close dabane par popup band
document.getElementById('mc').onclick = function () {
  document.getElementById('md').classList.remove('on');
};