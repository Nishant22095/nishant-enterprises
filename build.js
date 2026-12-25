const fs = require('node:fs');
const path = require('node:path');

// Project paths
const ROOT = __dirname;
const DIST = path.join(ROOT, 'dist');
const SOURCE = path.join(ROOT, 'index.html');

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
        path.join(ROOT, file),
        path.join(DIST, file)
    );

    console.log(`Copied: ${file}`);
}

// Copy all website images
fs.cpSync(
    path.join(ROOT, 'images'),
    path.join(DIST, 'images'),
    { recursive: true }
);

console.log('Copied: images/');
console.log('All website assets copied successfully.');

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
