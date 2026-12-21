# MARS Express SEO / GEO / AEO update

এই project-এর base: 15 December 2026-এর MARS_D1_Setup.zip (saved project)। 21 December-এর live Netlify homepage audit অনুযায়ী SEO update করা হয়েছে। Production account, D1 data, admin key ও secret এই ZIP-এ নেই; backend authentication code অপরিবর্তিত।

## Netlify — আগের website address ধরে রাখার জন্য
1. বর্তমান live project এবং Netlify publish settings-এর backup রাখুন।
2. ZIP extract করুন। শুধু static storefront হলে প্রস্তুত netlify-public folder-টি আগের Netlify site-এ deploy করুন (নতুন site নয়)। এতে আগের 9টি collection category example এবং WhatsApp CTA আছে। Admin ও sample CSV public Netlify output থেকে বাদ দেওয়া হয়েছে। Customer login আগের customer Worker-এর URL ব্যবহার করে।
3. যদি বিদ্যমান Cloudflare product D1 থেকে live catalogue দেখাতে চান, প্রস্তুত folder সরাসরি upload করবেন না। বিদ্যমান public catalogue Worker-এর exact HTTPS origin দিয়ে build করুন। Windows PowerShell:
   $env:CATALOGUE_API_ORIGIN = "https://YOUR-EXISTING-CATALOGUE-WORKER.workers.dev"
   node build-netlify.mjs
   তারপর generated netlify-public folder deploy করুন। Netlify কেবল public products এবং photo routes proxy করবে। Customer authentication worker-এর URL এটি নয়।
   Git-based Netlify build হলে environment variable CATALOGUE_API_ORIGIN set করে netlify.toml অনুযায়ী build চালাতে পারেন।
4. CATALOGUE_API_ORIGIN না দিলে static collection examples দেখাবে, live stock sync হবে না। এই mode কোনো পুরোনো D1 record overwrite করে না।
5. Deploy করার পর homepage, search/filter, WhatsApp, existing customer login এবং membership নিজের test account দিয়ে যাচাই করুন। Customer login endpoint ও auth.js অপরিবর্তিত, কিন্তু live login এখানে পরীক্ষা করা হয়নি।

## Cloudflare D1 — existing product admin
- পুরো ZIP দিয়ে Connect-D1.bat নতুন করে চালাবেন না যদি আগেই live D1 থাকে। এতে নতুন Worker/D1 তৈরি হতে পারে।
- আগে setup করা original project folder-এ public folder-এর SEO নতুন HTML, robots.txt, sitemap.xml, assets/css/style.css, assets/js/catalogue-config.js, assets/js/app.js, index.html ও admin.html merge করুন। স্থানীয় custom পরিবর্তন থাকলে compare করে merge করুন।
- connection.local.json, wrangler.toml (real database ID), ADMIN-KEY.private.txt, existing Worker secrets, existing database এবং authentication Worker অপরিবর্তিত রাখুন। এই ZIP-এর wrangler.toml placeholder দিয়ে live config replace করবেন না।
- Original folder থেকে npx wrangler deploy ব্যবহার করে existing Worker update করুন। নতুন schema migration দরকার নেই। Old product admin, catalogue API and customer backend source unchanged.
- Canonical ও sitemap primary Netlify address-এ সেট করা। অন্য domain primary হলে সব canonical, schema URLs, og:url ও sitemap সংশোধন করে deploy করুন।

## SEO কাজ
- Homepage title, description, H1, canonical, Open Graph / Twitter metadata
- Organization, WebSite ও Service JSON-LD, FAQPage markup
- 11 public guide pages, crawlable internal links, robots.txt ও 12-URL sitemap
- Admin noindex (authentication আলাদা, noindex security নয়)
- No fabricated review or rating. Actual feedback এবং consent পাওয়া গেলে reviews page করুন।
- Shipping/advance/return বিষয়ে পরিবর্তনশীল অঙ্ক বা fixed timeline ব্যবহার করা হয়নি। Owner actual terms verify করে public pages-এ যোগ করুন। Privacy page informational copy, complete legal privacy policy নয়।
- Social sharing image existing stock image URL, custom MARS banner না। পরে real logo ও own banner যোগ করুন।

## Deployment-এর পরে
1. https://marsexpressonline.netlify.app/robots.txt এবং /sitemap.xml খুলে দেখুন।
2. Google Search Console → URL prefix → https://marsexpressonline.netlify.app/ → ownership verify → sitemap.xml submit → URL Inspection → Request indexing।
3. Bing Webmaster Tools-এ submit করুন। Schema Markup Validator-এ homepage ও FAQ যাচাই করুন।
4. Google/AI visibility প্রতি সপ্তাহে test করুন। কোনো ranking guaranteed নয়, Search Console setup or live deploy এই ZIP নিজে করে না।
