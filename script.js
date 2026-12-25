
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

    function setMenu(open) {
        mn.classList.toggle('open', open);

        bg.setAttribute('aria-expanded', String(open));

        bg.setAttribute(
            'aria-label',
            open ? 'Close menu' : 'Open menu'
        );
    }

    bg.onclick = function () {
        setMenu(!mn.classList.contains('open'));
    };

    mn.onclick = function () {
        setMenu(false);
    };

    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && mn.classList.contains('open')) {
            setMenu(false);
            bg.focus();
        }
    });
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

const sourcePageHistory = [];

function go(p, scrollTo, remember = true) {
    if (!document.getElementById('pg-' + p)) {
        p = 'home';
    }

    const currentPage = document.querySelector('.pg.on');

    if (
        !isMultiPage &&
        remember &&
        currentPage &&
        currentPage.id !== 'pg-' + p
    ) {
        sourcePageHistory.push(currentPage.id.slice(3));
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

const initialPage = (location.hash || '')
    .replace(/^#\/?/, '');

if (initialPage === 'enquiry') {
    go('home', 'enquiry');
} else {
    go(initialPage);
}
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
    gate: 'Gate & Grill',
    tent: 'Tent & Decoration',
    tractor: 'Tractor Work',
    centering: 'Centering',
    pump: 'Diesel Pump'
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
                alt="${NAMES[key]} Work Photo ${num}"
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
    const featured = document.getElementById('work-featured');
    const title = document.getElementById('work-title');
    const count = document.getElementById('work-count');

    if (!gallery || !Array.isArray(PHOTOS[key])) {
        return;
    }

    const photos = PHOTOS[key];
    const featuredIndex = FEATURED_PHOTOS[key][0] - 1;

    if (title) {
        title.textContent = NAMES[key] + ' Collection';
    }

    if (count) {
        count.textContent = photos.length + ' Photos';
    }

   if (featured) {
    featured.innerHTML = `
        <div class="featured-image">
            <img
                src="${photos[featuredIndex]}"
                alt="${NAMES[key]} Featured Work"
            >
        </div>

        <div class="featured-info">
            <span class="featured-tag">★ FEATURED WORK</span>

            <h3>${NAMES[key]}</h3>

            <p>
                Explore our real work, quality workmanship
                and attention to detail.
            </p>

            <button type="button" class="featured-view">
                View Full Photo ↗
            </button>
        </div>
    `;
}

    gallery.innerHTML = photos
        .map((photo, i) => `
            <div class="p">
                <img
                    loading="lazy"
                    src="${photo}"
                    alt="${NAMES[key]} ${i + 1}"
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

if (!b || !Array.isArray(PHOTOS[b.dataset.g])) return;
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
        Array.isArray(PHOTOS[selectedGallery])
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

    const featuredButton = e.target.closest('.featured-view');

    const img = featuredButton
        ? featuredButton.closest('#work-featured')?.querySelector('img')
        : e.target.closest(
            '#gal img, #work-featured img, .detail-gallery-grid img'
        );

    if (!img) return;

    const isFeatured = img.closest('#work-featured');

    const gallery = isFeatured
        ? document.getElementById('gal')
        : img.closest('#gal, .detail-gallery-grid');

    if (!gallery) return;

    galleryImages = Array.from(
        gallery.querySelectorAll('img')
    );

    currentIndex = isFeatured
        ? galleryImages.findIndex(photo => photo.src === img.src)
        : galleryImages.indexOf(img);

    if (currentIndex < 0) return;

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

    const box = contactModal.querySelector('.mb');
    const cards = box.querySelectorAll('.popup-contact');
    const nums = box.querySelectorAll('.num');
    const copyButtons = box.querySelectorAll('.copy-number');

    document.addEventListener('click', function (e) {

        const a = e.target.closest(
            'a[href^="tel:"], a[href^="mailto:"]'
        );

        if (!a) return;

        if (/Android|iPhone|iPad|Mobi/i.test(navigator.userAgent)) {
            return;
        }

        e.preventDefault();

        const href = a.getAttribute('href');
        const isMail = href.startsWith('mailto:');

        box.querySelector('h3').textContent =
            isMail ? 'Email Us' : 'Call Us';

        box.querySelector('p').textContent =
            isMail
                ? 'Copy our email address to contact us.'
                : 'Contact us for service enquiries and bookings.';

        cards[0].querySelector('small').textContent =
            isMail ? 'Email Address' : 'Primary Contact';

        nums[0].textContent = isMail
            ? href.slice(7).split('?')[0]
            : '+91 97986 67967';

        nums[1].textContent = '+91 72950 01770';

        nums[0].style.fontSize =
            isMail ? '1.05rem' : '';

        cards[1].style.display =
            isMail ? 'none' : '';

        copyButtons[0].textContent =
            isMail ? 'Copy Email' : 'Copy Number';

        copyButtons[1].textContent = 'Copy Number';

        contactModal.classList.add('on');
    });

   copyButtons.forEach(function (button, i) {

    let resetTimer;
    let attempt = 0;

    button.addEventListener('click', async function () {

        const currentAttempt = ++attempt;

        clearTimeout(resetTimer);

        const value = nums[i].textContent.trim();
        const isEmail = value.includes('@');

        const original = isEmail
            ? 'Copy Email'
            : 'Copy Number';

        const text = isEmail
            ? value
            : value.replace(/\s/g, '');

        let feedback;

        try {
            await navigator.clipboard.writeText(text);
            feedback = 'Copied!';
        } catch (error) {
            feedback = 'Select and copy manually';
        }

        if (
            currentAttempt !== attempt ||
            nums[i].textContent.trim() !== value
        ) {
            return;
        }

        button.textContent = feedback;

        resetTimer = setTimeout(function () {
            if (
                currentAttempt === attempt &&
                nums[i].textContent.trim() === value &&
                button.textContent === feedback
            ) {
                button.textContent = original;
            }
        }, 1500);

    });

});

    if (modalClose) {
        modalClose.onclick = function () {
            contactModal.classList.remove('on');
        };
    }

    contactModal.addEventListener('click', function (e) {
        if (e.target === contactModal) {
            contactModal.classList.remove('on');
        }
    });

    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') {
            contactModal.classList.remove('on');
        }
    });
}
// Back button for internal pages

const BACK_TO_TOP_KEY = 'nishant-back-to-top';

if (isMultiPage) {
    window.addEventListener('pageshow', function () {
        try {
            if (sessionStorage.getItem(BACK_TO_TOP_KEY) === '1') {

                sessionStorage.removeItem(BACK_TO_TOP_KEY);

                setTimeout(function () {
                    window.scrollTo({
                        top: 0,
                        left: 0,
                        behavior: 'instant'
                    });
                }, 0);
            }
        } catch (error) {}
    });
}

document.querySelectorAll('.crumb').forEach(function (crumb) {

    const back = document.createElement('a');
    back.href = '/';
    back.textContent = '← Back';

    back.addEventListener('click', function (e) {

        e.preventDefault();

        if (!isMultiPage) {
            go(sourcePageHistory.pop() || 'home', null, false);
            return;
        }

        if (
            document.referrer &&
            new URL(document.referrer).origin === location.origin &&
            history.length > 1
        ) {
            try {
                sessionStorage.setItem(BACK_TO_TOP_KEY, '1');
            } catch (error) {}

            history.back();

        } else {
            location.href = '/';
        }

    });

    crumb.prepend(back);
});
// ===== Automatic Quotation Service Selection =====

(function () {

    function selectQuoteService(service) {
        const dropdown = document.getElementById('s');

        if (!dropdown || !service) return;

        const valid = Array.from(dropdown.options).some(
            option => option.value === service
        );

        if (valid) {
            dropdown.value = service;
        }
    }

    document.querySelectorAll('a[data-quote-service]')
        .forEach(function (link) {

            const service = link.dataset.quoteService;

            if (isMultiPage) {

                const url = new URL(link.href);

                url.searchParams.set('service', service);

                link.href = url.href;

            } else {

                link.addEventListener('click', function () {
                    selectQuoteService(service);
                });

            }
        });

    if (isMultiPage && location.hash === '#enquiry') {

        const service = new URLSearchParams(
            location.search
        ).get('service');

        selectQuoteService(service);
    }

})();