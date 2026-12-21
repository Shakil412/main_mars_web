# MARS Express • Product Admin

## Windows-এ আগে দেখে নিন

1. ZIP Extract করুন। Node.js 24 ইনস্টল থাকলে Start-Windows.bat চালান। অন্য সিস্টেমে এই ফোল্ডারে terminal খুলে `node preview.mjs` চালান।
2. Terminal খোলা রাখুন। http://127.0.0.1:8787/admin.html খুলে terminal-এর ৪৮ অক্ষরের key দিন। প্রতিবার চালু করলে নতুন key পাবেন।
3. Add product থেকে আলাদা SKU (যেমন SH-101), নাম, ক্যাটাগরি, ছবি ও প্রয়োজনে দাম দিন। নিজের ছবি JPEG হিসেবে ছোট করে সেভ হয়। HTTPS image URL-ও ব্যবহার করা যায়। দাম ফাঁকা থাকলে Price on enquiry দেখাবে। Save product চাপুন।
4. http://127.0.0.1:8787/ খুলুন বা refresh করুন। আগের WhatsApp নম্বর ও মেসেজ অপরিবর্তিত। Hide করলে পণ্য সরবে, Publish করলে ফিরবে। Edit দিয়ে একই SKU-র তথ্য বদলান।
5. Import products থেকে template নিন। Excel-এ header একই রেখে CSV UTF-8 হিসেবে সেভ করুন। প্রতি ফাইলে সর্বোচ্চ ১০০টি আলাদা SKU দিন। image কলামে সরাসরি HTTPS ছবির লিংক দিন। active কলামে true প্রকাশ করে, false লুকায়। একই SKU দিলে পুরো পুরোনো রেকর্ড বদলে যাবে। নমুনা সারি বাদ দিন।

লোকাল ডেটা preview.sqlite-এ থাকে। লাইভে নিজে থেকে যাবে না। লোকাল প্রিভিউতে শুধু ক্যাটালগ পরীক্ষা করুন। আগের কাস্টমার লগইন তার নিজস্ব সার্ভার ব্যবহার করে।

## Cloudflare D1

আগের MARS_Product_Admin ফোল্ডারে Connect-D1.bat ও connect.mjs কপি করে Connect-D1.bat চালান। অথবা পুরো ZIP আলাদা করে Extract করুন। পুরোনো পণ্য নিতে চাইলে সার্ভার বন্ধ করে আগের preview.sqlite নতুন ফোল্ডারে কপি করুন।

YES দিলে নতুন Cloudflare Worker ও D1 তৈরি করে shop এবং admin প্রকাশ করবে। Cloudflare login Allow করুন। প্রথমবার workers.dev subdomain চাইলে সেট করুন। নতুন database configuration যোগ করতে বললে No দিন, স্ক্রিপ্ট নিজেই সেটা লিখবে। একই ফোল্ডার থেকে আবার চালালে ওই Worker আপডেট হবে। 

LIVE-LINKS.txt থেকে ঠিকানা নিন। ADMIN-KEY.private.txt থেকে নতুন key দিয়ে লগইন করুন। এই ফাইল শেয়ার করবেন না। পুরো ফোল্ডার GitHub বা Netlify-তে আপলোড করবেন না। connection.local.json রাখুন। ব্যর্থ হলে একই ফোল্ডার থেকে আবার চালান।

Copy local products প্রশ্নে YES দিলে এই ফোল্ডারের preview.sqlite থেকে ছবি ও পণ্য যাবে। একই SKU বদলে যাবে। পরবর্তীতে লাইভ admin দিয়ে পণ্য যোগ করুন। Local এবং live স্বয়ংক্রিয়ভাবে sync হয় না।

আগের Netlify URL অপরিবর্তিত থাকবে। নতুন URL-এ customer login চালাতে আগের customer Worker-এর ALLOWED_ORIGINS-এ আগের মানের সঙ্গে কমা দিয়ে নতুন shop origin (শেষে / ছাড়া) যোগ করুন। আগের customer DB ও AUTH_PEPPER অপরিবর্তিত রাখুন।

## SEO upgrade
Read SEO-UPDATE-BANGLA.md before deployment. Existing D1 users must preserve their real configuration and keys. Netlify-ready output is netlify-public; regenerate using node build-netlify.mjs to connect the existing catalogue API.
