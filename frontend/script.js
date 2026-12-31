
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

// ===== Cloudinary Gallery Photos =====

const PHOTOS = {
    "gate": [
        "https://res.cloudinary.com/fxzcohr0/image/upload/v1798375617/nishant-enterprises/gallery/gate-grill/gate-01.webp",
        "https://res.cloudinary.com/fxzcohr0/image/upload/v1798375618/nishant-enterprises/gallery/gate-grill/gate-02.webp",
        "https://res.cloudinary.com/fxzcohr0/image/upload/v1798375620/nishant-enterprises/gallery/gate-grill/gate-03.webp",
        "https://res.cloudinary.com/fxzcohr0/image/upload/v1798375621/nishant-enterprises/gallery/gate-grill/gate-04.webp",
        "https://res.cloudinary.com/fxzcohr0/image/upload/v1798375623/nishant-enterprises/gallery/gate-grill/gate-05.webp",
        "https://res.cloudinary.com/fxzcohr0/image/upload/v1798375624/nishant-enterprises/gallery/gate-grill/gate-06.webp",
        "https://res.cloudinary.com/fxzcohr0/image/upload/v1798375626/nishant-enterprises/gallery/gate-grill/gate-07.webp",
        "https://res.cloudinary.com/fxzcohr0/image/upload/v1798375627/nishant-enterprises/gallery/gate-grill/gate-08.webp",
        "https://res.cloudinary.com/fxzcohr0/image/upload/v1798375628/nishant-enterprises/gallery/gate-grill/gate-09.webp",
        "https://res.cloudinary.com/fxzcohr0/image/upload/v1798375630/nishant-enterprises/gallery/gate-grill/gate-10.webp",
        "https://res.cloudinary.com/fxzcohr0/image/upload/v1798375631/nishant-enterprises/gallery/gate-grill/gate-11.webp",
        "https://res.cloudinary.com/fxzcohr0/image/upload/v1798375632/nishant-enterprises/gallery/gate-grill/gate-12.webp"
    ],
    "tent": [
        "https://res.cloudinary.com/fxzcohr0/image/upload/v1798375633/nishant-enterprises/gallery/tent-decoration/tent-01.webp",
        "https://res.cloudinary.com/fxzcohr0/image/upload/v1798375635/nishant-enterprises/gallery/tent-decoration/tent-02.webp",
        "https://res.cloudinary.com/fxzcohr0/image/upload/v1798375636/nishant-enterprises/gallery/tent-decoration/tent-03.webp",
        "https://res.cloudinary.com/fxzcohr0/image/upload/v1798375637/nishant-enterprises/gallery/tent-decoration/tent-04.webp",
        "https://res.cloudinary.com/fxzcohr0/image/upload/v1798375638/nishant-enterprises/gallery/tent-decoration/tent-05.webp",
        "https://res.cloudinary.com/fxzcohr0/image/upload/v1798375640/nishant-enterprises/gallery/tent-decoration/tent-06.webp",
        "https://res.cloudinary.com/fxzcohr0/image/upload/v1798375641/nishant-enterprises/gallery/tent-decoration/tent-07.webp",
        "https://res.cloudinary.com/fxzcohr0/image/upload/v1798375642/nishant-enterprises/gallery/tent-decoration/tent-08.webp",
        "https://res.cloudinary.com/fxzcohr0/image/upload/v1798375644/nishant-enterprises/gallery/tent-decoration/tent-09.webp",
        "https://res.cloudinary.com/fxzcohr0/image/upload/v1798375645/nishant-enterprises/gallery/tent-decoration/tent-10.webp",
        "https://res.cloudinary.com/fxzcohr0/image/upload/v1798375646/nishant-enterprises/gallery/tent-decoration/tent-11.webp",
        "https://res.cloudinary.com/fxzcohr0/image/upload/v1798375648/nishant-enterprises/gallery/tent-decoration/tent-12.webp",
        "https://res.cloudinary.com/fxzcohr0/image/upload/v1798375649/nishant-enterprises/gallery/tent-decoration/tent-13.webp",
        "https://res.cloudinary.com/fxzcohr0/image/upload/v1798375650/nishant-enterprises/gallery/tent-decoration/tent-14.webp",
        "https://res.cloudinary.com/fxzcohr0/image/upload/v1798375651/nishant-enterprises/gallery/tent-decoration/tent-15.webp",
        "https://res.cloudinary.com/fxzcohr0/image/upload/v1798375652/nishant-enterprises/gallery/tent-decoration/tent-16.webp",
        "https://res.cloudinary.com/fxzcohr0/image/upload/v1798375653/nishant-enterprises/gallery/tent-decoration/tent-17.webp",
        "https://res.cloudinary.com/fxzcohr0/image/upload/v1798375654/nishant-enterprises/gallery/tent-decoration/tent-18.webp"
    ],
    "tractor": [
        "https://res.cloudinary.com/fxzcohr0/image/upload/v1798375655/nishant-enterprises/gallery/tractor-agri/tractor-01.webp",
        "https://res.cloudinary.com/fxzcohr0/image/upload/v1798375656/nishant-enterprises/gallery/tractor-agri/tractor-02.webp",
        "https://res.cloudinary.com/fxzcohr0/image/upload/v1798375658/nishant-enterprises/gallery/tractor-agri/tractor-03.webp",
        "https://res.cloudinary.com/fxzcohr0/image/upload/v1798375659/nishant-enterprises/gallery/tractor-agri/tractor-04.webp",
        "https://res.cloudinary.com/fxzcohr0/image/upload/v1798375660/nishant-enterprises/gallery/tractor-agri/tractor-05.webp",
        "https://res.cloudinary.com/fxzcohr0/image/upload/v1798375661/nishant-enterprises/gallery/tractor-agri/tractor-06.webp",
        "https://res.cloudinary.com/fxzcohr0/image/upload/v1798375663/nishant-enterprises/gallery/tractor-agri/tractor-07.webp",
        "https://res.cloudinary.com/fxzcohr0/image/upload/v1798375664/nishant-enterprises/gallery/tractor-agri/tractor-08.webp",
        "https://res.cloudinary.com/fxzcohr0/image/upload/v1798375665/nishant-enterprises/gallery/tractor-agri/tractor-09.webp",
        "https://res.cloudinary.com/fxzcohr0/image/upload/v1798375666/nishant-enterprises/gallery/tractor-agri/tractor-10.webp",
        "https://res.cloudinary.com/fxzcohr0/image/upload/v1798375667/nishant-enterprises/gallery/tractor-agri/tractor-11.webp",
        "https://res.cloudinary.com/fxzcohr0/image/upload/v1798375668/nishant-enterprises/gallery/tractor-agri/tractor-12.webp",
        "https://res.cloudinary.com/fxzcohr0/image/upload/v1798375669/nishant-enterprises/gallery/tractor-agri/tractor-13.webp",
        "https://res.cloudinary.com/fxzcohr0/image/upload/v1798375671/nishant-enterprises/gallery/tractor-agri/tractor-14.webp",
        "https://res.cloudinary.com/fxzcohr0/image/upload/v1798375672/nishant-enterprises/gallery/tractor-agri/tractor-15.webp",
        "https://res.cloudinary.com/fxzcohr0/image/upload/v1798375673/nishant-enterprises/gallery/tractor-agri/tractor-16.webp",
        "https://res.cloudinary.com/fxzcohr0/image/upload/v1798375675/nishant-enterprises/gallery/tractor-agri/tractor-17.webp",
        "https://res.cloudinary.com/fxzcohr0/image/upload/v1798375676/nishant-enterprises/gallery/tractor-agri/tractor-18.webp"
    ],
    "centering": [
        "https://res.cloudinary.com/fxzcohr0/image/upload/v1798375678/nishant-enterprises/gallery/centering/centring-01.webp",
        "https://res.cloudinary.com/fxzcohr0/image/upload/v1798375679/nishant-enterprises/gallery/centering/centring-02.webp",
        "https://res.cloudinary.com/fxzcohr0/image/upload/v1798375680/nishant-enterprises/gallery/centering/centring-03.webp",
        "https://res.cloudinary.com/fxzcohr0/image/upload/v1798375682/nishant-enterprises/gallery/centering/centring-04.webp",
        "https://res.cloudinary.com/fxzcohr0/image/upload/v1798375683/nishant-enterprises/gallery/centering/centring-05.webp",
        "https://res.cloudinary.com/fxzcohr0/image/upload/v1798375684/nishant-enterprises/gallery/centering/centring-06.webp",
        "https://res.cloudinary.com/fxzcohr0/image/upload/v1798375686/nishant-enterprises/gallery/centering/centring-07.webp",
        "https://res.cloudinary.com/fxzcohr0/image/upload/v1798375687/nishant-enterprises/gallery/centering/centring-08.webp",
        "https://res.cloudinary.com/fxzcohr0/image/upload/v1798375688/nishant-enterprises/gallery/centering/centring-09.webp",
        "https://res.cloudinary.com/fxzcohr0/image/upload/v1798375690/nishant-enterprises/gallery/centering/centring-10.webp",
        "https://res.cloudinary.com/fxzcohr0/image/upload/v1798375691/nishant-enterprises/gallery/centering/centring-11.webp",
        "https://res.cloudinary.com/fxzcohr0/image/upload/v1798375692/nishant-enterprises/gallery/centering/centring-12.webp"
    ],
    "pump": [
        "https://res.cloudinary.com/fxzcohr0/image/upload/v1798375694/nishant-enterprises/gallery/diesel-pump/pump-01.webp",
        "https://res.cloudinary.com/fxzcohr0/image/upload/v1798375696/nishant-enterprises/gallery/diesel-pump/pump-02.webp",
        "https://res.cloudinary.com/fxzcohr0/image/upload/v1798375698/nishant-enterprises/gallery/diesel-pump/pump-03.webp",
        "https://res.cloudinary.com/fxzcohr0/image/upload/v1798375699/nishant-enterprises/gallery/diesel-pump/pump-04.webp",
        "https://res.cloudinary.com/fxzcohr0/image/upload/v1798375701/nishant-enterprises/gallery/diesel-pump/pump-05.webp",
        "https://res.cloudinary.com/fxzcohr0/image/upload/v1798375703/nishant-enterprises/gallery/diesel-pump/pump-06.webp",
        "https://res.cloudinary.com/fxzcohr0/image/upload/v1798375704/nishant-enterprises/gallery/diesel-pump/pump-07.webp",
        "https://res.cloudinary.com/fxzcohr0/image/upload/v1798375705/nishant-enterprises/gallery/diesel-pump/pump-08.webp",
        "https://res.cloudinary.com/fxzcohr0/image/upload/v1798375707/nishant-enterprises/gallery/diesel-pump/pump-09.webp",
        "https://res.cloudinary.com/fxzcohr0/image/upload/v1798375709/nishant-enterprises/gallery/diesel-pump/pump-10.webp",
        "https://res.cloudinary.com/fxzcohr0/image/upload/v1798375710/nishant-enterprises/gallery/diesel-pump/pump-11.webp",
        "https://res.cloudinary.com/fxzcohr0/image/upload/v1798375711/nishant-enterprises/gallery/diesel-pump/pump-12.webp"
    ]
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
    if (window.NEPublicApi?.enabled) return;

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
    if (window.NEPublicApi?.enabled) { window.NEPublicGallery?.select(key); return; }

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
        ? galleryImages.findIndex(photo => img.dataset.galleryId ? photo.dataset.galleryId === img.dataset.galleryId : photo.src === img.src)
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

/* NE Phase 10.3 quotation */
(function setupQuotation(){
    'use strict';
    const form=document.getElementById('f');
    if(!form)return;
    const name=document.getElementById('n'),phone=document.getElementById('p'),service=document.getElementById('s'),message=document.getElementById('m');
    const success=document.getElementById('ok'), wa=document.getElementById('wl'), submit=form.querySelector('[type="submit"]');
    if(!name||!phone||!service||!message||!success||!wa||!submit)return;
    const successText=success.querySelector('p');
    const defaultLabel=submit.textContent;
    const whatsappNumber=()=>window.NEPublicBusiness?.whatsappDigits||'919798667967';
    const alert=document.createElement('p');
    alert.className='ne-enquiry-feedback';
    alert.setAttribute('role','status');
    alert.setAttribute('aria-live','polite');
    alert.hidden=true;
    submit.before(alert);
    const newRequest=document.createElement('button');
    newRequest.type='button';newRequest.className='btn g ne-enquiry-new';
    newRequest.textContent='Send Another Enquiry';newRequest.hidden=true;
    wa.after(newRequest);
    let state='idle',disabledSnapshot=[];
    function notify(text,type){
        alert.textContent=text;alert.dataset.kind=type;alert.hidden=!text;
    }
    function setBusy(){
        state='sending';form.setAttribute('aria-busy','true');
        disabledSnapshot=[...form.querySelectorAll('input,select,textarea,button')].map(el=>[el,el.disabled]);
        for(const [el] of disabledSnapshot)el.disabled=true;
        submit.textContent='Sending…';
    }
    function restore(){
        form.removeAttribute('aria-busy');
        for(const [el,wasDisabled] of disabledSnapshot)el.disabled=wasDisabled;
        disabledSnapshot=[];
        submit.textContent=defaultLabel;
    }
    function showWhatsApp(data,reference){
        const words=[reference?'Enquiry reference: '+reference+'.':'Hello, I would like a quotation.', 'Name: '+data.full_name, 'Service: '+data.service_name, 'Phone: '+data.phone, 'Requirement: '+(data.message||'I would like to know the rates')];
        wa.href='https://wa.me/'+whatsappNumber()+'?text='+encodeURIComponent(words.join('\n'));
        successText.textContent=reference?'Enquiry submitted successfully. Reference: '+reference+'. You can also contact us on WhatsApp.':'Online enquiry saving is not available yet. You can contact us directly on WhatsApp.';
        wa.textContent=reference?'Continue on WhatsApp':'Send on WhatsApp';
        success.style.display='block';
        newRequest.hidden=!reference;
    }
    function resetResult(){
        success.style.display='none';wa.removeAttribute('href');newRequest.hidden=true;
    }
    newRequest.addEventListener('click',()=>{
        if(state!=='saved')return;
        restore();state='idle';form.reset();service.value='';form.hidden=false;resetResult();notify('','');
        name.focus();
    });
    for(const el of [name,phone,service,message])el.addEventListener('input',()=>{
        if(state==='idle'){resetResult();notify('','')}
    });
    form.onsubmit=async function(e){
        e.preventDefault();
        if(state!=='idle')return;
        resetResult();notify('','');
        const fullName=name.value.trim(),mobile=phone.value.trim(),description=message.value.trim();
        const picked=service.selectedOptions[0];
        if(fullName.length<2||fullName.length>150){notify('Enter a valid full name (2–150 characters).','error');name.focus();return;}
        if(!/^[6-9]\d{9}$/.test(mobile)){notify('Enter a valid 10-digit Indian mobile number.','error');phone.focus();return;}
        if(!picked||!picked.value){notify('Choose a service.','error');service.focus();return;}
        if(description.length>2000){notify('Requirements must not exceed 2000 characters.','error');message.focus();return;}
        const data={full_name:fullName,phone:mobile,service_name:picked.textContent.trim(),message:description};
        const api=window.NEPublicApi;
        if(!api?.enabled){
            // Preserve the existing WhatsApp-only flow on the current static live site.
            showWhatsApp(data,null);
            return;
        }
        const id=picked.dataset.serviceId;
        if(window.NEPublicServices?.state!=='ready'||!/^[1-9]\d{0,18}$/.test(id||'')){
            notify('Service availability could not be confirmed. Refresh the page and select a service before sending.','error');return;
        }
        const payload={full_name:fullName,phone:mobile,service_id:id,message:description};
        setBusy();notify('Submitting your enquiry…','loading');
        try{
            const result=await api.submit('enquiry',payload);
            const savedId=result?.data?.id;
            if(!/^[1-9]\d{0,18}$/.test(String(savedId)) || (typeof savedId==='number'&&!Number.isSafeInteger(savedId)))throw Error('Unconfirmed response');
            const reference='NE-ENQ-'+String(savedId).padStart(6,'0');
            restore();
            // Lock this form until an explicit new enquiry is started.
            state='saved';
            for(const [el] of (disabledSnapshot=[...form.querySelectorAll('input,select,textarea,button')].map(el=>[el,el.disabled])))el.disabled=true;
            submit.textContent='Enquiry Submitted';
            form.hidden=true;notify('','');showWhatsApp(data,reference);
        }catch(err){
            restore();
            // 4xx rejections are known failures. A timeout, dropped response or server error may follow a committed write.
            const knownRejection=err?.code==='http'&&err.status>=400&&err.status<500&&err.status!==408;
            if(knownRejection){
                state='idle';
                notify(err.status===429?'Too many requests. Please wait before trying again.':err.status===400||err.status===404?'The selected service or details could not be accepted. Verify the information or refresh the service list.':'The enquiry was rejected. Please try again later.','error');
            }else{
                state='uncertain';submit.disabled=true;
                submit.textContent='Submission Status Unknown';
                notify('We could not confirm whether your enquiry was saved. Please call us to check before sending another enquiry.','error');
            }
        }
    };
})();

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

        const business = window.NEPublicBusiness;
        const primary = business?.phone || '+919798667967';
        const alternate = business?.alternate || '+917295001770';
        const dialled = href.slice(4);
        const isAlternate = dialled === alternate && alternate !== primary;
        const format = value => business?.formatPhone(value) || value;
        cards[0].querySelector('small').textContent =
            isMail ? 'Email Address' : isAlternate ? 'Alternate Contact' : 'Primary Contact';
        cards[1].querySelector('small').textContent = isAlternate ? 'Primary Contact' : 'Alternate Contact';

        nums[0].textContent = isMail ? href.slice(7).split('?')[0] : format(dialled);
        nums[1].textContent = format(isAlternate ? primary : alternate);

        nums[0].style.fontSize =
            isMail ? '1.05rem' : '';

        cards[1].style.display =
            isMail || primary === alternate ? 'none' : '';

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

/* NE Phase 10.2 public services */
(function integrateServices(){
    'use strict';
    const api=window.NEPublicApi;
    if(!api || !api.enabled)return;
    const definitions=[
        ['gate-grill','Gate & Grill'],
        ['tent-decoration','Tent House & Decoration'],
        ['tractor-agri','Tractor Service'],
        ['construction-centering','Centering'],
        ['diesel-pump','Diesel Pump']
    ];
    const key=slug=>slug==='centering'?'construction-centering':slug;
    const known=new Map(definitions);
    const home=document.querySelector('#pg-home .home-services .grid');
    const list=document.querySelector('#pg-services .services-list .grid');
    const select=document.querySelector('#s');
    const details=definitions.map(([slug])=>document.getElementById('pg-'+slug)).filter(Boolean);
    if(!home&&!list&&!select&&!details.length)return;
    const records=[];
    const slots=[];
    const node=(tag,css,text)=>{
        const el=document.createElement(tag);
        if(css)el.className=css;
        if(text!==undefined)el.textContent=text;
        return el;
    };
    function status(parent,before){
        if(!parent)return;
        const el=node('div','ne-public-service-status');
        el.setAttribute('role','status');
        el.hidden=true;
        parent.insertBefore(el,before||null);
        slots.push(el);
        return el;
    }
    if(home)status(home.parentNode,home);
    if(list)status(list.parentNode,list);
    if(select)status(select.closest('.quote-field')?.parentNode,select.closest('.quote-field'));
    const detailSlots=new Map(details.map(page=>{
        const w=page.querySelector('.ph .w');
        return [page.id.slice(3),status(w,null)];
    }));
    function announce(message,type){
        for(const el of slots){el.textContent=message;el.dataset.kind=type;el.hidden=!message}
    }
    function validate(result){
        if(!Array.isArray(result.data))throw Error('Invalid service list');
        const seen=new Set(), ids=new Set();
        return result.data.map(row=>{
            if(!row || typeof row.slug!=='string' || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(row.slug) ||
               typeof row.name!=='string' || !row.name.trim() ||
               (typeof row.id!=='string'&&typeof row.id!=='number') ||
               !/^[1-9]\d{0,18}$/.test(String(row.id)) ||
               (typeof row.id==='number'&&!Number.isSafeInteger(row.id)) ||
               (row.description!=null&&typeof row.description!=='string') ||
               seen.has(key(row.slug))||ids.has(String(row.id)))throw Error('Invalid or repeated service');
            seen.add(key(row.slug));ids.add(String(row.id));
            return Object.freeze({id:String(row.id),slug:row.slug,name:row.name.trim(),description:row.description?.trim()||'',page:key(row.slug)});
        });
    }
    function optionValue(record){return known.get(record.page)||'service-id:'+record.id}
    function fillCard(card,row){
        if(!card)return;
        card.hidden=!row;
        if(!row)return;
        card.dataset.serviceId=row.id;
        const title=card.querySelector('h3'),description=card.querySelector('.b p');
        if(title)title.textContent=row.name;
        if(description&&row.description)description.textContent=row.description;
    }
    function newCard(row,onHome){
        const card=node(onHome?'a':'article','sc ne-public-service-new');
        card.dataset.serviceId=row.id;
        const anchor='service-'+row.slug;
        const detailUrl='/services/#'+anchor;
        if(onHome)card.href=detailUrl;
        else card.id=anchor;
        const body=node('div','b');
        body.append(node('h3','',row.name),node('p','',row.description||'Contact us for service details and a quotation.'));
        if(!onHome){
            const actions=node('div','service-actions');
            const quote=node('a','service-quote','Request a Quote');
            quote.href='/?'+new URLSearchParams({service:optionValue(row)}).toString()+'#enquiry';
            actions.append(quote);body.append(actions);
        }
        card.append(body);
        return card;
    }
    function synchronize(rows){
        const byPage=new Map(rows.map(row=>[row.page,row]));
        for(const [slug,legacy] of definitions){
            const row=byPage.get(slug);
            fillCard(home?.querySelector('.sc[data-p="'+slug+'"]'),row);
            const link=list?.querySelector('.sc a[data-p="'+slug+'"]');
            fillCard(link?.closest('.sc'),row);
            const page=details.find(p=>p.id==='pg-'+slug);
            if(page){
                if(row){
                    page.dataset.serviceId=row.id;
                    const title=page.querySelector('.ph h1'),summary=page.querySelector('.ph p');
                    if(title)title.textContent=row.name;
                    if(summary&&row.description)summary.textContent=row.description;
                }
                for(const link of page.querySelectorAll('a[data-quote-service]')){
                    if(!row){
                        link.hidden=true;
                        link.setAttribute('aria-disabled','true');
                        link.removeAttribute('href');
                    }else link.dataset.serviceId=row.id;
                }
            }
            if(row)for(const link of document.querySelectorAll('a[data-quote-service]')){
                if(link.dataset.quoteService===legacy)link.dataset.serviceId=row.id;
            }
        }
        for(const row of rows){
            if(known.has(row.page))continue;
            if(home)home.append(newCard(row,true));
            if(list)list.append(newCard(row,false));
        }
        if(select){
            const previous=select.value;
            const placeholder=node('option','','Choose a service');
            placeholder.value='';placeholder.disabled=true;
            select.replaceChildren(placeholder);
            for(const row of rows){
                const option=node('option','',row.name);
                option.value=optionValue(row);option.dataset.serviceId=row.id;option.dataset.serviceSlug=row.slug;
                select.append(option);
            }
            const requested=new URLSearchParams(location.search).get('service')||'';
            // Existing quotation URLs use the old labels. Also accept service IDs, slugs and names.
            const requestedRow=rows.find(r=>[optionValue(r),r.slug,r.name].includes(requested));
            const preferred=rows.some(r=>optionValue(r)===previous)?previous:requestedRow?optionValue(requestedRow):'';
            select.value=preferred;
            if(!preferred)placeholder.selected=true;
            select.disabled=rows.length===0;
            const submit=select.form?.querySelector('[type="submit"]');
            if(submit&&rows.length===0)submit.disabled=true;
        }
        records.push(...rows);
        announce(rows.length?'':'No services are currently available. Please contact us for assistance.',rows.length?'success':'empty');
        for(const [slug,el] of detailSlots){
            if(el&&!byPage.has(slug)){
                el.textContent='This service is currently unavailable for new enquiries. Please contact us for assistance.';
                el.dataset.kind='empty';el.hidden=false;
            }
        }
        // Update the homepage services count only after a valid response.
        const count=[...document.querySelectorAll('#pg-home .stats .sg > div')].find(el=>el.querySelector('span')?.textContent.trim()==='Services in one place');
        if(count?.querySelector('b'))count.querySelector('b').textContent=String(rows.length);
        const anchor=location.hash.slice(1);
        if(list&&/^service-[a-z0-9-]+$/.test(anchor))document.getElementById(anchor)?.scrollIntoView({block:'center'});
    }
    let phase='loading';
    window.NEPublicServices=Object.freeze({
        get state(){return phase},
        get records(){return records.slice()},
        get selectedId(){return select?.selectedOptions[0]?.dataset.serviceId||null}
    });
    announce('Checking service availability…','loading');
    api.read('services',{onState:event=>{
        if(event.state==='retrying')announce('Reconnecting to check service availability…','loading');
    }}).then(result=>{
        const rows=validate(result);
        synchronize(rows);
        phase=rows.length?'ready':'empty';
        window.dispatchEvent(new CustomEvent('ne:services-ready'));
    }).catch(()=>{
        phase='fallback';
        announce('Live service availability could not be checked. Please contact us to confirm.','error');
    });
})();


/* NE Phase 10.4 public bookings */
(function publicBooking(){
    'use strict';
    const confirmation=document.querySelector('#ok'),floating=document.querySelector('a.wa');
    if(confirmation&&floating&&typeof IntersectionObserver==='function'){
        new IntersectionObserver(entries=>{
            floating.classList.toggle('ne-pb-overlap-hidden',entries.some(entry=>entry.isIntersecting));
        },{threshold:0}).observe(confirmation);
    }
    const api=window.NEPublicApi;
    if(!api?.enabled)return;
    const home=document.querySelector('#pg-home #enquiry');
    const listing=document.querySelector('#pg-services .ph .w');
    const details=[...document.querySelectorAll('.service-detail-page .cta .w')];
    if(!home&&!listing&&!details.length)return;
    const dialog=document.createElement('dialog');
    dialog.id='ne-public-booking';dialog.setAttribute('aria-labelledby','ne-pb-title');
    // All markup is fixed. API/user values are assigned using textContent and DOM properties.
    dialog.innerHTML=`
        <div class="ne-pb-heading">
            <div><h2 id="ne-pb-title">Request a Booking</h2><p>Choose a preferred date. Our team will confirm availability.</p></div>
            <button type="button" class="ne-pb-close" aria-label="Close booking form">×</button>
        </div>
        <form id="ne-pb-form">
            <div class="ne-pb-grid">
                <label>Full Name <span>*</span><input name="full_name" type="text" minlength="2" maxlength="150" autocomplete="name" required placeholder="Your full name" autofocus></label>
                <label>Mobile Number <span>*</span><div class="ne-pb-phone"><span>+91</span><input name="phone" type="tel" inputmode="numeric" pattern="[6-9][0-9]{9}" maxlength="10" autocomplete="tel-national" required placeholder="10-digit mobile number"></div></label>
                <label>Service <span>*</span><select name="service_id" required></select></label>
                <label>Preferred Date <span>*</span><input name="booking_date" type="date" required></label>
                <label class="ne-pb-wide">Service Location <span>*</span><input name="service_location" type="text" maxlength="500" required placeholder="Village, town or work location"></label>
                <label class="ne-pb-wide">Email (optional)<input name="email" type="email" maxlength="255" autocomplete="email" placeholder="Your email address"></label>
                <label class="ne-pb-wide">Requirements (optional)<textarea name="requirement" rows="3" maxlength="2000" placeholder="Tell us about the work"></textarea></label>
            </div>
            <p class="ne-pb-note" role="status" aria-live="polite" hidden></p>
            <div class="ne-pb-actions"><button type="button" class="ne-pb-cancel">Cancel</button><button type="submit" class="btn ne-pb-submit">Submit Booking Request</button></div>
        </form>
        <section class="ne-pb-result" aria-live="polite" hidden>
            <h3>Booking request received</h3><p class="ne-pb-reference"></p>
            <p class="ne-pb-result-status">Pending — our team will contact you to confirm your booking.</p>
            <div class="ne-pb-actions"><button type="button" class="ne-pb-again">New Booking</button><button type="button" class="btn ne-pb-done">Done</button></div>
        </section>`;
    document.body.append(dialog);
    const form=dialog.querySelector('form'),fields=form.elements,select=fields.service_id,date=fields.booking_date;
    const submit=form.querySelector('[type="submit"]'),close=dialog.querySelector('.ne-pb-close'),cancel=dialog.querySelector('.ne-pb-cancel');
    const result=dialog.querySelector('.ne-pb-result'),note=dialog.querySelector('.ne-pb-note');
    let state='idle',opener=null,preferredId='',generation=0;
    const today=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()).reduce((acc,part)=>{acc[part.type]=part.value;return acc},{}); 
    function todayString(){const p=today();return p.year+'-'+p.month+'-'+p.day}
    function feedback(text,kind){note.textContent=text;note.dataset.kind=kind;note.hidden=!text}
    function validId(id){return (typeof id==='string'||(typeof id==='number'&&Number.isSafeInteger(id)))&&/^[1-9]\d{0,18}$/.test(String(id))}
    function readServices(){const serviceState=window.NEPublicServices;return serviceState?.state==='ready'?serviceState.records:[]}
    function fillServices(rows){
        const blank=document.createElement('option');blank.value='';blank.textContent='Choose a service';blank.disabled=true;blank.selected=true;
        select.replaceChildren(blank);
        for(const row of rows){
            const option=document.createElement('option');option.value=String(row.id);option.textContent=row.name;select.append(option);
        }
        select.value=rows.some(r=>String(r.id)===preferredId)?preferredId:'';
        select.disabled=!rows.length;submit.disabled=!rows.length;
    }
    async function refreshServices(ticket){
        const model=window.NEPublicServices;
        if(model?.state==='loading'){
            feedback('Checking service availability…','loading');submit.disabled=true;
            for(let i=0;i<100&&window.NEPublicServices?.state==='loading';i++){
                await new Promise(r=>setTimeout(r,250));
                if(ticket!==generation||!dialog.open||state!=='idle')return;
            }
        }
        if(ticket!==generation||!dialog.open||state!=='idle')return;
        const rows=readServices();fillServices(rows);
        feedback(rows.length?'':'No active services could be confirmed. Please refresh the website or contact us.','error');
    }
    function open(button,id){
        if(dialog.open)return;
        opener=button;preferredId=id||'';
        if(state==='idle'){date.min=todayString();refreshOnOpen()}
        dialog.showModal();
        if(state==='idle')refreshServices(++generation);
    }
    function refreshOnOpen(){form.hidden=false;result.hidden=true;submit.disabled=true;close.disabled=false;cancel.disabled=false;}
    function makeButton(container,detail){
        if(!container)return;
        const button=document.createElement('button');button.type='button';button.className='btn ne-pb-open'+(detail?' g':'');button.textContent='Request a Booking';
        button.addEventListener('click',()=>{
            const page=detail?container.closest('.service-detail-page'):null;
            const activeId=page?.dataset.serviceId||(!detail&&home===container?document.querySelector('#s option:checked')?.dataset.serviceId:'')||'';
            if(detail&&window.NEPublicServices?.state==='ready'&&!activeId)return;
            open(button,activeId);
        });
        container.append(button);
        if(detail){
            const update=()=>{if(window.NEPublicServices?.state==='ready'||window.NEPublicServices?.state==='empty'){button.hidden=!container.closest('.service-detail-page')?.dataset.serviceId;return true}return false};
            if(!update()){let i=0;const timer=setInterval(()=>{if(update()||++i>=100)clearInterval(timer)},250);}
        }
    }
    makeButton(home,false);makeButton(listing,false);details.forEach(el=>makeButton(el,true));
    function closeDialog(){if(state!=='sending')dialog.close()}
    close.addEventListener('click',closeDialog);cancel.addEventListener('click',closeDialog);
    dialog.querySelector('.ne-pb-done').addEventListener('click',closeDialog);
    dialog.addEventListener('cancel',e=>{if(state==='sending')e.preventDefault()});
    dialog.addEventListener('close',()=>{generation++;opener?.focus()});
    dialog.querySelector('.ne-pb-again').addEventListener('click',()=>{
        if(state!=='saved')return;state='idle';form.reset();date.min=todayString();
        form.hidden=false;result.hidden=true;feedback('','');refreshServices(++generation);fields.full_name.focus();
    });
    form.addEventListener('submit',async e=>{
        e.preventDefault();if(state!=='idle')return;
        const payload={full_name:fields.full_name.value.trim(),phone:fields.phone.value.trim(),email:fields.email.value.trim()||null,service_id:select.value,booking_date:date.value,service_location:fields.service_location.value.trim(),requirement:fields.requirement.value.trim()};
        const active=readServices().some(r=>String(r.id)===payload.service_id);
        if(payload.full_name.length<2||payload.full_name.length>150||!/^[6-9]\d{9}$/.test(payload.phone)||!active||!validId(payload.service_id)||!payload.service_location||payload.service_location.length>500||payload.requirement.length>2000||!/^\d{4}-\d{2}-\d{2}$/.test(payload.booking_date)||payload.booking_date<todayString()||(payload.email&&(payload.email.length>255||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email)))){
            feedback('Please enter valid details, an active service and a date from today onwards.','error');return;
        }
        state='sending';form.setAttribute('aria-busy','true');const controls=[...form.querySelectorAll('input,select,textarea,button')].map(el=>[el,el.disabled]);
        controls.forEach(([el])=>el.disabled=true);close.disabled=true;submit.textContent='Submitting…';feedback('Submitting your booking request…','loading');
        function restore(){controls.forEach(([el,was])=>el.disabled=was);close.disabled=false;submit.textContent='Submit Booking Request';form.removeAttribute('aria-busy')}
        try{
            const response=await api.submit('booking',payload);const booking=response?.data;
            if(!validId(booking?.id))throw Error('Unconfirmed booking response');
            restore();state='saved';form.hidden=true;result.hidden=false;
            dialog.querySelector('.ne-pb-reference').textContent='Reference: NE-BKG-'+String(booking.id).padStart(6,'0');
            dialog.querySelector('.ne-pb-result-status').textContent=String(booking.status).toLowerCase()==='pending'?'Pending — our team will contact you to confirm your booking.':'Your request has been received. Contact us to verify its status.';
            feedback('','');
            dialog.querySelector('.ne-pb-done').focus();
        }catch(err){
            restore();
            if(err?.code==='http'&&err.status>=400&&err.status<500&&err.status!==408){
                state='idle';feedback(err.status===429?'Too many requests. Please wait before trying again.':'Booking request was rejected. Check service availability and your details.','error');
            }else{
                state='uncertain';submit.disabled=true;submit.textContent='Submission Status Unknown';feedback('We could not confirm whether the request was saved. Please call us to check before sending another booking.','error');
            }
        }
    });
})();


/* NE Phase 10.5 public reviews */
(function publicReviews(){
    'use strict';
    const page=document.getElementById('pg-reviews');if(!page)return;
    const api=window.NEPublicApi,grid=page.querySelector('.reviews-grid'),summary=page.querySelector('.reviews-summary > span'),open=page.querySelector('#write-review');
    if(!grid||!summary||!open)return;
    const el=(tag,css,text)=>{const node=document.createElement(tag);if(css)node.className=css;if(text!==undefined)node.textContent=text;return node};
    function notice(text,retry=false){
        const box=el('div','ne-review-notice');box.setAttribute('role','status');box.append(el('p','',text));
        if(retry){const b=el('button','ne-pb-cancel','Try Again');b.type='button';b.addEventListener('click',loadReviews);box.append(b)}
        grid.replaceChildren(box);
    }
    function render(rows){
        const cards=[];
        for(const row of rows){
            if(row?.status&&row.status!=='approved')continue;
            const rating=Number(row?.rating);
            if(!row||typeof row.reviewer_name!=='string'||!row.reviewer_name.trim()||typeof row.comment!=='string'||!Number.isInteger(rating)||rating<1||rating>5)throw Error('Unexpected review data');
            const card=el('article','rv'),top=el('div','review-top'),customer=el('div','review-customer'),avatar=el('div','review-avatar',Array.from(row.reviewer_name.trim())[0].toUpperCase());
            avatar.setAttribute('aria-hidden','true');customer.append(el('b','',row.reviewer_name.trim()));
            const stars=el('div','s','★'.repeat(rating)+'☆'.repeat(5-rating));stars.setAttribute('aria-label',rating+' out of 5 stars');
            top.append(avatar,customer,stars);
            const body=el('div','review-body');body.append(el('p','',row.comment));
            if(typeof row.service_name==='string'&&row.service_name.trim())body.append(el('span','review-service',row.service_name.trim()));
            card.append(top,body);cards.push(card);
        }
        summary.textContent=cards.length+' Customer Review'+(cards.length===1?'':'s');
        if(cards.length)grid.replaceChildren(...cards);
        else notice('No approved reviews yet. Be the first to share your experience.');
    }
    let reading=false;
    async function loadReviews(){
        if(reading)return;reading=true;
        summary.textContent='Customer Reviews';notice('Loading customer reviews…');
        try{const response=await api.read('reviews');if(!Array.isArray(response.data))throw Error('Invalid reviews');render(response.data)}
        catch{notice('Customer reviews could not be loaded. Please try again.',true)}
        finally{reading=false}
    }
    if(!api?.enabled){
        notice('Website reviews are currently unavailable. You can rate us on Google.');
        open.disabled=true;return;
    }
    loadReviews();
    const dialog=el('dialog');dialog.id='ne-public-review';dialog.setAttribute('aria-labelledby','ne-pr-title');
    dialog.innerHTML=`
        <div class="ne-pb-heading"><div><h2 id="ne-pr-title">Write a Review</h2><p>Share your experience. Reviews appear after approval.</p></div><button type="button" class="ne-pb-close" aria-label="Close review form">×</button></div>
        <form id="ne-pr-form">
            <div class="ne-pb-grid">
                <label class="ne-pb-wide">Your Name <span>*</span><input name="reviewer_name" type="text" minlength="2" maxlength="150" required autocomplete="name" placeholder="Enter your name" autofocus></label>
                <label class="ne-pb-wide">Service (optional)<select name="service_id"><option value="">General experience</option></select></label>
                <fieldset class="ne-pr-rating ne-pb-wide"><legend>Rating <span>*</span></legend><div class="ne-pr-stars">
                  <label><input type="radio" name="rating" value="1" required><span>1 ★</span></label>
                  <label><input type="radio" name="rating" value="2"><span>2 ★</span></label>
                  <label><input type="radio" name="rating" value="3"><span>3 ★</span></label>
                  <label><input type="radio" name="rating" value="4"><span>4 ★</span></label>
                  <label><input type="radio" name="rating" value="5"><span>5 ★</span></label>
                </div></fieldset>
                <label class="ne-pb-wide">Your Review <span>*</span><textarea name="comment" rows="4" required maxlength="2000" placeholder="Tell us about your experience"></textarea></label>
            </div>
            <p class="ne-pr-service-note" role="status" hidden></p>
            <p class="ne-pb-note" role="status" aria-live="polite" hidden></p>
            <div class="ne-pb-actions"><button type="button" class="ne-pb-cancel">Cancel</button><button type="submit" class="btn">Submit Review</button></div>
        </form>
        <section class="ne-pb-result" aria-live="polite" hidden><h3>Thank you for your feedback!</h3><p>Your review has been submitted and is awaiting approval.</p><div class="ne-pb-actions"><button type="button" class="btn ne-pr-done">Done</button></div></section>`;
    document.body.append(dialog);
    const form=dialog.querySelector('form'),fields=form.elements,select=fields.service_id,submit=form.querySelector('[type="submit"]'),close=dialog.querySelector('.ne-pb-close'),result=dialog.querySelector('.ne-pb-result'),note=dialog.querySelector('.ne-pb-note'),serviceNote=dialog.querySelector('.ne-pr-service-note');
    let state='idle',listGeneration=0,services=[];
    const validId=id=>(typeof id==='string'||(typeof id==='number'&&Number.isSafeInteger(id)))&&/^[1-9]\d{0,18}$/.test(String(id));
    function feedback(text,kind){note.textContent=text;note.dataset.kind=kind;note.hidden=!text}
    async function getServices(){
        const ticket=++listGeneration;serviceNote.hidden=false;serviceNote.textContent='Loading services…';select.disabled=true;
        try{
            const r=await api.read('services');if(ticket!==listGeneration||!dialog.open||state!=='idle')return;
            if(!Array.isArray(r.data)||r.data.some(s=>!validId(s?.id)||typeof s.name!=='string'))throw Error('Invalid services');
            services=r.data;
            const general=el('option','','General experience');general.value='';
            const old=select.value;select.replaceChildren(general);
            for(const row of services){const option=el('option','',row.name);option.value=String(row.id);select.append(option)}
            select.value=services.some(s=>String(s.id)===old)?old:'';
            select.disabled=false;serviceNote.hidden=true;
        }catch{
            if(ticket!==listGeneration||!dialog.open||state!=='idle')return;
            services=[];select.value='';select.disabled=true;
            serviceNote.textContent='Services could not be loaded. You can still submit a general review.';
        }
    }
    open.addEventListener('click',()=>{
        if(dialog.open)return;
        dialog.showModal();
        if(state==='idle')getServices();
    });
    function closeDialog(){if(state!=='sending')dialog.close()}
    close.addEventListener('click',closeDialog);dialog.querySelector('.ne-pb-cancel').addEventListener('click',closeDialog);
    dialog.querySelector('.ne-pr-done').addEventListener('click',()=>{closeDialog();open.textContent='Review Submitted';open.disabled=true});
    dialog.addEventListener('cancel',e=>{if(state==='sending')e.preventDefault()});
    dialog.addEventListener('close',()=>{listGeneration++;if(state==='saved'){open.textContent='Review Submitted';open.disabled=true}else open.focus()});
    form.addEventListener('submit',async e=>{
        e.preventDefault();if(state!=='idle')return;
        const serviceId=select.disabled?null:select.value||null;
        const payload={reviewer_name:fields.reviewer_name.value.trim(),service_id:serviceId,rating:Number(fields.rating.value),comment:fields.comment.value.trim()};
        if(payload.reviewer_name.length<2||payload.reviewer_name.length>150||!Number.isInteger(payload.rating)||payload.rating<1||payload.rating>5||!payload.comment||payload.comment.length>2000||(serviceId&&!services.some(s=>String(s.id)===serviceId))){
            feedback('Enter your name, select a rating and write your review.','error');return;
        }
        state='sending';listGeneration++;serviceNote.hidden=true;
        form.setAttribute('aria-busy','true');
        const controls=[...form.querySelectorAll('input,textarea,select,button')].map(n=>[n,n.disabled]);
        controls.forEach(([n])=>n.disabled=true);close.disabled=true;submit.textContent='Submitting…';feedback('Submitting your review…','loading');
        function restore(){controls.forEach(([n,was])=>n.disabled=was);close.disabled=false;submit.textContent='Submit Review';form.removeAttribute('aria-busy')}
        try{
            const r=await api.submit('review',payload);
            if(!validId(r?.data?.id))throw Error('Unconfirmed review response');
            restore();state='saved';feedback('','');form.hidden=true;result.hidden=false;dialog.querySelector('.ne-pr-done').focus();
            // Do not append this review to the public list. Approval is controlled by the server.
        }catch(err){
            restore();
            if(err?.code==='http'&&err.status>=400&&err.status<500&&err.status!==408){
                state='idle';feedback(err.status===429?'Too many requests. Please wait before trying again.':'The review could not be accepted. Please check your details.','error');
            }else{
                state='uncertain';submit.disabled=true;submit.textContent='Submission Status Unknown';feedback('We could not confirm whether your review was saved. Please check with us before submitting it again.','error');
            }
        }
    });
})();


/* NE Phase 10.6 public gallery */
(function publicGallery(){
    'use strict';
    const api=window.NEPublicApi;if(!api?.enabled)return;
    const home=document.querySelector('#pg-home .home-services .grid');
    const list=document.querySelector('#pg-services .services-list .grid');
    const detailPages=[...document.querySelectorAll('.service-detail-page')];
    const work=document.getElementById('pg-work'),tabs=document.getElementById('gt'),grid=document.getElementById('gal'),featured=document.getElementById('work-featured'),title=document.getElementById('work-title'),count=document.getElementById('work-count');
    if(!home&&!list&&!detailPages.length&&!work)return;
    const entries=[['gate','gate-grill'],['tent','tent-decoration'],['tractor','tractor-agri'],['centering','construction-centering'],['pump','diesel-pump']];
    const keyToSlug=new Map(entries),slugToKey=new Map(entries.map(([a,b])=>[b,a]));
    const canonical=slug=>slug==='centering'?'construction-centering':slug;
    const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e};
    let groups=new Map(),byId=new Map(),categories=[],selected='',state='loading',loading=false;
    const oldSelection=new URLSearchParams(location.search).get('gallery')||tabs?.querySelector('button.on')?.dataset.g||'gate';
    const safeId=id=>(typeof id==='string'||(typeof id==='number'&&Number.isSafeInteger(id)))&&/^[1-9]\d{0,18}$/.test(String(id));
    function safeSource(value){
        if(typeof value!=='string'||!value.trim())return '';
        try{
            const u=new URL(value,location.origin+'/');
            if(u.username||u.password)return '';
            if(u.protocol==='https:'&&u.hostname==='res.cloudinary.com'&&!u.port&&u.pathname.includes('/image/upload/'))return u.href;
            if((u.origin===location.origin||(u.protocol==='https:'&&['nishantenterprise.in','www.nishantenterprise.in'].includes(u.hostname)))&&u.pathname.startsWith('/images/'))return new URL(u.pathname,location.origin).href;
        }catch{}
        return '';
    }
    function validate(result){
        if(!Array.isArray(result.data))throw Error('Invalid gallery data');
        const seen=new Set();
        return result.data.filter(row=>row?.is_active!==false).map(row=>{
            if(!row||!safeId(row.id)||!safeId(row.service_id)||typeof row.service_slug!=='string'||!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(row.service_slug)||typeof row.service_name!=='string'||typeof row.is_main_cover!=='boolean'||typeof row.is_work_cover!=='boolean'||!Object.hasOwn(row,'recent_work_order')||seen.has(String(row.id)))throw Error('Gallery placement fields missing or invalid');
            seen.add(String(row.id));
            const order=row.recent_work_order==null?null:Number(row.recent_work_order);
            if(order!==null&&(!Number.isInteger(order)||order<1||order>4))throw Error('Invalid recent-work order');
            return {id:String(row.id),serviceId:String(row.service_id),slug:canonical(row.service_slug),name:row.service_name,alt:typeof row.alt_text==='string'&&row.alt_text.trim()?row.alt_text.trim():row.service_name+' work photo',src:safeSource(row.image_url),main:row.is_main_cover,work:row.is_work_cover,recent:order,featured:row.is_featured===true};
        }).filter(row=>row.src);
    }
    function message(text){return el('span','ne-gallery-message',text)}
    function photo(row,zoom=false){
        const img=el('img');img.alt=row.alt;img.dataset.galleryId=row.id;img.loading='lazy';img.decoding='async';img.referrerPolicy='no-referrer';
        if(zoom){
            img.tabIndex=0;img.setAttribute('role','button');img.setAttribute('aria-label','View '+row.alt);
            img.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();img.click()}});
        }
        img.src=row.src;return img;
    }
    function single(container,rows,kind){
        const eligible=[...rows.filter(r=>r[kind]),...rows.filter(r=>!r[kind]&&r.featured),...rows.filter(r=>!r[kind]&&!r.featured)];
        if(!container)return;
        const ticket={};container.neRender=ticket;
        function next(i){
            if(container.neRender!==ticket)return;
            if(i>=eligible.length){container.replaceChildren(message(state==='loading'?'Loading photo…':state==='error'?'Photo unavailable':'No photo available'));return}
            const row=eligible[i],img=photo(row,kind==='work');
            img.addEventListener('error',()=>next(i+1),{once:true});container.replaceChildren(img);
        }
        next(0);
    }
    function getRows(id,slug){return id&&byId.has(String(id))?byId.get(String(id)):groups.get(canonical(slug||''))||[]}
    function paintCards(container,isHome){
        if(!container)return;
        for(const card of container.querySelectorAll('.sc')){
            const link=isHome?card:card.querySelector('a[data-p]');
            const slug=link?.dataset.p;
            const id=card.dataset.serviceId;
            let pic=card.querySelector('.pic');
            if(!pic&&id&&card.classList.contains('ne-public-service-new')){
                pic=el('div','pic');card.prepend(pic);
            }
            if(!pic)continue;
            single(pic,getRows(id,slug),'main');
        }
    }
    function paintDetails(){
        for(const page of detailPages){
            const slug=page.id.slice(3),rows=getRows(page.dataset.serviceId,slug);
            single(page.querySelector('.detail-image'),rows,'main');
            const gallery=page.querySelector('.detail-gallery-grid');
            if(!gallery)continue;
            const recent=rows.filter(r=>r.recent!==null).sort((a,b)=>a.recent-b.recent).slice(0,4);
            const images=recent.map(row=>{
                const img=photo(row,true);img.addEventListener('error',()=>img.replaceWith(message('Photo unavailable')),{once:true});return img;
            });
            gallery.replaceChildren(...(images.length?images:[message(state==='loading'?'Loading recent work…':state==='error'?'Recent work could not be loaded.':'No recent work photos selected.')]));
            const link=page.querySelector('a[data-gallery]');
            if(link)link.hidden=state==='ready'&&!rows.length;
        }
    }
    function paintCovers(){paintCards(home,true);paintCards(list,false);paintDetails()}
    window.addEventListener('ne:services-ready',paintCovers);
    function normalizeCategory(k){return keyToSlug.get(k)||canonical(k||'')}
    function showCategory(k,updateUrl=true){
        if(!work||!grid||!featured||!title||!count)return;
        const slug=normalizeCategory(k);const cat=categories.find(c=>c.slug===slug)||categories[0];
        if(!cat){
            selected='';title.textContent='Our Work';count.textContent='0 Photos';featured.hidden=true;grid.replaceChildren(message(state==='loading'?'Loading gallery…':state==='error'?'Gallery could not be loaded.':'No services available.'));return;
        }
        selected=cat.slug;const rows=getRows(cat.id,cat.slug);
        title.textContent=cat.name+' Collection';count.textContent=rows.length+' Photo'+(rows.length===1?'':'s');
        for(const b of tabs?.querySelectorAll('button[data-g]')||[]){const active=normalizeCategory(b.dataset.g)===cat.slug;b.classList.toggle('on',active);b.setAttribute('aria-pressed',String(active))}
        if(updateUrl&&isMultiPage){const u=new URL(location.href);u.searchParams.set('gallery',slugToKey.get(cat.slug)||cat.slug);history.replaceState(null,'',u)}
        if(!rows.length){featured.hidden=true;grid.replaceChildren(message('No photos available for this service yet.'));return}
        featured.hidden=false;
        const imageBox=el('div','featured-image'),info=el('div','featured-info');
        const heading=el('h3','',cat.name),button=el('button','featured-view','View Full Photo ↗');button.type='button';
        info.append(el('span','featured-tag','★ FEATURED WORK'),heading,el('p','','Explore our real work and attention to detail.'),button);
        featured.replaceChildren(imageBox,info);
        single(imageBox,rows,'work');
        const items=rows.map(row=>{const wrap=el('div','p'),img=photo(row,true);wrap.append(img);img.addEventListener('error',()=>wrap.replaceChildren(message('Photo unavailable')),{once:true});return wrap});
        grid.replaceChildren(...items);
    }
    function populateTabs(){
        if(!tabs)return;
        const previous=new Map([...tabs.querySelectorAll('button[data-g]')].map(b=>[normalizeCategory(b.dataset.g),b]));
        const nodes=categories.map(cat=>{
            const old=previous.get(cat.slug);
            if(old){const labels=old.querySelectorAll('span');if(labels.length)labels[labels.length-1].textContent=cat.name;else old.textContent=cat.name;return old}
            const button=el('button','',cat.name);button.type='button';button.dataset.g=slugToKey.get(cat.slug)||cat.slug;return button;
        });
        tabs.replaceChildren(...nodes);
        tabs.onclick=e=>{const button=e.target.closest('button[data-g]');if(button)showCategory(button.dataset.g)};
    }
    function select(key){if(state==='ready')showCategory(key);else selected=normalizeCategory(key)}
    window.NEPublicGallery=Object.freeze({get state(){return state},select});
    async function load(){
        if(loading)return;loading=true;state='loading';
        groups=new Map();byId=new Map();categories=[];paintCovers();
        if(work){featured.hidden=true;grid.replaceChildren(message('Loading gallery…'));count.textContent='';tabs.hidden=true;}
        try{
            const servicesRequest=work?api.read('services').catch(()=>null):Promise.resolve(null);
            const response=await api.read('gallery');const rows=validate(response);
            for(const row of rows){
                if(!groups.has(row.slug))groups.set(row.slug,[]);
                groups.get(row.slug).push(row);
                if(!byId.has(row.serviceId))byId.set(row.serviceId,[]);
                byId.get(row.serviceId).push(row);
            }
            const services=await servicesRequest;
            if(Array.isArray(services?.data)){
                categories=services.data.filter(s=>safeId(s?.id)&&typeof s.slug==='string'&&typeof s.name==='string').map(s=>({id:String(s.id),slug:canonical(s.slug),name:s.name}));
            }else categories=[...groups.entries()].map(([slug,rows])=>({id:rows[0].serviceId,slug,name:rows[0].name}));
            state='ready';paintCovers();
            if(work){tabs.hidden=false;populateTabs();showCategory(selected||oldSelection,false)}
        }catch{
            state='error';paintCovers();
            if(work){
                title.textContent='Our Work';count.textContent='';featured.hidden=true;
                const retry=el('button','btn','Retry Gallery');retry.type='button';retry.addEventListener('click',load);
                const box=el('div','ne-gallery-message');box.append(el('p','','Gallery could not be loaded. Please try again.'),retry);grid.replaceChildren(box);
            }
        }finally{loading=false}
    }
    load();
})();


/* NE Phase 10.7 public business settings */
(function publicBusinessSettings(){
    'use strict';
    const defaults={name:'Nishant Enterprises',tagline:'Your Work, Our Commitment',phone:'+919798667967',alternate:'+917295001770',whatsappDigits:'919798667967',email:'nishantenterprise.in@gmail.com'};
    const mobile=value=>{
        const normalized=typeof value==='string'?value.trim():'';
        if(!/^(?:\+91)?[6-9]\d{9}$/.test(normalized))return '';
        return '+91'+normalized.slice(-10);
    };
    const formatPhone=value=>{const num=mobile(value);return num?'+91 '+num.slice(3,8)+' '+num.slice(8):String(value||'')};
    const safeText=(value,max)=>typeof value==='string'&&value.trim()&&value.trim().length<=max?value.trim():'';
    const httpsUrl=(value,hosts)=>{
        try{if(typeof value!=='string'||value.length>2048)return '';const u=new URL(value);if(u.protocol!=='https:'||u.username||u.password||u.port)return '';if(hosts&&!hosts.some(host=>u.hostname===host||u.hostname.endsWith('.'+host)))return '';return u.href}catch{return ''}
    };
    let current=Object.freeze({...defaults}),state='loading';
    window.NEPublicBusiness=Object.freeze({
        get state(){return state},
        get phone(){return current.phone},
        get alternate(){return current.alternate},
        get whatsappDigits(){return current.whatsappDigits},
        get email(){return current.email},
        formatPhone
    });
    const api=window.NEPublicApi;if(!api?.enabled){state='static';return}
    const text=(selector,value,root=document)=>{const el=root.querySelector(selector);if(el&&value)el.textContent=value};
    const normalizeText=s=>String(s||'').replace(/\s+/g,' ').trim();
    const phoneDigits=s=>String(s||'').replace(/\D/g,'');
    function apply(raw){
        if(!raw||typeof raw!=='object'||Array.isArray(raw))throw Error('Invalid settings');
        const validEmail=safeText(raw.email,255);
        const mapUrl=httpsUrl(raw.google_maps_url,['google.com','google.co.in','maps.app.goo.gl','goo.gl']);
        const name=safeText(raw.business_name,150)||defaults.name,tagline=safeText(raw.tagline,255)||defaults.tagline;
        const phone=mobile(raw.phone)||defaults.phone,alternate=mobile(raw.alternate_phone)||defaults.alternate;
        const whatsapp=mobile(raw.whatsapp_number)||'+'+defaults.whatsappDigits;
        const email=/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(validEmail)?validEmail:defaults.email;
        const address=safeText(raw.address,1000),hours=safeText(raw.opening_hours,500);
        current=Object.freeze({name,tagline,phone,alternate,whatsappDigits:whatsapp.slice(1),email,address,hours,mapUrl});
        // Change destinations; preserve labels on action buttons and WhatsApp message parameters.
        for(const a of document.querySelectorAll('a[href^="tel:"]')){
            const old=a.getAttribute('href').slice(4);
            const number=phoneDigits(old)===phoneDigits(defaults.alternate)?alternate:phone;
            a.href='tel:'+number;
            if(/^[+\d\s()-]+$/.test(a.textContent.trim()))a.textContent=formatPhone(number);
        }
        for(const a of document.querySelectorAll('a[href^="https://wa.me/"]')){
            try{const u=new URL(a.href);u.pathname='/'+current.whatsappDigits;a.href=u.href;a.title='WhatsApp '+formatPhone(whatsapp)}catch{}
        }
        for(const a of document.querySelectorAll('a[href^="mailto:"]')){
            const old=a.getAttribute('href').slice(7).split('?')[0];a.href='mailto:'+email;
            if(a.textContent.trim()===old)a.textContent=email;
        }
        for(const a of document.querySelectorAll('a[href^="https://mail.google.com/mail/"]')){
            try{const u=new URL(a.href);u.searchParams.set('to',email);a.href=u.href}catch{}
        }
        const top=document.querySelectorAll('.top .w > span');
        if(top[2])top[2].textContent='📞 '+formatPhone(phone);
        if(top[1]&&hours)top[1].textContent='🕘 '+hours;
        // NE Homepage Polish v1: keep the original service-area label in the header.
        const brand=document.querySelector('header .brand > span');
        if(brand){
            const node=[...brand.childNodes].find(n=>n.nodeType===3&&n.nodeValue.trim());
            if(node)node.nodeValue=name;
            text('small',tagline,brand);
        }
        const hero=document.querySelector('#pg-home h1');
        if(hero&&hero.textContent.includes(defaults.name))hero.textContent=hero.textContent.replace(defaults.name,name);
        text('.contact-business h2',name);text('.owner-tagline',tagline);
        const footer=document.querySelector('footer .fb');
        if(footer){
            text('b',name,footer);
            for(const n of footer.childNodes)if(n.nodeType===3&&n.nodeValue.includes(defaults.name))n.nodeValue=n.nodeValue.replaceAll(defaults.name,name);
        }
        const thanks=document.querySelector('.reviews-thanks');
        if(thanks)thanks.textContent='Thank you for trusting '+name+'.';
        const rows=document.querySelectorAll('.contact-number-row');
        if(rows[0])text('.contact-number b',formatPhone(phone),rows[0]);
        if(rows[1])text('.contact-number b',formatPhone(alternate),rows[1]);
        text('.contact-email',email);
        const popup=document.querySelectorAll('#md .popup-contact .num');
        if(popup[0])popup[0].textContent=formatPhone(phone);
        if(popup[1])popup[1].textContent=formatPhone(alternate);
        const enquiry=document.querySelector('#ok small');
        if(enquiry){
            const waLabel=formatPhone(whatsapp);
            enquiry.textContent=phone===whatsapp?'Or call / WhatsApp: '+formatPhone(phone):'Call: '+formatPhone(phone)+' · WhatsApp: '+waLabel;
        }
        if(hours){
            const contactHours=document.querySelector('.contact-hours');
            if(contactHours){
                const parts=hours.split(',');const days=parts.shift().trim(),time=parts.join(',').trim();
                text('span',days,contactHours);
                const b=contactHours.querySelector('b');if(b){b.textContent=time;b.hidden=!time}
            }
            text('#pg-contact .ph .w > p','Call, WhatsApp or visit us. '+hours+'.');
        }
        if(address){
            const mapBox=document.querySelector('#business-map');
            const card=mapBox?.closest('.contact-card');if(card)text('p',address,card);
        }
        const foot=document.querySelector('footer .fc');
        if(foot){
            for(const p of foot.querySelectorAll('p')){
                if(address&&p.textContent.trim().startsWith('📍'))p.textContent='📍 '+address;
                if(hours&&p.textContent.trim().startsWith('🕘'))p.textContent='🕘 '+hours;
            }
            const platforms={facebook:['Facebook',['facebook.com']],instagram:['Instagram',['instagram.com']],youtube:['YouTube',['youtube.com','youtu.be']],linkedin:['LinkedIn',['linkedin.com']],twitter:['X / Twitter',['twitter.com','x.com']]};
            const links=[];
            if(raw.social_links&&typeof raw.social_links==='object'&&!Array.isArray(raw.social_links)){
                for(const [key,[label,hosts]] of Object.entries(platforms)){
                    const url=httpsUrl(raw.social_links[key],hosts);
                    if(url){const a=document.createElement('a');a.textContent=label;a.href=url;a.target='_blank';a.rel='noopener noreferrer';links.push(a)}
                }
            }
            const website=httpsUrl(raw.website_url);
            if(website){const a=document.createElement('a');a.textContent='Website';a.href=website;a.target='_blank';a.rel='noopener noreferrer';links.push(a)}
            if(links.length){const group=document.createElement('div');group.className='ne-business-social';group.setAttribute('aria-label','Social media');group.append(...links);foot.append(group)}
        }
        // The short Google Maps link cannot safely be converted into a verified embed.
        // Keep the original embed only when the directions destination is unchanged.
        const directions=document.querySelector('.contact-directions'),mapBox=document.querySelector('#business-map');
        if(mapUrl&&directions){
            const old=directions.href;directions.href=mapUrl;
            if(mapBox&&old!==directions.href){
                const map=new URL(mapUrl);const iframe=mapBox.querySelector('iframe');
                if(iframe&&map.hostname==='www.google.com'&&map.pathname.startsWith('/maps/embed'))iframe.src=mapUrl;
                else mapBox.hidden=true;
            }
        }
        for(const question of document.querySelectorAll('#pg-faq .faq-item')){
            const q=normalizeText(question.querySelector('summary')?.textContent);
            if(address&&q==='Where is Nishant Enterprises located?')text('p','We are located at '+address+'.',question);
            if(hours&&q==='What are your working hours?')text('p',hours+'.',question);
        }
        // Runtime content only. Canonical URLs, metadata, structured data and deployment domain remain unchanged.
    }
    api.read('settings').then(response=>{apply(response.data);state='ready'}).catch(()=>{state='fallback'});
})();
