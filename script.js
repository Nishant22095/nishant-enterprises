
// ===== Website Mode =====

const isMultiPage = document.querySelectorAll('.pg').length === 1;

const servicePages = [
    'gate-grill',
    'tent-decoration',
    'tractor-agri',
    'construction-centering',
    'diesel-pump'
];

// ===== Mobile Navigation =====

const mn = document.getElementById('mn');
const bg = document.getElementById('bg');

if (bg && mn) {
    bg.onclick = function () {
        mn.classList.toggle('open');
    };

    mn.onclick = function () {
        mn.classList.remove('open');
    };
}

// ===== Active Navigation =====

function setActivePage(page) {
    const activePage = servicePages.includes(page)
        ? 'services'
        : page;

    document.querySelectorAll('nav a.l').forEach(function (a) {
        const active = a.dataset.p === activePage;

        a.classList.toggle('act', active);

        if (active) {
            a.setAttribute('aria-current', 'page');
        } else {
            a.removeAttribute('aria-current');
        }
    });
}

// ===== Original Single Page Navigation =====

function go(p, scrollTo) {
    if (!document.getElementById('pg-' + p)) {
        p = 'home';
    }

    document.querySelectorAll('.pg').forEach(function (e) {
        e.classList.toggle('on', e.id === 'pg-' + p);
    });

    setActivePage(p);

    try {
        history.replaceState(null, '', '#/' + p);
    } catch (e) {}

    if (scrollTo) {
        const target = document.getElementById(scrollTo);

        if (target) {
            target.scrollIntoView({
                behavior: 'smooth',
                block: 'center'
            });
            return;
        }
    }

    window.scrollTo(0, 0);
}

// ===== Navigation Configuration =====

if (isMultiPage) {

    const currentPage = document.querySelector('.pg');

    setActivePage(
        currentPage.id.replace('pg-', '')
    );

    // Preserve selected gallery category
    document.querySelectorAll('a[data-gallery]').forEach(function (a) {
        const url = new URL(a.href, location.href);

        url.searchParams.set(
            'gallery',
            a.dataset.gallery
        );

        a.href = url.href;
    });

    // Support previously shared hash-based URLs
    const oldPage = location.hash.startsWith('#/')
        ? location.hash.slice(2)
        : '';

    const validPages = [
        'home', 'services', 'about',
        'work', 'reviews', 'faq', 'contact',
        ...servicePages
    ];

    if (
        currentPage.id === 'pg-home' &&
        validPages.includes(oldPage)
    ) {
        location.replace(
            oldPage === 'home'
                ? '/'
                : '/' + oldPage + '/'
        );
    }

} else {

    document.addEventListener('click', function (e) {

        const a = e.target.closest('a[data-p]');

        if (a) {
            e.preventDefault();

            go(a.dataset.p);

            if (a.dataset.gallery) {
                showGallery(a.dataset.gallery);
            }

            return;
        }

        const quote = e.target.closest('a[href="#enquiry"]');

        if (quote) {
            e.preventDefault();
            go('home', 'enquiry');
        }
    });

    go(
        (location.hash || '')
            .replace('#/', '')
            .replace('#', '')
    );
}

// ===== Image Paths =====

const IMAGE_ROOT = isMultiPage
    ? '/images/'
    : 'images/';

// ===== Our Work Photos =====

const PHOTOS = {
    gate: Array.from({ length: 12 }, (_, i) =>
        `${IMAGE_ROOT}gate-grill/gate-${String(i + 1).padStart(2, '0')}.webp`
    ),

    tent: Array.from({ length: 18 }, (_, i) =>
        `${IMAGE_ROOT}tent-decoration/tent-${String(i + 1).padStart(2, '0')}.webp`
    ),

    tractor: Array.from({ length: 18 }, (_, i) =>
        `${IMAGE_ROOT}tractor-agri/tractor-${String(i + 1).padStart(2, '0')}.webp`
    ),

    centering: Array.from({ length: 12 }, (_, i) =>
        `${IMAGE_ROOT}centering/centring-${String(i + 1).padStart(2, '0')}.webp`
    ),

    pump: Array.from({ length: 12 }, (_, i) =>
        `${IMAGE_ROOT}diesel-pump/pump-${String(i + 1).padStart(2, '0')}.webp`
    )
};

// ===== Service Names =====

const NAMES = {
    gate: ['Gate & Grill', '🚪'],
    tent: ['Tent & Decoration', '⛺'],
    tractor: ['Tractor Work', '🚜'],
    centering: ['Centering', '🏗️'],
    pump: ['Diesel Pump', '💧']
};

// ===== Featured Service Photos =====

const FEATURED_PHOTOS = {
    gate: [1, 2, 4, 6],
    tent: [1, 2, 16, 12],
    tractor: [14, 11, 3, 18],
    centering: [1, 3, 10, 2],
    pump: [1, 5, 6, 4]
};

function loadServiceGallery(key, galleryId) {

    const gallery = document.getElementById(galleryId);

    if (!gallery || !PHOTOS[key] || !FEATURED_PHOTOS[key]) {
        return;
    }

    gallery.innerHTML = FEATURED_PHOTOS[key]
        .filter(num => PHOTOS[key][num - 1])
        .map(num => `
            <img
                src="${PHOTOS[key][num - 1]}"
                alt="${NAMES[key][0]} Work Photo ${num}"
                loading="lazy"
            >
        `).join('');
}

// Load individual service galleries

loadServiceGallery('gate', 'gate-grill-gallery');

loadServiceGallery('tent', 'tent-decoration-gallery');

loadServiceGallery('tractor', 'tractor-agri-gallery');

loadServiceGallery('centering', 'construction-centering-gallery');

loadServiceGallery('pump', 'diesel-pump-gallery');

// ===== Main Gallery =====

function showGallery(key) {

    const gallery = document.getElementById('gal');

    if (!gallery || !PHOTOS[key]) {
        return;
    }

    gallery.innerHTML = PHOTOS[key]
        .map((photo, i) => `
            <div class="p">
                <img
                    loading="lazy"
                    src="${photo}"
                    alt="${NAMES[key][0]} ${i + 1}"
                >
            </div>
        `).join('');

    document.querySelectorAll('#gt button').forEach(function (b) {
        b.classList.toggle('on', b.dataset.g === key);
    });
}

// ===== Gallery Category Tabs =====

const galleryTabs = document.getElementById('gt');

if (galleryTabs) {

    galleryTabs.onclick = function (e) {

        const b = e.target.closest('button[data-g]');

        if (!b || !PHOTOS[b.dataset.g]) return;

        showGallery(b.dataset.g);

        if (isMultiPage) {
            const url = new URL(location.href);

            url.searchParams.set('gallery', b.dataset.g);

            history.replaceState(null, '', url);
        }
    };

    const selectedGallery = new URLSearchParams(
        location.search
    ).get('gallery');

    showGallery(
        PHOTOS[selectedGallery]
            ? selectedGallery
            : 'gate'
    );
}

// ===== Gallery Lightbox =====

const lb = document.createElement('div');

lb.className = 'lb';

lb.innerHTML = `
    <button class="lb-close" aria-label="Close">✕</button>
    <button class="lb-prev" aria-label="Previous">❮</button>
    <img class="lb-photo" alt="">
    <button class="lb-next" aria-label="Next">❯</button>
    <div class="lb-counter"></div>
`;

document.body.appendChild(lb);

let galleryImages = [];
let currentIndex = 0;

const lbPhoto = lb.querySelector('.lb-photo');
const lbCounter = lb.querySelector('.lb-counter');

// Display current photo

function updateLightbox() {

    if (!galleryImages[currentIndex]) return;

    lbPhoto.src = galleryImages[currentIndex].src;
    lbPhoto.alt = galleryImages[currentIndex].alt;

    lbCounter.textContent =
        (currentIndex + 1) + ' / ' + galleryImages.length;
}

// Next and previous photos

function changePhoto(step) {

    if (!galleryImages.length) return;

    currentIndex =
        (currentIndex + step + galleryImages.length)
        % galleryImages.length;

    updateLightbox();
}

// Close lightbox

function closeLightbox() {
    lb.classList.remove('on');
    document.body.style.overflow = '';
}

// Open lightbox

document.addEventListener('click', function (e) {

    const img = e.target.closest(
        '#gal img, .detail-gallery-grid img'
    );

    if (!img) return;

    const gallery = img.closest(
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

// Lightbox buttons

lb.querySelector('.lb-close').onclick = closeLightbox;

lb.querySelector('.lb-prev').onclick = function () {
    changePhoto(-1);
};

lb.querySelector('.lb-next').onclick = function () {
    changePhoto(1);
};

// Close on background click

lb.onclick = function (e) {
    if (e.target === lb) closeLightbox();
};

// Keyboard controls

document.addEventListener('keydown', function (e) {

    if (!lb.classList.contains('on')) return;

    if (e.key === 'Escape') {
        closeLightbox();
    }

    if (e.key === 'ArrowLeft') {
        e.preventDefault();
        changePhoto(-1);
    }

    if (e.key === 'ArrowRight') {
        e.preventDefault();
        changePhoto(1);
    }
});

// ===== WhatsApp Quotation Form =====

const quotationForm = document.getElementById('f');

if (quotationForm) {

    quotationForm.onsubmit = function (e) {

        e.preventDefault();

        const name = document.getElementById('n').value;
        const phone = document.getElementById('p').value;
        const service = document.getElementById('s').value;
        const need = document.getElementById('m').value;

        const msg =
            'Hello, I am ' + name +
            '. Service: ' + service +
            '. Phone: ' + phone +
            '. Requirement: ' +
            (need || 'I would like to know the rates');

        const link = document.getElementById('wl');

        link.href =
            'https://wa.me/919798667967?text=' +
            encodeURIComponent(msg);

        document.getElementById('ok').style.display = 'block';

        link.click();
    };
}

// ===== Desktop Call and Email Popup =====

const contactModal = document.getElementById('md');
const modalClose = document.getElementById('mc');

if (contactModal) {

    document.addEventListener('click', function (e) {

        const a = e.target.closest(
            'a[href^="tel:"], a[href^="mailto:"]'
        );

        if (!a) return;

        if (/Android|iPhone|iPad|Mobi/i.test(navigator.userAgent)) {
            return;
        }

        const box = contactModal.querySelector('.mb');

        if (!box) return;

        const nums = box.querySelectorAll('.num');

        if (!nums.length) return;

        e.preventDefault();

        const href = a.getAttribute('href');

        const isMail = href.startsWith('mailto:');

        box.querySelector('h3').textContent =
            isMail ? 'Email us' : 'Call us';

        box.querySelector('p').textContent =
            isMail
                ? 'Select and copy the email address'
                : 'Select and copy the number, then dial';

        nums[0].textContent = isMail
            ? href.slice(7).split('?')[0]
            : href.slice(4).replace(/^\+91/, '');

        nums[0].style.fontSize =
            isMail ? '1.05rem' : '';

        nums.forEach(function (x, i) {
            x.style.display =
                (isMail && i > 0) ? 'none' : '';
        });

        contactModal.classList.add('on');
    });
}

if (modalClose && contactModal) {

    modalClose.onclick = function () {
        contactModal.classList.remove('on');
    };
}
