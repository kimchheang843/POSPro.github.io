# 🏪 POSPro — ប្រព័ន្ធគ្រប់គ្រងការលក់ POS ភាសាខ្មែរ

កម្មវិធីគ្រប់គ្រងការលក់ (POS), ស្ដុកទំនិញ, ចំណូល-ចំណាយ, បញ្ជីអតិថិជនជំពាក់ និងបោះពុម្ពវិក្កយបត្រ ជាភាសាខ្មែរ និងគាំទ្រ ២ រូបិយប័ណ្ណ (`USD $` និង `KHR ៛`)។ ត្រូវបានរៀបចំជា Static Web App + PWA រួចជាស្រេចសម្រាប់ Hosting ដោយមិនបាច់ Build។

---

## 📁 រចនាសម្ព័ន្ធឯកសារ (Project Structure)

```text
POSPro/
├── index.html                  # ទំព័រដើម HTML និង Metadata / PWA links
├── 404.html                    # ទំព័រ Error 404 ភាសាខ្មែរ
├── manifest.webmanifest        # ការកំណត់ PWA (អាចដំឡើងលើទូរស័ព្ទ/កុំព្យូទ័រ)
├── sw.js                       # Service Worker សម្រាប់ Cache និងដំណើរការ Offline
├── robots.txt                  # ការកំណត់សម្រាប់ Search Engines
├── _headers                    # Security & Cache Headers (Cloudflare Pages / Netlify)
├── vercel.json                 # Config & Headers សម្រាប់ Vercel
├── .nojekyll                   # បិទ Jekyll សម្រាប់ GitHub Pages
├── .gitignore                  # ឯកសារមិនរាប់បញ្ចូលក្នុង Git
├── README.md                   # មគ្គុទ្ទេសក៍រៀបចំ និង Hosting
└── assets/
    ├── css/
    │   └── styles.css          # រចនាប័ទ្ម CSS (Glassmorphism, Light/Dark, Print)
    ├── js/
    │   └── app.js              # កូដ JavaScript កម្មវិធីទាំងមូល
    └── icons/
        ├── icon.svg
        ├── favicon-32.png
        ├── apple-touch-icon.png
        ├── icon-192.png
        ├── icon-512.png
        └── icon-maskable-512.png
```

---

## 🚀 វិធី Hosting កម្មវិធី (ជ្រើសរើសវិធីណាមួយក៏បាន)

> **សម្គាល់៖** កម្មវិធីនេះជា Static Site ១០០% (គ្មាន Backend ឬ Build Step) ដូច្នេះអ្នកអាចបង្ហោះ Folder `POSPro` នេះទាំងមូលបានភ្លាមៗ។

### ១. Netlify Drop ឬ Cloudflare Pages (ងាយស្រួលបំផុត - ទាញទម្លាក់ Folder)
- **Netlify Drop**: ចូលទៅ [https://app.netlify.com/drop](https://app.netlify.com/drop) ហើយទាញ Folder `POSPro` ទម្លាក់ចូល វានឹងចេញ Link HTTPS ប្រើបានភ្លាមៗ។
- **Cloudflare Pages**: ចូល Cloudflare Dashboard → **Workers & Pages** → **Create** → **Pages** → **Upload assets** ហើយបញ្ចូល Folder `POSPro`។
- ឯកសារ `_headers` នឹងដំណើរការដោយស្វ័យប្រវត្តិលើទាំង Netlify និង Cloudflare Pages។

### ២. GitHub Pages (ឥតគិតថ្លៃ)
1. Upload ឯកសារទាំងអស់ក្នុង `POSPro` ទៅ Repository លើ GitHub។
2. ចូល **Settings** → **Pages** → **Build and deployment** → ជ្រើស **Deploy from a branch** (`main` / `root`)។
3. កម្មវិធីប្រើ Relative Paths (`./assets/...`) និងមាន `.nojekyll` រួចជាស្រេច ដូច្នេះវាដំណើរការត្រឹមត្រូវទាំងលើ `https://<username>.github.io/<repo>/`។

### ៣. Vercel
1. ដំឡើង Vercel CLI (`npm i -g vercel`) ឬភ្ជាប់ Git Repository ក្នុង Vercel Dashboard។
2. ប្រើ Framework Preset: **Other** (មិនបាច់ Build Command និង Output Directory ដាក់ `.` ឬទុកលំនាំដើម)។
3. ឯកសារ `vercel.json` ត្រូវបានរៀបចំរួចស្រេច។

### ៤. cPanel / Shared Hosting / Nginx / Apache
- គ្រាន់តែ Upload ឯកសារ និង Folder ទាំងអស់ចូលទៅក្នុង `public_html/` ឬ root directory នៃ Website របស់អ្នក។

---

## 💻 វិធីសាកល្បងលើម៉ាស៊ីនផ្ទាល់ (Local Testing)

```bash
python -m http.server 8080
```
បន្ទាប់មកបើកកម្មវិធីរុករកទៅកាន់ `http://localhost:8080`។

---

## ⚠️ ចំណុចសំខាន់ៗពេលយកទៅប្រើជាក់ស្ដែង

1. **ទិន្នន័យរក្សាទុកក្នុង Browser (`localStorage`)**: ទិន្នន័យទំនិញ ការលក់ ចំណូល-ចំណាយ បំណុល និងការចងចាំការប្រើប្រាស់ (`pospro_kh_data_v1`, `pospro_kh_session_v1`) ត្រូវបានរក្សាទុកនៅលើ Browser និង Domain ដែលអ្នកកំពុងបើក។
2. **បម្រុងទុកជាប្រចាំ (Backup JSON)**: គួរចុច **នាំចេញ JSON** ជាប្រចាំ ដើម្បីទុកឯកសារបម្រុងសុវត្ថិភាព ឬផ្ទេរទិន្នន័យទៅម៉ាស៊ីន/Domain ថ្មី។
3. **ប្រើ HTTPS**: ដើម្បីឱ្យមុខងារ PWA (ដំឡើង App លើទូរស័ព្ទ/កុំព្យូទ័រ និងប្រើ Offline តាម Service Worker) ដំណើរការពេញលេញ សូមប្រើ Domain ដែលមាន HTTPS (Netlify, Cloudflare, GitHub Pages, Vercel សុទ្ធតែផ្ដល់ HTTPS ដោយស្វ័យប្រវត្តិ)។
