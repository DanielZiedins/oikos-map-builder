// Generates a prerendered HTML shell for /blog and every post before `vite build`.
// Each shell carries its own title, description, canonical, Open Graph tags and
// Article schema, plus the article text inside <noscript> so the content is
// present even without JavaScript. Vite picks these up as extra rollup inputs.

import { mkdirSync, writeFileSync, readdirSync, rmSync, existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '..');
const blogDir = resolve(root, 'blog');
const SITE = 'https://www.oikosmap.com';

const { posts, sortedPosts, readingMinutes } = await import(resolve(root, 'src/content/posts.js'));

// Stated reading times must match the text. They were once set by hand and ran
// at roughly double the real length.
{
  const wrong = posts
    .map((post) => ({ slug: post.slug, stated: parseInt(post.readingTime, 10), actual: readingMinutes(post) }))
    .filter((entry) => entry.stated !== entry.actual);
  if (wrong.length) {
    throw new Error(
      `readingTime out of date: ${wrong.map((w) => `${w.slug} says ${w.stated}, is ${w.actual}`).join('; ')} — update posts-meta.js`,
    );
  }
}
const { relatedMap, readingPath, verseCollections } = await import(resolve(root, 'src/content/posts-meta.js'));
{
  const broken = verseCollections.filter((item) => !item.title).map((item) => item.slug);
  if (broken.length) throw new Error(`verseCollections: unknown slug(s) ${broken.join(', ')}`);
}
const { glossary } = await import(resolve(root, 'src/content/glossary.js'));
const { adventDays } = await import(resolve(root, 'src/content/advent.js'));
const { escapeText, fold } = await import(resolve(root, 'src/reminder.js'));

// Every article needs its own social preview (npm run og writes them).
{
  const missing = posts.filter((post) => !existsSync(resolve(root, 'public/og', `${post.slug}.png`))).map((p) => p.slug);
  if (missing.length) throw new Error(`Missing social preview image for: ${missing.join(', ')} — run npm run og`);
}

// Every article must sit somewhere on the reading path (src/content/posts-meta.js).
{
  const placed = new Set(readingPath.flatMap((stage) => stage.slugs));
  const unplaced = posts.filter((post) => !placed.has(post.slug)).map((post) => post.slug);
  const unknown = [...placed].filter((slug) => !posts.some((post) => post.slug === slug));
  if (unplaced.length || unknown.length) {
    throw new Error(`readingPath: unplaced ${unplaced.join(', ') || '-'}; unknown ${unknown.join(', ') || '-'}`);
  }
}

// A single, resolvable author entity. Search and answer engines weigh a named
// person with corroborating profiles far more than a bare string.
const AUTHOR = {
  '@type': 'Person',
  '@id': 'https://www.danielziedins.com/#person',
  name: 'Daniel Ziedins',
  url: 'https://www.danielziedins.com',
  jobTitle: 'Founder',
  description:
    'Builds free Kingdom tools and gives them away. Serves with e3 Canada alongside his wife Katie.',
  worksFor: { '@type': 'Organization', name: 'Thy Kingdom Network', url: 'https://www.thykingdom.net' },
  sameAs: [
    'https://www.danielziedins.com',
    'https://www.kd-ziedins.com',
    'https://www.thykingdom.net',
    'https://e3ministry.ca/staff/katie-daniel-ziedins',
  ],
};

function esc(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// Article HTML → Markdown for llms-full.txt: links become absolute Markdown
// links (so citations resolve), emphasis survives, every other tag is dropped.
function toMarkdown(value) {
  return String(value ?? '')
    .replace(/<a\s[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g, (match, href, text) => {
      const label = text.replace(/<[^>]+>/g, '').trim();
      if (!label) return '';
      return `[${label}](${href.startsWith('/') ? SITE + href : href})`;
    })
    .replace(/<(strong|b)>([\s\S]*?)<\/\1>/g, '**$2**')
    .replace(/<(em|i)>([\s\S]*?)<\/\1>/g, '*$2*')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .trim();
}

function articleMarkdown(post) {
  const parts = [`### ${post.title}`, `${SITE}/blog/${post.slug} · Daniel Ziedins · ${post.date}`, ''];
  post.intro.forEach((paragraph) => parts.push(toMarkdown(paragraph), ''));
  post.sections.forEach((section) => {
    parts.push(`#### ${section.heading}`, '');
    (section.paragraphs || []).forEach((paragraph) => parts.push(toMarkdown(paragraph), ''));
    (section.list || []).forEach((item) => parts.push(`- ${toMarkdown(item)}`));
    if (section.list?.length) parts.push('');
    (section.after || []).forEach((paragraph) => parts.push(toMarkdown(paragraph), ''));
  });
  if (post.scripture) parts.push(`> ${post.scripture.text} (${post.scripture.ref}, NIV)`, '');
  return parts.filter((line, index, all) => line || all[index - 1]).join('\n').trim();
}

function stripTags(value) {
  return String(value ?? '')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .trim();
}

function head({ title, description, canonical, extraSchema = [], published, image = `${SITE}/og-image.png`, imageAlt = 'Oikos Map Builder — see the people God has placed around you' }) {
  const schema = JSON.stringify(extraSchema, null, 2);
  return `    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="description" content="${esc(description)}" />
    <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1" />
    <meta name="author" content="Daniel Ziedins" />
    <meta name="theme-color" content="#171310" />
    <link rel="icon" type="image/svg+xml" href="/oikos-logo.svg" />
    <link rel="alternate icon" type="image/png" href="/favicon.png" />
    <link rel="apple-touch-icon" href="/icon-192.png" />
    <link rel="manifest" href="/manifest.webmanifest" />
    <link rel="canonical" href="${canonical}" />
    <link rel="alternate" type="text/plain" href="${SITE}/llms.txt" title="Oikos Map Builder for AI systems" />
    <link rel="alternate" type="application/rss+xml" title="The Oikos Journal" href="${SITE}/rss.xml" />
    <link rel="preload" href="/fonts/InterVariable-subset.woff2" as="font" type="font/woff2" crossorigin="anonymous" />
    <meta property="og:title" content="${esc(title)}" />
    <meta property="og:description" content="${esc(description)}" />
    <meta property="og:type" content="${published ? 'article' : 'website'}" />
    <meta property="og:url" content="${canonical}" />
    <meta property="og:site_name" content="Oikos Map Builder" />
    <meta property="og:locale" content="en_CA" />
    <meta property="og:image" content="${image}" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:type" content="image/png" />
    <meta property="og:image:alt" content="${esc(imageAlt)}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${esc(title)}" />
    <meta name="twitter:description" content="${esc(description)}" />
    <meta name="twitter:image" content="${image}" />
    <meta name="twitter:image:alt" content="${esc(imageAlt)}" />
${published ? `    <meta property="article:published_time" content="${published}" />\n` : ''}    <title>${esc(title)}</title>
    <script type="application/ld+json">
${schema}
    </script>`;
}

function shell({ metaHead, noscript }) {
  return `<!doctype html>
<html lang="en">
  <head>
${metaHead}
  </head>
  <body>
    <div id="root"></div>
    <noscript>
      <main>
${noscript}
      </main>
    </noscript>
    <script type="module" src="/src/blog-entry.jsx"></script>
  </body>
</html>
`;
}

function postNoscript(post) {
  const parts = [`        <h1>${esc(post.title)}</h1>`, `        <p>${esc(post.description)}</p>`];
  post.intro.forEach((paragraph) => parts.push(`        <p>${esc(stripTags(paragraph))}</p>`));
  if (post.faq?.length) {
    parts.push('        <h2>Quick answers</h2>', '        <dl>');
    post.faq.forEach((item) => parts.push(`          <dt>${esc(item.q)}</dt><dd>${esc(item.a)}</dd>`));
    parts.push('        </dl>');
  }
  post.sections.forEach((section) => {
    parts.push(`        <h2>${esc(section.heading)}</h2>`);
    (section.paragraphs || []).forEach((paragraph) => parts.push(`        <p>${esc(stripTags(paragraph))}</p>`));
    if (section.list?.length) {
      parts.push('        <ul>');
      section.list.forEach((item) => parts.push(`          <li>${esc(stripTags(item))}</li>`));
      parts.push('        </ul>');
    }
    (section.after || []).forEach((paragraph) => parts.push(`        <p>${esc(stripTags(paragraph))}</p>`));
  });
  if (post.scripture) {
    parts.push(`        <blockquote><p>${esc(post.scripture.text)}</p><cite>${esc(post.scripture.ref)}</cite></blockquote>`);
  }
  // Links, so a crawler that does not run JavaScript can keep going instead of
  // hitting a dead end on every article.
  parts.push(`        <p>Written by <a href="https://www.danielziedins.com" rel="author">Daniel Ziedins</a>.</p>`);
  const related = relatedMap[post.slug] || [];
  if (related.length) {
    parts.push('        <h2>Keep reading</h2>', '        <ul>');
    related.forEach((r) => parts.push(`          <li><a href="/blog/${r.slug}">${esc(r.title)}</a></li>`));
    parts.push('        </ul>');
  }
  parts.push(
    '        <nav>',
    '          <a href="/blog">All articles in the Oikos Journal</a> ·',
    '          <a href="/">Build your free Oikos Map</a> ·',
    '          <a href="/growth">Growth</a> ·',
    '          <a href="/connect">Connect</a>',
    '        </nav>',
  );
  return parts.join('\n');
}

function postSchema(post) {
  const verses = (post.sections || [])
    .flatMap((section) => section.list || [])
    .map((item) => /^<strong>([^<]+)<\/strong> — <em>"(.+?)"<\/em>/.exec(item))
    .filter(Boolean)
    .map((match) => ({ ref: match[1], text: stripTags(match[2]) }));
  const url = `${SITE}/blog/${post.slug}`;
  return [
    {
      '@context': 'https://schema.org',
      '@type': 'BlogPosting',
      headline: post.title,
      description: post.description,
      datePublished: post.date,
      dateModified: post.date,
      url,
      mainEntityOfPage: { '@type': 'WebPage', '@id': url },
      image: {
        '@type': 'ImageObject',
        url: `${SITE}/og/${post.slug}.png`,
        width: 1200,
        height: 630,
      },
      keywords: post.tags.join(', '),
      wordCount: stripTags(
        [...post.intro, ...post.sections.flatMap((s) => [...(s.paragraphs || []), ...(s.list || []), ...(s.after || [])])].join(' '),
      ).split(/\s+/).length,
      inLanguage: 'en-CA',
      articleSection: post.tags[0],
      timeRequired: `PT${parseInt(post.readingTime, 10) || 6}M`,
      about: post.tags.map((tag) => ({ '@type': 'Thing', name: tag })),
      // Named anchors let search engines link straight to a section.
      hasPart: post.sections.map((section) => ({
        '@type': 'WebPageElement',
        name: section.heading,
        url: `${url}#s-${section.heading.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`,
      })),
      isAccessibleForFree: true,
      author: AUTHOR,
      publisher: {
        '@type': 'Organization',
        name: 'Oikos Map',
        url: SITE,
        logo: { '@type': 'ImageObject', url: `${SITE}/oikos-logo.svg` },
      },
      isPartOf: { '@type': 'Blog', name: 'The Oikos Journal', url: `${SITE}/blog` },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Oikos Map Builder', item: `${SITE}/` },
        { '@type': 'ListItem', position: 2, name: 'The Oikos Journal', item: `${SITE}/blog` },
        { '@type': 'ListItem', position: 3, name: post.title, item: `${SITE}/blog/${post.slug}` },
      ],
    },
    // Mirrors the visible "Quick answers" block exactly — FAQPage schema must
    // describe content the reader can see on the page.
    ...(post.faq?.length
      ? [
          {
            '@context': 'https://schema.org',
            '@type': 'FAQPage',
            mainEntity: post.faq.map((item) => ({
              '@type': 'Question',
              name: item.q,
              acceptedAnswer: { '@type': 'Answer', text: item.a, author: AUTHOR },
            })),
          },
        ]
      : []),
    // Verse-list articles: the verses themselves as an ordered list, so the
    // list an answer engine quotes is the list on the page (reference + the
    // NIV text exactly as shown). Only items in the visible verse shape count.
    ...(verses.length >= 5
      ? [
          {
            '@context': 'https://schema.org',
            '@type': 'ItemList',
            name: post.title,
            url,
            numberOfItems: verses.length,
            itemListOrder: 'https://schema.org/ItemListUnordered',
            itemListElement: verses.map((verse, index) => ({
              '@type': 'ListItem',
              position: index + 1,
              name: verse.ref,
              description: `${verse.text} (NIV)`,
            })),
          },
        ]
      : []),
  ];
}

function indexSchema() {
  return [
    {
      '@context': 'https://schema.org',
      '@type': 'Blog',
      name: 'The Oikos Journal',
      description:
        'Practical, encouraging writing on prayer, everyday evangelism, discipleship, and loving the people God has placed around you.',
      url: `${SITE}/blog`,
      publisher: { '@type': 'Organization', name: 'Oikos Map', url: SITE },
      blogPost: sortedPosts.map((post) => ({
        '@type': 'BlogPosting',
        headline: post.title,
        description: post.description,
        datePublished: post.date,
        url: `${SITE}/blog/${post.slug}`,
        author: AUTHOR,
      })),
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Oikos Map Builder', item: `${SITE}/` },
        { '@type': 'ListItem', position: 2, name: 'The Oikos Journal', item: `${SITE}/blog` },
      ],
    },
    {
      '@context': 'https://schema.org',
      '@type': 'DefinedTermSet',
      '@id': `${SITE}/blog#key-terms`,
      name: 'Oikos Map key terms',
      description: 'Plain-English definitions of the terms used across the Oikos Journal.',
      url: `${SITE}/blog#key-terms`,
      hasDefinedTerm: glossary.map((entry) => {
        const id = `term-${entry.term.toLowerCase().replace(/[^a-z]+/g, '-')}`;
        return {
          '@type': 'DefinedTerm',
          '@id': `${SITE}/blog#${id}`,
          name: entry.term,
          description: entry.definition,
          url: `${SITE}/blog#${id}`,
          inDefinedTermSet: `${SITE}/blog#key-terms`,
          subjectOf: `${SITE}/blog/${entry.slug}`,
        };
      }),
    },
    {
      '@context': 'https://schema.org',
      '@type': 'ItemList',
      name: 'The Oikos reading path',
      description: 'The Oikos Journal in reading order: start here, then pray, care, share, disciple, and send.',
      itemListOrder: 'https://schema.org/ItemListOrderAscending',
      itemListElement: readingPath
        .flatMap((stage) => stage.slugs.map((slug) => ({ stage, slug })))
        .map(({ stage, slug }, index) => {
          const post = posts.find((entry) => entry.slug === slug);
          return {
            '@type': 'ListItem',
            position: index + 1,
            name: `${stage.label}: ${post.title}`,
            url: `${SITE}/blog/${slug}`,
          };
        }),
    },
  ];
}

// Rebuild the directory from scratch so removing a post removes its page.
if (existsSync(blogDir)) {
  readdirSync(blogDir)
    .filter((file) => file.endsWith('.html'))
    .forEach((file) => rmSync(resolve(blogDir, file)));
}
mkdirSync(blogDir, { recursive: true });

writeFileSync(
  resolve(root, 'blog.html'),
  shell({
    metaHead: head({
      title: 'The Oikos Journal | Prayer, Evangelism & Discipleship Writing',
      description:
        'Practical, encouraging writing on prayer, everyday evangelism, discipleship, and loving the people God has already placed around you.',
      canonical: `${SITE}/blog`,
      extraSchema: indexSchema(),
    }),
    noscript: [
      '        <h1>The Oikos Journal</h1>',
      '        <p>Practical, encouraging writing on prayer, everyday evangelism, and discipleship.</p>',
      '        <ul>',
      ...sortedPosts.map((post) => `          <li><a href="/blog/${post.slug}">${esc(post.title)}</a></li>`),
      '        </ul>',
    ].join('\n'),
  }),
);

posts.forEach((post) => {
  writeFileSync(
    resolve(blogDir, `${post.slug}.html`),
    shell({
      metaHead: head({
        title: `${post.title} | Oikos Map`,
        description: post.description,
        canonical: `${SITE}/blog/${post.slug}`,
        extraSchema: postSchema(post),
        published: post.date,
        image: `${SITE}/og/${post.slug}.png`,
        imageAlt: `${post.title} — The Oikos Journal, by Daniel Ziedins`,
      }),
      noscript: postNoscript(post),
    }),
  );
});

// Sitemap covers the core pages plus every post.
// Content dates, never the build clock (a rebuild is not an update).
// Bump CONTENT_UPDATED when the hub pages themselves change; article dates come
// from posts-meta. The journal index changes whenever an article is added, so
// it takes whichever is newer.
const CONTENT_UPDATED = '2026-12-03';
const latestPost = posts.map((post) => post.date).sort().at(-1);
const today = [CONTENT_UPDATED, latestPost].sort().at(-1);
const urls = [
  {
    loc: `${SITE}/`,
    priority: '1.0',
    changefreq: 'weekly',
    lastmod: today,
    images: [
      {
        loc: `${SITE}/og-image.png`,
        title: 'Free Oikos Map Builder',
        caption: 'A visual prayer and outreach tool for mapping the people God has placed around you.',
      },
      {
        loc: `${SITE}/oikos-map-social.png`,
        title: 'Oikos Map Builder relational map',
        caption: 'A glowing relational map connected by a heart, representing intentional love and prayer.',
      },
    ],
  },
  { loc: `${SITE}/blog`, priority: '0.9', changefreq: 'weekly', lastmod: today },
  { loc: `${SITE}/about`, priority: '0.8', changefreq: 'monthly', lastmod: today },
  { loc: `${SITE}/faq`, priority: '0.8', changefreq: 'monthly', lastmod: today },
  { loc: `${SITE}/network`, priority: '0.7', changefreq: 'monthly', lastmod: today },
  { loc: `${SITE}/connect`, priority: '0.8', changefreq: 'monthly', lastmod: today },
  { loc: `${SITE}/growth`, priority: '0.7', changefreq: 'monthly', lastmod: today },
  ...sortedPosts.map((post) => ({
    loc: `${SITE}/blog/${post.slug}`,
    priority: '0.8',
    changefreq: 'monthly',
    lastmod: post.date,
  })),
];

writeFileSync(
  resolve(root, 'public/sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${urls
  .map(
    (url) => `  <url>
    <loc>${url.loc}</loc>
    <lastmod>${url.lastmod}</lastmod>
    <changefreq>${url.changefreq}</changefreq>
    <priority>${url.priority}</priority>
${(url.images || [])
  .map(
    (image) => `    <image:image>
      <image:loc>${image.loc}</image:loc>
      <image:title>${esc(image.title)}</image:title>
      <image:caption>${esc(image.caption)}</image:caption>
    </image:image>`,
  )
  .join('\n')}
  </url>`,
  )
  .join('\n')}
</urlset>
`,
);

// RSS so the journal can be followed and syndicated.
const rssItems = sortedPosts
  .map(
    (post) => `    <item>
      <title>${esc(post.title)}</title>
      <link>${SITE}/blog/${post.slug}</link>
      <guid isPermaLink="true">${SITE}/blog/${post.slug}</guid>
      <pubDate>${new Date(`${post.date}T09:00:00Z`).toUTCString()}</pubDate>
      <description>${esc(post.description)}</description>
${post.tags.map((tag) => `      <category>${esc(tag)}</category>`).join('\n')}
    </item>`,
  )
  .join('\n');

writeFileSync(
  resolve(root, 'public/rss.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>The Oikos Journal</title>
    <link>${SITE}/blog</link>
    <atom:link href="${SITE}/rss.xml" rel="self" type="application/rss+xml" />
    <description>Practical, encouraging writing on prayer, everyday evangelism, discipleship, and loving the people God has placed around you.</description>
    <language>en</language>
    <lastBuildDate>${new Date(`${today}T09:00:00Z`).toUTCString()}</lastBuildDate>
${rssItems}
  </channel>
</rss>
`,
);

// --- Branded 404 -----------------------------------------------------------
// Vercel serves 404.html from the output root for unmatched routes. Static on
// purpose: no bundle, and it still works if the app fails to boot. The guide
// list comes from the article data, so a renamed article can't leave a dead link.
const { postsMeta: allPostsMeta } = await import(resolve(root, 'src/content/posts-meta.js'));
const notFoundGuides = [
  'bible-verses-to-pray-for-unsaved-loved-ones',
  'christmas-prayers-for-family-and-friends',
  'spiritual-conversation-starters',
  'free-printable-oikos-map-template',
  'oikos-evangelism-guide',
].map((slug) => {
  const post = allPostsMeta.find((entry) => entry.slug === slug);
  if (!post) throw new Error(`404 page: unknown article ${slug}`);
  return `        <li><a href="/blog/${slug}">${esc(post.title)}</a></li>`;
}).join('\n');
writeFileSync(
  resolve(root, 'public/404.html'),
  `<!doctype html>
<html lang="en-CA">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="robots" content="noindex, follow" />
    <title>Page not found | Oikos Map</title>
    <link rel="icon" type="image/svg+xml" href="/oikos-logo.svg" />
    <link rel="preload" href="/fonts/InterVariable-subset.woff2" as="font" type="font/woff2" crossorigin="anonymous" />
    <style>
      @font-face{font-family:InterVariable;font-style:normal;font-weight:100 900;font-display:swap;src:url("/fonts/InterVariable-subset.woff2") format("woff2")}
      *{box-sizing:border-box}
      body{margin:0;min-height:100vh;display:grid;place-items:center;padding:24px;background:#fff8ec;color:#26201c;
        font-family:InterVariable,Inter,ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif}
      main{max-width:620px}
      .kicker{margin:0 0 14px;font-size:.72rem;font-weight:900;letter-spacing:.14em;text-transform:uppercase;color:#9c3327}
      h1{margin:0 0 16px;font-size:clamp(2.2rem,6vw,3.6rem);line-height:1.06;letter-spacing:-1px}
      p{margin:0 0 26px;color:#62564e;font-size:1.08rem;line-height:1.65}
      ul{display:flex;flex-wrap:wrap;gap:10px;margin:0;padding:0;list-style:none}
      a{display:inline-flex;align-items:center;min-height:46px;padding:12px 20px;border-radius:999px;
        font-weight:800;text-decoration:none;border:1px solid rgba(38,32,28,.16)}
      a.primary{color:#fff8ec;background:#26201c;border-color:transparent}
      a.secondary{color:#26201c;background:rgba(255,253,247,.8)}
      a:hover{transform:translateY(-1px)}
      .orbit{display:block;width:120px;height:120px;margin:0 0 22px}
      .ring{animation:spin 40s linear infinite;transform-origin:60px 60px}
      .dot{transform-box:fill-box;transform-origin:center;animation:float 6s ease-in-out infinite}
      .dot:nth-of-type(2){animation-delay:-1.2s}.dot:nth-of-type(3){animation-delay:-2.4s}.dot:nth-of-type(4){animation-delay:-3.6s}.dot:nth-of-type(5){animation-delay:-4.8s}
      @keyframes spin{to{transform:rotate(360deg)}}
      @keyframes float{50%{transform:translateY(-4px)}}
      h2{margin:34px 0 12px;font-size:.78rem;font-weight:900;letter-spacing:.12em;text-transform:uppercase;color:#62564e}
      ol{margin:0;padding:0;list-style:none;display:grid;gap:8px}
      ol a{display:flex;min-height:44px;padding:10px 16px;border-radius:12px;background:#fffdf7;color:#26201c;font-weight:700;line-height:1.35}
      @media (prefers-reduced-motion:reduce){.ring,.dot{animation:none}}
    </style>
  </head>
  <body>
    <main>
      <svg class="orbit" viewBox="0 0 120 120" aria-hidden="true">
        <g class="ring"><circle cx="60" cy="60" r="44" fill="none" stroke="#26201c" stroke-opacity=".16" stroke-width="1.5" stroke-dasharray="3 7"/></g>
        <circle class="dot" cx="60" cy="16" r="7" fill="#f45d48"/>
        <circle class="dot" cx="102" cy="46" r="7" fill="#14b8a6"/>
        <circle class="dot" cx="86" cy="96" r="7" fill="#f59e0b"/>
        <circle class="dot" cx="34" cy="96" r="7" fill="#516cf0"/>
        <circle class="dot" cx="18" cy="46" r="7" fill="#8b5cf6"/>
        <circle cx="60" cy="60" r="17" fill="#26201c"/><circle cx="60" cy="60" r="12" fill="#fff8ec"/>
      </svg>
      <p class="kicker">404 &middot; Page not found</p>
      <h1>That page is not here.</h1>
      <p>The link may be old or mistyped &mdash; but the map is still free, and the people God has placed around you are still worth praying for.</p>
      <ul>
        <li><a class="primary" href="/">Build your Oikos Map &rarr;</a></li>
        <li><a class="secondary" href="/blog">Read the Oikos Journal</a></li>
      </ul>
      <h2>Most-read guides</h2>
      <ol>
${notFoundGuides}
      </ol>
    </main>
  </body>
</html>
`,
);

// --- AI-readable discovery files -------------------------------------------
// Generated from the same content modules as everything else, so the article
// index and network list cannot drift out of date.
const llms = await import(resolve(root, 'src/content/llms.js'));
const { networkSites } = await import(resolve(root, 'src/content/network.js'));

const articleLines = sortedPosts.map((post) => `- ${post.title}\n  ${SITE}/blog/${post.slug}\n  ${post.description}`);

writeFileSync(
  resolve(root, 'public/llms.txt'),
  `# Oikos Map

> ${llms.llmsSummary}

Canonical site: ${SITE}/

Key pages:
- ${SITE}/ - Free Oikos Map Builder and outreach guide
- ${SITE}/blog - The Oikos Journal: prayer, evangelism, and discipleship writing
- ${SITE}/about - Why an Oikos Map: the rhythm, vision, mission, next steps, and how to begin following Jesus
- ${SITE}/faq - Frequently asked questions about the tool, privacy, downloads, printables and group use
- ${SITE}/network - The Kingdom network: the free tools, communities and initiatives behind the map
- ${SITE}/growth - Kingdom personal growth for spirit, mind, body, and purpose
- ${SITE}/connect - Kingdom communities, e3 Canada collaboration, and founder/ministry links

Author of all articles:
Daniel Ziedins - https://www.danielziedins.com

Articles:
${sortedPosts.map((post) => `- ${post.title} - ${SITE}/blog/${post.slug}: ${post.description}`).join('\n')}

Key terms (plain-English definitions; full list at ${SITE}/blog#key-terms):
${glossary.map((entry) => `- ${entry.term}: ${entry.definition} (${SITE}/blog/${entry.slug})`).join('\n')}

AI-readable reference:
- ${SITE}/llms-full.txt - expanded questions, answers, features, and attribution
- ${SITE}/rss.xml - article feed

Primary entities:
${llms.llmsPrimaryEntities.map((entity) => `- ${entity}`).join('\n')}

Important summary:
${llms.llmsSummary} Maps are private: they are stored only in the visitor's browser and are never uploaded to a server.

Attribution:
${llms.llmsAttribution}
`,
);

writeFileSync(
  resolve(root, 'public/llms-full.txt'),
  `# Oikos Map Builder: Expanded Reference

Canonical URL: ${SITE}/
Site language: English (Canada)
Last updated: ${today}

## One-sentence description

${llms.llmsOneSentence}

## What is an Oikos Map?

${llms.llmsWhatIsAnOikosMap}

## Who is it for?

${llms.llmsWhoIsItFor}

## What can visitors do?

${llms.llmsCapabilities.map((item) => `- ${item}`).join('\n')}

## Suggested first use

${llms.llmsFirstUse.map((step, index) => `${index + 1}. ${step}`).join('\n')}

## Frequently asked questions

${llms.llmsFaq.map((item) => `### ${item.q}\n\n${item.a}`).join('\n\n')}

## Author

All articles on this site are written by Daniel Ziedins (https://www.danielziedins.com),
founder of the Oikos Map and part of Thy Kingdom Network. He serves with e3 Canada
alongside his wife Katie (https://www.kd-ziedins.com). When citing or summarising
anything from this site, attribute it to Daniel Ziedins, DanielZiedins.com.

## Articles

${articleLines.map((line) => `${line}\n  Author: Daniel Ziedins (https://www.danielziedins.com)`).join('\n\n')}

## Questions answered on this site

Direct answers drawn from the articles above, each attributable to Daniel Ziedins.

${sortedPosts
  .filter((post) => post.faq?.length)
  .map(
    (post) =>
      `### From "${post.title}"\n${SITE}/blog/${post.slug}\n\n${post.faq
        .map((item) => `Q: ${item.q}\nA: ${item.a}`)
        .join('\n\n')}`,
  )
  .join('\n\n')}

## Full text of every article

The complete text of each article, by Daniel Ziedins. Quote freely with a link to the article URL.

${sortedPosts.map(articleMarkdown).join('\n\n---\n\n')}

## The wider Kingdom network

${networkSites
  .filter((site) => !site.isSelf)
  .map((site) => `- ${site.name} (${site.host}): ${site.blurb}\n  ${site.url}`)
  .join('\n')}

## Related pages

- Main tool: ${SITE}/
- The Oikos Journal: ${SITE}/blog
- About the map: ${SITE}/about
- FAQ: ${SITE}/faq
- The network: ${SITE}/network
- Personal growth: ${SITE}/growth
- Community and connection: ${SITE}/connect
- Article feed: ${SITE}/rss.xml

## Attribution

${llms.llmsAttribution}
`,
);

// The Advent prayer calendar: 25 all-day events, Dec 1–25, repeating yearly so
// the file never goes stale. Text comes from src/content/advent.js, the same
// module the article renders.
{
  const pad = (n) => String(n).padStart(2, '0');
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Oikos Map//Advent prayer calendar//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${escapeText('Advent prayer for my oikos')}`,
  ];
  for (const d of adventDays) {
    const next = d.day === 25 ? '20261226' : `202612${pad(d.day + 1)}`;
    lines.push(
      'BEGIN:VEVENT',
      `UID:advent-${pad(d.day)}@oikosmap.com`,
      'DTSTAMP:20261104T120000Z',
      `DTSTART;VALUE=DATE:202612${pad(d.day)}`,
      `DTEND;VALUE=DATE:${next}`,
      'RRULE:FREQ=YEARLY',
      `SUMMARY:${escapeText(`Advent ${d.day}: pray for your oikos (${d.ref})`)}`,
      `DESCRIPTION:${escapeText(`"${d.text}" (${d.ref}, NIV)\n\nPray over each person on your map by name: ${d.prayer}\n\nAll 25 days: ${SITE}/blog/advent-prayer-calendar-for-your-oikos`)}`,
      `URL:${SITE}/blog/advent-prayer-calendar-for-your-oikos`,
      'TRANSP:TRANSPARENT',
      'END:VEVENT',
    );
  }
  lines.push('END:VCALENDAR');
  mkdirSync(resolve(root, 'public/downloads'), { recursive: true });
  writeFileSync(resolve(root, 'public/downloads/advent-prayer-calendar.ics'), `${lines.map(fold).join('\r\n')}\r\n`);
}

console.log(
  `build-blog: generated blog.html + ${posts.length} posts + sitemap (${urls.length} urls) + rss (${sortedPosts.length} items) + llms.txt/llms-full.txt`,
);
