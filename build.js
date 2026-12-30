const fs = require('node:fs');
const path = require('node:path');

// Project paths
const ROOT = __dirname;
const FRONTEND = path.join(ROOT, 'frontend');
const ADMIN = path.join(ROOT, 'admin');
const DIST = path.join(ROOT, 'dist');
const SOURCE = path.join(FRONTEND, 'index.html');

// Website domain
const DOMAIN = 'https://nishantenterprise.in';

// Website pages
const PAGES = {
    'home': '/',
    'services': '/services/',
    'gate-grill': '/gate-grill/',
    'tent-decoration': '/tent-decoration/',
    'tractor-agri': '/tractor-agri/',
    'construction-centering': '/construction-centering/',
    'diesel-pump': '/diesel-pump/',
    'about': '/about/',
    'work': '/work/',
    'reviews': '/reviews/',
    'faq': '/faq/',
    'contact': '/contact/'
};

// ===== Individual Page SEO Configuration =====

const SEO = {

    home: {
        title: 'Nishant Enterprises | Gate & Grill, Tent House, Tractor Services in Palamu',
        description: 'Nishant Enterprises in Chhechhauri, Pandwa, Palamu offers gate and grill fabrication, tent decoration, tractor, centering and diesel pump services.'
    },

    services: {
        title: 'Our Services in Pandwa, Palamu | Nishant Enterprises',
        description: 'Explore gate and grill fabrication, tent decoration, tractor services, construction centering and diesel pump services in Pandwa, Palamu, Jharkhand.'
    },

    'gate-grill': {
        title: 'Gate & Grill Fabrication in Pandwa, Palamu | Nishant Enterprises',
        description: 'Get quality iron gates, grills, railings and custom metal fabrication services in Chhechhauri, Pandwa and nearby villages in Palamu.'
    },

    'tent-decoration': {
        title: 'Tent House & Decoration in Pandwa, Palamu | Nishant Enterprises',
        description: 'Tent house and decoration services for weddings, parties, religious functions and other events in Pandwa, Palamu and nearby villages.'
    },

    'tractor-agri': {
        title: 'Tractor & Agri Services in Pandwa, Palamu | Nishant Enterprises',
        description: 'Tractor services for ploughing, sowing, harvesting, land preparation and agricultural transport in Pandwa, Palamu, Jharkhand.'
    },

    'construction-centering': {
        title: 'Construction & Centering Services in Palamu | Nishant Enterprises',
        description: 'Professional centering and shuttering services for roofs, beams and columns in Chhechhauri, Pandwa and nearby villages in Palamu.'
    },

    'diesel-pump': {
        title: 'Diesel Pump Repair & Services in Pandwa | Nishant Enterprises',
        description: 'Diesel water pump repair, servicing, installation and spare parts services in Pandwa, Palamu, Jharkhand.'
    },

    about: {
        title: 'About Us | Nishant Enterprises, Pandwa, Palamu',
        description: 'Learn about Nishant Enterprises, our owner, experience and commitment to providing reliable local services in Chhechhauri, Pandwa, Palamu.'
    },

    work: {
        title: 'Our Work & Photo Gallery | Nishant Enterprises',
        description: 'Explore real work photos of gate and grill fabrication, tent decoration, tractor work, construction centering and diesel pump services.'
    },

    reviews: {
        title: 'Customer Reviews | Nishant Enterprises, Palamu',
        description: 'Read customer feedback about Nishant Enterprises and our local fabrication, decoration, agriculture, construction and diesel pump services.'
    },

    faq: {
        title: 'Frequently Asked Questions | Nishant Enterprises',
        description: 'Find answers to common questions about our services, bookings, quotations, service areas, working hours and contact details.'
    },

    contact: {
        title: 'Contact Us in Pandwa, Palamu | Nishant Enterprises',
        description: 'Contact Nishant Enterprises near Sangam Chowk, Chhechhauri, Pandwa, Palamu. Call or WhatsApp for service enquiries, quotations and bookings.'
    }

};


// NE public API URL. Supply the dedicated HTTPS backend URL via the hosting build environment.
const neAppOrigin = (process.env.NE_APP_ORIGIN || '').trim();
const neBackendOrigin = (process.env.NE_BACKEND_ORIGIN || '').trim();
if (Boolean(neAppOrigin) !== Boolean(neBackendOrigin)) throw new Error('Hosted frontend requires both NE_APP_ORIGIN and NE_BACKEND_ORIGIN');
if (neAppOrigin) {
    const app = new URL(neAppOrigin), backend = new URL(neBackendOrigin);
    if (app.origin !== neAppOrigin || app.protocol !== 'https:' || app.port ||
        (app.hostname !== 'nishantenterprise.in' && !/^[a-z0-9-]+\.netlify\.app$/.test(app.hostname)) ||
        backend.origin !== neBackendOrigin || backend.protocol !== 'https:' || backend.port ||
        !/^[a-z0-9-]+\.up\.railway\.app$/.test(backend.hostname)) {
        throw new Error('Invalid explicit hosted origin');
    }
    if (process.env.NE_PUBLIC_API_BASE_URL) throw new Error('Hosted frontend uses same-origin /api proxy; remove old NE_PUBLIC_API_BASE_URL');
}
const nePublicApiBase = neAppOrigin ? neAppOrigin + '/api' : (process.env.NE_PUBLIC_API_BASE_URL || '').trim().replace(/\/+$|^\s+/g, '');
if (nePublicApiBase) {
    const u = new URL(nePublicApiBase);
    if (u.protocol !== 'https:' || u.username || u.password || u.search || u.hash || u.pathname !== '/api' || ['localhost','127.0.0.1','[::1]'].includes(u.hostname)) {
        throw new Error('NE_PUBLIC_API_BASE_URL must be an HTTPS backend URL ending in /api, with no credentials or query.');
    }
}

// Read original HTML
const html = fs.readFileSync(SOURCE, 'utf8');

console.log('Source HTML loaded successfully.');
console.log('Total website pages:', Object.keys(PAGES).length);
// Extract main content
const mainMatch = html.match(
    /<main\b[^>]*>([\s\S]*?)<\/main>/i
);

if (!mainMatch) {
    throw new Error('Main section not found.');
}

const mainContent = mainMatch[1];

// Identify individual page boundaries
const pagePattern =
    /<div\s+class="pg(?:\s[^"]*)?"\s+id="pg-([^"]+)"\s*>/g;

const matches = [...mainContent.matchAll(pagePattern)];

const pageContents = {};

// Extract each page
matches.forEach((match, index) => {
    const pageId = match[1];
    const start = match.index;

    const end = index + 1 < matches.length
        ? matches[index + 1].index
        : mainContent.length;

   pageContents[pageId] = mainContent
    .slice(start, end)
    .trim();
});

// Verify extracted pages
for (const pageId of Object.keys(PAGES)) {
    if (!pageContents[pageId]) {
        throw new Error(`Page not found: ${pageId}`);
    }

    console.log(`Extracted: ${pageId}`);
}

console.log('All 12 pages extracted successfully.');
// Extract common HTML structure
const mainStart = mainMatch.index;
const mainEnd = mainStart + mainMatch[0].length;

// Everything before main content
const commonHeader = html.slice(0, mainStart);

// Everything after main content
const commonFooter = html.slice(mainEnd);

// Verify common structure
if (!commonHeader.includes('<head') ||
    !commonHeader.includes('<header')) {
    throw new Error('Common header is incomplete.');
}

if (!commonFooter.includes('<footer') ||
    !commonFooter.includes('</html>')) {
    throw new Error('Common footer is incomplete.');
}

console.log('Common header extracted successfully.');
console.log('Common footer extracted successfully.');
console.log('Website template is ready.');

// ===== Generate Individual SEO Tags =====

function escapeHTML(value) {
    return String(value)
        .replace(/&/g, '&amp;')
        .replace(/"/g, '&quot;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
}

function applySEO(template, pageId, pageUrl) {

    const seo = SEO[pageId];

    if (!seo) {
        throw new Error(`SEO configuration missing: ${pageId}`);
    }

    const title = escapeHTML(seo.title);
    const description = escapeHTML(seo.description);
    const canonical = escapeHTML(DOMAIN + pageUrl);

    return template

        // Individual page title
        .replace(
            /<title>[\s\S]*?<\/title>/i,
            () => `<title>${title}</title>`
        )

        // Individual meta description
        .replace(
            /<meta\s+name="description"[^>]*>/i,
            () => `<meta name="description" content="${description}">`
        )

        // Individual canonical URL
        .replace(
            /<link\s+rel="canonical"[^>]*>/i,
            () => `<link rel="canonical" href="${canonical}">`
        )

        // Individual Open Graph title
        .replace(
            /<meta\s+property="og:title"[^>]*>/i,
            () => `<meta property="og:title" content="${title}">`
        )

        // Individual Open Graph description
        .replace(
            /<meta\s+property="og:description"[^>]*>/i,
            () => `<meta property="og:description" content="${description}">`
        )

        // Individual Open Graph URL
        .replace(
            /<meta\s+property="og:url"[^>]*>/i,
            () => `<meta property="og:url" content="${canonical}">`
        );
}

// Create output directory
fs.mkdirSync(DIST, { recursive: true });

// Generate individual HTML pages
for (const [pageId, pageUrl] of Object.entries(PAGES)) {

    // Make individual page visible
    const content = pageContents[pageId].replace(
        /class="pg([^"]*)"/,
        (match, classes) => {
            const list = classes.trim().split(/\s+/)
                .filter(Boolean)
                .filter(name => name !== 'on');

            return `class="pg on${list.length ? ' ' + list.join(' ') : ''}"`;
        }
    );

    // Combine common template and page content
 const pageHTML = (
    applySEO(commonHeader, pageId, pageUrl) +
    '\n<main>\n' +
    content +
    '\n</main>\n' +
    commonFooter
)
.replace(/(src|href)="images\//g, '$1="/images/')
.replace(/href="style\.css"/g, 'href="/style.css"')
.replace(/src="script\.js"/g, 'src="/script.js"')
.replace(/src="public-api\.js"/g, 'src="/public-api.js"')
.replace(/href="#\/([^"]+)"/g, (match, pageId) => {
    return PAGES[pageId]
        ? `href="${PAGES[pageId]}"`
        : match;
})
.replace(/href="#enquiry"/g, 'href="/#enquiry"');

    // Create individual page folder
    const pageFolder = path.join(
        DIST,
        pageUrl.replace(/^\/|\/$/g, '')
    );

    fs.mkdirSync(pageFolder, { recursive: true });

    // Write HTML file
    fs.writeFileSync(
        path.join(pageFolder, 'index.html'),
        pageHTML,
        'utf8'
    );

    console.log(`Generated: ${pageUrl}`);
}

console.log('All 12 HTML pages generated successfully.');
// Copy shared website files
const sharedFiles = [
    'style.css',
    'script.js',
    'robots.txt'
];

for (const file of sharedFiles) {
    fs.copyFileSync(
      path.join(FRONTEND, file),
        path.join(DIST, file)
    );

    console.log(`Copied: ${file}`);
}


/* NE Phase 10.1 public API build */
const nePublicApiSource = fs.readFileSync(path.join(FRONTEND, 'public-api.js'), 'utf8');
const nePublicApiToken = '"" /* NE_PUBLIC_API_BASE */';
if (nePublicApiSource.split(nePublicApiToken).length !== 2) throw new Error('Public API configuration token missing.');
fs.writeFileSync(path.join(DIST, 'public-api.js'), nePublicApiSource.replace(nePublicApiToken, () => JSON.stringify(nePublicApiBase)), 'utf8');
console.log('Copied: public-api.js');

// Copy all website images
fs.cpSync(
    path.join(FRONTEND, 'images'),
    path.join(DIST, 'images'),
    { recursive: true }
);

console.log('Copied: images/');
console.log('All website assets copied successfully.');
// ===== Admin Dashboard Build =====

const adminFiles = [
    'index.html',
    'dashboard.html',
    'reset-password.html',

    'css/admin.css',
    'css/auth.css',
    'css/responsive.css',

    'js/config.js',
    'js/api.js',
    'js/session.js',
    'js/auth.js',
    'js/reset-password.js',
    'js/app.js',
    'js/utils.js',
    'js/components.js',

    'js/pages/dashboard.js',
    'js/pages/enquiries.js',
    'js/pages/bookings.js',
    'js/pages/customers.js',
    'js/pages/services.js',
    'js/pages/gallery.js',
    'js/pages/reviews.js',
    'js/pages/settings.js',
    'js/pages/reports.js',
    'js/pages/employees.js',
    'js/pages/activity-logs.js',
    'js/pages/profile.js'
];

for (const file of adminFiles) {
    const sourceFile = path.join(ADMIN, file);
    const targetFile = path.join(DIST, 'admin', file);

    fs.mkdirSync(path.dirname(targetFile), {
        recursive: true
    });

    fs.copyFileSync(sourceFile, targetFile);

    console.log(`Copied: admin/${file}`);
}

const neAdminConfig = path.join(DIST, 'admin', 'js', 'config.js');
const neAdminToken = '"" /* NE_ADMIN_ORIGIN */';
const neAdminText = fs.readFileSync(neAdminConfig, 'utf8');
if (neAdminText.split(neAdminToken).length !== 2) throw new Error('Admin config token missing');
fs.writeFileSync(neAdminConfig, neAdminText.replace(neAdminToken, () => JSON.stringify(neAppOrigin)), 'utf8');
// Manage only these generated hosting files. Never carry preview noindex into production.
const neRedirectFile = path.join(DIST, '_redirects');
const neHeaderFile = path.join(DIST, '_headers');
const nePreviewHeader = '/*\n  X-Robots-Tag: noindex, nofollow\n';
if (fs.existsSync(neRedirectFile)) {
    const previous = fs.readFileSync(neRedirectFile, 'utf8');
    if (!/^\/api\/\* https:\/\/[a-z0-9-]+\.up\.railway\.app\/api\/:splat 200!\n$/.test(previous)) {
        throw new Error('Unexpected existing _redirects; stop for review');
    }
    fs.unlinkSync(neRedirectFile);
}
if (fs.existsSync(neHeaderFile)) {
    if (fs.readFileSync(neHeaderFile, 'utf8') !== nePreviewHeader) {
        throw new Error('Unexpected existing _headers; stop for review');
    }
    fs.unlinkSync(neHeaderFile);
}
if (neAppOrigin) {
    fs.writeFileSync(neRedirectFile, '/api/* ' + neBackendOrigin + '/api/:splat 200!\n', 'utf8');
    if (neAppOrigin !== DOMAIN) fs.writeFileSync(neHeaderFile, nePreviewHeader, 'utf8');
}
console.log(`Admin Dashboard files copied successfully: ${adminFiles.length}`);

// ===== Automatic Sitemap Generation =====

const sitemap = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',

    ...Object.values(PAGES).map(pageUrl => `
    <url>
        <loc>${DOMAIN}${pageUrl}</loc>
    </url>`),

    '</urlset>'
].join('\n');

fs.writeFileSync(
    path.join(DIST, 'sitemap.xml'),
    sitemap,
    'utf8'
);

console.log(
    `Sitemap generated successfully: ${Object.keys(PAGES).length} URLs`
);
