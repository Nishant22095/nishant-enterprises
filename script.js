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

var servicePages = [
  'gate-grill',
  'tent-decoration',
  'tractor-agri',
  'construction-centering',
  'diesel-pump'
];

var activePage = servicePages.includes(p)
  ? 'services'
  : p;

document.querySelectorAll('nav a.l').forEach(function (a) {
  a.classList.toggle('act', a.dataset.p === activePage);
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
  if (a) {
    e.preventDefault();

    go(a.dataset.p);

    if (a.dataset.gallery) {
        showGallery(a.dataset.gallery);
    }

    return;
}

  a = e.target.closest('a[href="#enquiry"]');      // "Request a quote"
  if (a) { e.preventDefault(); go('home', 'enquiry'); }
});

// Page khulte hi sahi page dikhao
go((location.hash || '').replace('#/', '').replace('#', ''));
// ===== Our Work: photo gallery =====

// Yahan apni photos ke naam likhna (abhi khaali hai)
var PHOTOS = {
  gate: Array.from({length: 12}, (_, i) =>
    `images/gate-grill/gate-${String(i + 1).padStart(2, '0')}.webp`
  ),

  tent: Array.from({length: 18}, (_, i) =>
    `images/tent-decoration/tent-${String(i + 1).padStart(2, '0')}.webp`
  ),

  tractor: Array.from({length: 18}, (_, i) =>
    `images/tractor-agri/tractor-${String(i + 1).padStart(2, '0')}.webp`
  ),

  centering: Array.from({length: 12}, (_, i) =>
    `images/centering/centring-${String(i + 1).padStart(2, '0')}.webp`
  ),

  pump: Array.from({length: 12}, (_, i) =>
    `images/diesel-pump/pump-${String(i + 1).padStart(2, '0')}.webp`
  )
};

// Har service ka naam aur emoji
var NAMES = {
  gate:      ['Gate & Grill', '🚪'],
  tent:      ['Tent & Decoration', '⛺'],
  tractor:   ['Tractor Work', '🚜'],
  centering: ['Centering', '🏗️'],
  pump:      ['Diesel Pump', '💧']
};
// ===== Individual Service Page Galleries =====

var FEATURED_PHOTOS = {
    gate: [1, 2, 4, 6],
    tent: [1, 2, 16, 12],
    tractor: [14, 11, 3, 18],
    centering: [1, 3, 10, 2],
    pump: [1, 5, 6, 4]
};

function loadServiceGallery(key, galleryId) {

    var gallery = document.getElementById(galleryId);

    if (!gallery || !PHOTOS[key] || !FEATURED_PHOTOS[key]) {
        return;
    }

    gallery.innerHTML = FEATURED_PHOTOS[key]
        .filter(function (num) {
            return PHOTOS[key][num - 1];
        })
        .map(function (num) {
            return `<img
                src="${PHOTOS[key][num - 1]}"
                alt="${NAMES[key][0]} Work Photo ${num}"
                loading="lazy"
            >`;
        }).join('');
}

// Load all individual service galleries

loadServiceGallery('gate', 'gate-grill-gallery');

loadServiceGallery('tent', 'tent-decoration-gallery');

loadServiceGallery('tractor', 'tractor-agri-gallery');

loadServiceGallery('centering', 'construction-centering-gallery');

loadServiceGallery('pump', 'diesel-pump-gallery');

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

// ===== Gallery Lightbox =====

var lb = document.createElement('div');
lb.className = 'lb';

lb.innerHTML = `
  <button class="lb-close" aria-label="Close">✕</button>
  <button class="lb-prev" aria-label="Previous">❮</button>
  <img class="lb-photo" src="" alt="">
  <button class="lb-next" aria-label="Next">❯</button>
  <div class="lb-counter"></div>
`;

document.body.appendChild(lb);

var galleryImages = [];
var currentIndex = 0;

var lbPhoto = lb.querySelector('.lb-photo');
var lbCounter = lb.querySelector('.lb-counter');

// Current photo dikhana
function updateLightbox() {
  lbPhoto.src = galleryImages[currentIndex].src;
  lbPhoto.alt = galleryImages[currentIndex].alt;

  lbCounter.textContent =
    (currentIndex + 1) + ' / ' + galleryImages.length;
}

// Next aur previous photo
function changePhoto(step) {
  if (!galleryImages.length) return;

  currentIndex =
    (currentIndex + step + galleryImages.length)
    % galleryImages.length;

  updateLightbox();
}

// Lightbox close karna
function closeLightbox() {
  lb.classList.remove('on');
  document.body.style.overflow = '';
}
// Gallery photo par click

document.addEventListener('click', function (e) {

    var img = e.target.closest(
        '#gal img, .detail-gallery-grid img'
    );

    if (!img) return;

    var gallery = img.closest(
        '#gal, .detail-gallery-grid'
    );

    galleryImages = Array.from(
        gallery.querySelectorAll('img')
    );

    currentIndex = galleryImages.indexOf(img);

    updateLightbox();

    lb.classList.add('on');

    document.body.style.overflow = 'hidden';

});
// Button controls
lb.querySelector('.lb-close').onclick = closeLightbox;

lb.querySelector('.lb-prev').onclick = function () {
  changePhoto(-1);
};

lb.querySelector('.lb-next').onclick = function () {
  changePhoto(1);
};

// Background click se close
lb.onclick = function (e) {
  if (e.target === lb) closeLightbox();
};

// Keyboard controls
document.addEventListener('keydown', function (e) {
  if (!lb.classList.contains('on')) return;

  if (e.key === 'Escape') closeLightbox();

  if (e.key === 'ArrowLeft') {
    e.preventDefault();
    changePhoto(-1);
  }

  if (e.key === 'ArrowRight') {
    e.preventDefault();
    changePhoto(1);
  }
});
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