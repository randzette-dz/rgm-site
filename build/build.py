#!/usr/bin/env python3
"""Builds one real HTML page per address from v2/rgm.js (text, titles) and v2/rgm.css (design).
Edit v2/rgm.js or v2/rgm.css, then run:  python3 build/build.py
Do not edit the generated files by hand: index.html, 404.html, sitemap.xml, robots.txt, site.js, work/, and the page folders."""
import datetime, hashlib, html, json, os, re, subprocess
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); os.chdir(ROOT)
SITE = 'https://randamahfouz.com'
CDN = 'https://cdn.jsdelivr.net/gh/randzette-dz/rgm-site@main/v2/'
PATH = {'centre': '/', 'explore': '/work/', 'about': '/about/', 'contact': '/contact/', 'logo': '/logo-design/', 'identity': '/brand-identity/',
        'refresh': '/logo-refresh/', 'gqs': '/work/gqs/', 'hns': '/work/hns-legal/', 'middleside': '/work/middleside/', 'arteme': '/work/domaine-darteme/',
        'grey': '/work/grey-security/', 'spoffi': '/work/spoffi/', 'koubaba': '/work/koubaba/'}
NAME = {'gqs': 'GQS', 'hns': 'HNS Legal', 'middleside': 'MiddleSide', 'arteme': 'Domaine d’Artème', 'grey': 'Grey Security', 'spoffi': 'Spoffi', 'koubaba': 'Koubaba'}
esc = lambda s: html.escape(s, quote=True)

src = open('v2/rgm.js', encoding='utf-8').read()
i = src.index('R.innerHTML=') + len('R.innerHTML=')
markup, end = json.JSONDecoder(strict=False).raw_decode(src[i:].replace('\\/', '/').replace("\\'", "'"))
META = json.loads(re.search(r'^  var META = (\{.*\});$', src, re.M)[1])
assert set(META) == set(PATH), 'pages and addresses do not match'

# ---------- script: the same behaviour, for pages that are already written in the HTML
js = src[src.index('\n(function () {'):].strip()
assert js.endswith('})();\n\n})();'); js = js[:-len('\n\n})();')]
def swap(a, b):
    global js
    assert js.count(a) == 1, ('rgm.js changed, update build.py', a, js.count(a)); js = js.replace(a, b)
swap(re.search(r'^  function cur\(\) .*$', js, re.M)[0], "  function cur() { return ROOT.getAttribute('data-page'); }")
swap(re.search(r'^  var META = .*$\n', js, re.M)[0], '')
swap("  } else window.addEventListener('hashchange', route);", '  }')
swap(" window.scrollTo(0, 0); meta(h);", '')if " window.scrollTo(0, 0); meta(h);" in js else swap("window.scrollTo(0, 0); meta(h);", '')
a = re.search(r"^    var box = ROOT\.querySelector\('\.orbit'\).*$", js, re.M)[0]; swap(a, a + '\n    if (!box) return;')
swap("  ['f-email', 'f-msg'].forEach(", "  if (form) ['f-email', 'f-msg'].forEach(")
swap("  form.addEventListener('submit'", "  if (form) form.addEventListener('submit'")
swap("  byId('again').addEventListener", "  if (form) byId('again').addEventListener")
js += "\n/* a package chosen on another page arrives as ?pkg=logo */\n(function () { var k = new URLSearchParams(location.search).get('pkg'), p = k && document.getElementById('pkg-' + k); if (p) p.checked = true; })();\n"
open('site.js', 'w', encoding='utf-8').write(js)
subprocess.run(['node', '--check', 'site.js'], check=True)
ver = lambda f: hashlib.md5(open(f, 'rb').read()).hexdigest()[:8]

# ---------- markup: cut into shell + one section per page
symbols = {m[1]: m[0] for m in re.finditer(r'<symbol id="([^"]+)".*?</symbol>', markup, re.S)}
top = markup[:markup.index('<svg width="0"')]
body = markup[markup.index('<main class="frame">') + len('<main class="frame">'):]
foot = body[body.index('  <div class="foot mono">'):]
parts = re.split(r'<section class="page" data-page="(\w+)" hidden>', body[:body.index('  <div class="foot mono">')])
sheets = dict(zip(parts[1::2], parts[2::2])); assert set(sheets) == set(PATH), set(sheets) ^ set(PATH)

def links(h):
    h = re.sub(r'<a\b[^>]*>', lambda m: re.sub(r'href="#(\w+)"', lambda k: 'href="%s%s"' % (PATH[k[1]], ('?pkg=' + re.search(r'data-pkg="(\w+)"', m[0])[1]) if 'data-pkg' in m[0] and k[1] == 'contact' else '') if k[1] in PATH else k[0], m[0]), h)
    h = h.replace(CDN, '/v2/'); assert 'jsdelivr' not in h
    for n in re.findall(r'src="/(v2/[^"]+)"', h): assert os.path.exists(n), n
    return re.sub(r'(?<=\S)<br>', ' <br>', h)

PICS = json.load(open('build/pictures.json'))  # smaller WebP copies of every picture, in v2/w/
def light(h):
    def img(m):
        tag = m[0]; u = re.search(r' src="([^"]+)"', tag)[1]; p = PICS.get(u)
        if not p: return tag
        if len(p['set']) == 1: return tag.replace(' src="%s"' % u, ' src="%s"' % p['set'][0][1])
        return tag.replace(' src="%s"' % u, ' src="%s" srcset="%s" sizes="%s"' % (u, ', '.join('%s %dw' % (f, w) for w, f in p['set']), p['sizes'])).replace('<img src', '<img decoding="async" src', 1)
    def source(m):
        p = PICS.get(m[2]); return m[0] if not p else '%ssrcset="%s" sizes="(max-width: 600px) 90vw, 100vw"' % (m[1], ', '.join('%s %dw' % (f, w) for w, f in p['set']))
    return re.sub(r'<img\b[^>]*>', img, re.sub(r'(<source\b[^>]*?)srcset="([^" ,]+)"', source, h))

GA = "<script async src=\"https://www.googletagmanager.com/gtag/js?id=G-XZREH2K9BQ\"></script><script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','G-XZREH2K9BQ');</script>"
PERSON = [{'@type': 'ProfessionalService', '@id': SITE + '/#studio', 'name': 'Randa Mahfouz · Brand Identity Designer', 'url': SITE + '/', 'image': SITE + '/share/home.jpg',
  'description': 'Brand identity designer based in Beirut. Logos, identity systems, brand guidelines and stationery for companies worldwide.',
  'address': {'@type': 'PostalAddress', 'addressLocality': 'Beirut', 'addressCountry': 'LB'}, 'areaServed': 'Worldwide',
  'serviceType': ['Logo design', 'Brand identity design', 'Logo refresh', 'Brand guidelines'], 'founder': {'@id': SITE + '/#randa'}},
 {'@type': 'Person', '@id': SITE + '/#randa', 'name': 'Randa Mahfouz', 'jobTitle': 'Brand Identity Designer', 'url': SITE + '/',
  'address': {'@type': 'PostalAddress', 'addressLocality': 'Beirut', 'addressCountry': 'LB'},
  'sameAs': ['https://www.behance.net/Randzette', 'https://www.upwork.com/freelancers/~014c59de1be13b3eec']}]

def page(k):
    title, desc = META[k]; url = SITE + PATH[k]; sec = sheets[k]
    if k != 'centre': sec = re.sub(r'<h2( class="(?:mega|big-h)"[^>]*)>(.*?)</h2>', r'<h1\1>\2</h1>', sec, count=1, flags=re.S); assert '<h1' in sec, k
    inner = links(top) + '<svg width="0" height="0" style="position:absolute" aria-hidden="true">' + ''.join(v for s, v in symbols.items() if '#%s"' % s in sec) + '</svg>' \
        + '<main class="frame"><section class="page" data-page="%s">' % k + links(sec) + links(foot)
    inner = light(inner)
    graph = list(PERSON)
    if k in NAME:
        pics = list(dict.fromkeys(re.findall(r'<img[^>]*src="(/v2/[^"]+)"', links(sec))))
        graph += [{'@type': 'CreativeWork', '@id': url + '#project', 'name': title.split(' · ')[0], 'description': desc, 'url': url, 'image': [SITE + p for p in pics[:6]], 'creator': {'@id': SITE + '/#randa'}},
          {'@type': 'BreadcrumbList', 'itemListElement': [{'@type': 'ListItem', 'position': n + 1, 'name': a, 'item': SITE + b} for n, (a, b) in enumerate([('Home', '/'), ('Work', '/work/'), (NAME[k], PATH[k])])]}]
    share = SITE + '/share/%s.jpg' % (k if k in NAME else 'home')
    old = ''
    if k == 'centre':  # old addresses (?p=gqs and #gqs) go to the new page
        old = '<script>(function(){var m=%s,k=new URLSearchParams(location.search).get("p")||location.hash.slice(1);if(m.hasOwnProperty(k))location.replace(m[k])})();</script>' % json.dumps({a: b for a, b in PATH.items() if a != 'centre'})
    return f'''<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8">{old}
<title>{esc(title)}</title>
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="description" content="{esc(desc)}">
<link rel="canonical" href="{url}">
<meta name="theme-color" content="#15191f">
<meta property="og:site_name" content="Randa Mahfouz · Brand Identity Designer"><meta property="og:type" content="website"><meta property="og:url" content="{url}">
<meta property="og:title" content="{esc(title)}"><meta property="og:description" content="{esc(desc)}">
<meta property="og:image" content="{share}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" type="image/svg+xml" href="/v2/img/favicon.svg"><link rel="icon" type="image/png" sizes="192x192" href="/share/icon-192.png"><link rel="apple-touch-icon" href="/share/icon-180.png">
<link rel="preload" href="/v2/f/fr.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/v2/rgm.css?v={ver('v2/rgm.css')}">
<style>body{{margin:0;background:#15191f}}</style>
<script type="application/ld+json">{json.dumps({'@context': 'https://schema.org', '@graph': graph}, ensure_ascii=False).replace('</', '<\\/')}</script>
{GA}
</head><body>
<div id="rgm" data-page="{k}">{inner}</div>
<script type="speculationrules">{{"prefetch":[{{"where":{{"href_matches":"/*"}},"eagerness":"moderate"}}]}}</script>
<script src="/site.js?v={ver('site.js')}"></script>
</body></html>
'''
for k, p in PATH.items():
    d = p.strip('/'); d and os.makedirs(d, exist_ok=True)
    open(os.path.join(d, 'index.html'), 'w', encoding='utf-8').write(page(k))
open('404.html', 'w', encoding='utf-8').write('<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>Page not found · Randa Mahfouz</title><meta name="robots" content="noindex"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/v2/rgm.css"><style>body{margin:0;background:#15191f}</style></head><body><div id="rgm"><main class="frame" style="padding-top:22vh;min-height:100vh"><h1 class="big-h">This page moved.</h1><p style="margin:20px 0 28px">The work is still here.</p><p><a class="btn" href="/work/">See the work</a></p></main></div></body></html>\n')
day = datetime.date.today().isoformat()
open('sitemap.xml', 'w').write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + ''.join(f'  <url><loc>{SITE}{p}</loc><lastmod>{day}</lastmod></url>\n' for p in PATH.values()) + '</urlset>\n')
open('robots.txt', 'w').write(f'User-agent: *\nAllow: /\n\nSitemap: {SITE}/sitemap.xml\n')
open('.nojekyll', 'w').close()
print('built', len(PATH), 'pages')
