const App = (() => {
  const STORAGE_KEY = 'pospro_kh_data_v1';
  const SESSION_KEY = 'pospro_kh_session_v1';
  const KHMER_MONTHS = [
    'មករា', 'កុម្ភៈ', 'មីនា', 'មេសា', 'ឧសភា', 'មិថុនា',
    'កក្កដា', 'សីហា', 'កញ្ញា', 'តុលា', 'វិច្ឆិកា', 'ធ្នូ'
  ];
  const KHMER_DAYS = ['អាទិត្យ', 'ចន្ទ', 'អង្គារ', 'ពុធ', 'ព្រហស្បតិ៍', 'សុក្រ', 'សៅរ៍'];

  const EXPENSE_CATEGORIES = [
    'ទិញទំនិញចូលស្ដុក',
    'ថ្លៃជួលទីតាំង',
    'ថ្លៃទឹក-ភ្លើង',
    'ប្រាក់ខែបុគ្គលិក',
    'ថ្លៃដឹកជញ្ជូន',
    'សម្ភារៈប្រើប្រាស់',
    'ចំណាយផ្សេងៗ'
  ];

  const INCOME_CATEGORIES = [
    'ចំណូលផ្សេងៗ',
    'ប្រាក់ឧបត្ថម្ភ / ទុនបន្ថែម',
    'សេវាកម្មបន្ថែម'
  ];

  const THEME_ACCENTS = [
    { id: 'emerald', name: 'បៃតងមរកត', emoji: '💚', hex: '#10b981', hex2: '#14b8a6' },
    { id: 'blue', name: 'ខៀវសមុទ្រ', emoji: '💙', hex: '#3b82f6', hex2: '#06b6d4' },
    { id: 'purple', name: 'ស្វាយទំនើប', emoji: '💜', hex: '#a855f7', hex2: '#ec4899' },
    { id: 'amber', name: 'មាសទឹកក្រូច', emoji: '🧡', hex: '#f59e0b', hex2: '#f97316' },
    { id: 'rose', name: 'ផ្កាឈូកឆើត', emoji: '🩷', hex: '#f43f5e', hex2: '#ec4899' },
    { id: 'cyan', name: 'ផ្ទៃមេឃភ្លឺ', emoji: '🩵', hex: '#06b6d4', hex2: '#38bdf8' },
    { id: 'indigo', name: 'គ្រីស្តាល់ខៀវ', emoji: '🔵', hex: '#6366f1', hex2: '#8b5cf6' },
    { id: 'lime', name: 'បៃតងខ្ចី', emoji: '🍏', hex: '#84cc16', hex2: '#10b981' }
  ];

  const THEME_BACKGROUNDS = [
    {
      id: 'obsidian',
      name: 'ខ្មៅទំនើប',
      emoji: '🌑',
      base: '#060913',
      cardRgb: [17, 25, 45]
    },
    {
      id: 'navy',
      name: 'ខៀវរាត្រី',
      emoji: '🌊',
      base: '#061024',
      cardRgb: [14, 28, 56]
    },
    {
      id: 'violet',
      name: 'ស្វាយងងឹត',
      emoji: '🍇',
      base: '#110921',
      cardRgb: [31, 18, 56]
    },
    {
      id: 'forest',
      name: 'បៃតងព្រៃងងឹត',
      emoji: '🌲',
      base: '#04130f',
      cardRgb: [11, 35, 29]
    },
    {
      id: 'charcoal',
      name: 'ប្រផេះប្រណីត',
      emoji: '🪨',
      base: '#111318',
      cardRgb: [28, 31, 39]
    },
    {
      id: 'light',
      name: 'ពណ៌ស',
      emoji: '☀️',
      isLight: true,
      base: '#f8fafc',
      cardRgb: [255, 255, 255]
    }
  ];

  // Runtime UI State (persisted selectively as last-used session)
  const ui = {
    activeTab: 'dashboard',
    posSearch: '',
    posCategory: 'all',
    discountType: 'usd', // 'usd' | 'pct'
    discountValue: 0,
    cart: [], // [{ productId, qty }]
    checkoutMode: 'paid', // 'paid' | 'debt'
    lastPaymentMethod: '💵 សាច់ប្រាក់',
    invSearch: '',
    invCategory: 'all',
    invStockFilter: 'all',
    finPreset: 'month', // 'today' | 'month' | 'all' | 'custom'
    finDateFrom: '',
    finDateTo: '',
    finTypeFilter: 'all',
    expCurrency: 'USD',
    lastExpCurrency: null,
    lastExpenseCategory: '',
    lastIncomeCategory: '',
    repayCurrency: 'USD',
    lastRepayCurrency: null,
    lastRepayMethod: '💵 សាច់ប្រាក់',
    lastProductCategory: 'ភេសជ្ជៈ',
    debtSearch: '',
    debtFilter: 'unpaid',
    tabScrolls: {},
    lastActiveAt: null,
    previousActiveAt: null,
    activeReceiptSaleId: null,
    tempUploadedImage: '',
    confirmResolver: null
  };

  let isRestoring = false;
  let scrollSaveTimer = null;

  // Persisted Application State
  let state = null;

  /* -------------------------------------------------------
     1. HELPER UTILITIES
     ------------------------------------------------------- */
  function roundPrecise(num, decimals = 6) {
    const n = Number(num) || 0;
    const factor = 10 ** decimals;
    return Math.round((n + Number.EPSILON) * factor) / factor;
  }

  function roundUSD(num) {
    const n = Number(num) || 0;
    return Math.round((n + Number.EPSILON) * 100) / 100;
  }

  function toKHR(usd) {
    const rate = state?.settings?.exchangeRate || 4100;
    return Math.round((Number(usd) || 0) * rate);
  }

  function isKHRPrimary() {
    return state?.settings?.primaryCurrency === 'KHR';
  }

  function primarySymbol() {
    return isKHRPrimary() ? '៛' : '$';
  }

  function formatUSD(usd) {
    const val = roundUSD(usd);
    const sign = val < 0 ? '-' : '';
    return sign + '$' + Math.abs(val).toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
  }

  function formatKHR(khr) {
    const val = Math.round(Number(khr) || 0);
    const sign = val < 0 ? '-' : '';
    return sign + Math.abs(val).toLocaleString('en-US') + ' ៛';
  }

  function formatUSDToKHR(usd) {
    return formatKHR(toKHR(usd));
  }

  function formatPrimary(usd) {
    return isKHRPrimary() ? formatUSDToKHR(usd) : formatUSD(usd);
  }

  function formatSecondary(usd) {
    return isKHRPrimary() ? formatUSD(usd) : formatUSDToKHR(usd);
  }

  function formatBothInline(usd) {
    return `${formatPrimary(usd)} (${formatSecondary(usd)})`;
  }

  function parsePrimaryToUSD(rawVal) {
    const n = Math.max(0, Number(rawVal) || 0);
    const rate = state?.settings?.exchangeRate || 4100;
    return isKHRPrimary() ? roundPrecise(n / rate) : roundUSD(n);
  }

  function usdToPrimaryInputValue(usd) {
    return isKHRPrimary() ? String(toKHR(usd)) : roundUSD(usd).toFixed(2);
  }

  function formatChartValue(usd) {
    if (isKHRPrimary()) {
      const khr = toKHR(usd);
      if (khr === 0) return '0៛';
      if (Math.abs(khr) >= 1000000) return (khr / 1000000).toFixed(1).replace(/\.0$/, '') + 'M៛';
      if (Math.abs(khr) >= 1000) return Math.round(khr / 1000).toLocaleString('en-US') + 'k៛';
      return khr.toLocaleString('en-US') + '៛';
    }
    const val = roundUSD(usd);
    return val > 0 ? '$' + val.toFixed(0) : '$0';
  }

  function escapeHTML(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function getLocalDateStr(dateInput = new Date()) {
    const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function getOffsetDateStr(daysOffset) {
    const d = new Date();
    d.setDate(d.getDate() + daysOffset);
    return getLocalDateStr(d);
  }

  function makeTimestampForOffset(daysOffset, hour = 10, minute = 30) {
    const d = new Date();
    d.setDate(d.getDate() + daysOffset);
    d.setHours(hour, minute, 0, 0);
    return d.toISOString();
  }

  function formatKhmerDate(dateStrOrISO) {
    if (!dateStrOrISO) return '-';
    let d;
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateStrOrISO)) {
      const [y, m, day] = dateStrOrISO.split('-').map(Number);
      d = new Date(y, m - 1, day);
    } else {
      d = new Date(dateStrOrISO);
    }
    if (Number.isNaN(d.getTime())) return '-';
    return `${String(d.getDate()).padStart(2, '0')} ${KHMER_MONTHS[d.getMonth()]} ${d.getFullYear()}`;
  }

  function formatKhmerDateTime(isoStr) {
    if (!isoStr) return '-';
    const d = new Date(isoStr);
    if (Number.isNaN(d.getTime())) return '-';
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    return `${formatKhmerDate(d)} • ${hh}:${mm}`;
  }

  function genId(prefix = 'id') {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  }

  function generateInvoiceNumber() {
    const todayCompact = getLocalDateStr().replace(/-/g, '');
    const countToday = state.sales.filter(s => getLocalDateStr(s.createdAt) === getLocalDateStr()).length + 1;
    return `INV-${todayCompact}-${String(countToday).padStart(3, '0')}`;
  }

  function renderMediaThumb(product, sizeClass = 'w-12 h-12 text-2xl') {
    if (product.image && (product.image.startsWith('data:image/') || /^https?:\/\//i.test(product.image))) {
      return `
        <div class="${sizeClass} rounded-2xl bg-slate-800/80 border border-white/10 overflow-hidden flex items-center justify-center shrink-0">
          <img src="${escapeHTML(product.image)}" alt="${escapeHTML(product.name)}" data-fallback="${escapeHTML(product.emoji || '📦')}" class="w-full h-full object-cover" onerror="this.parentElement.textContent=this.dataset.fallback||'📦'" />
        </div>
      `;
    }
    return `
      <div class="${sizeClass} rounded-2xl bg-slate-800/80 border border-white/10 flex items-center justify-center shrink-0 select-none">
        ${escapeHTML(product.emoji || '📦')}
      </div>
    `;
  }

  /* -------------------------------------------------------
     2. SAMPLE KHMER DEMO DATA (FIRST LOAD)
     ------------------------------------------------------- */
  function getInitialDemoData() {
    const today = getLocalDateStr();
    const yesterday = getOffsetDateStr(-1);
    const twoDaysAgo = getOffsetDateStr(-2);
    const threeDaysAgo = getOffsetDateStr(-3);
    const fiveDaysAgo = getOffsetDateStr(-5);

    const products = [
      { id: 'p1', name: 'កាហ្វេទឹកដោះគោទឹកកក', category: 'ភេសជ្ជៈ', costPrice: 0.75, price: 1.50, stock: 38, emoji: '☕', image: '' },
      { id: 'p2', name: 'តែបៃតងទឹកដោះគោ', category: 'ភេសជ្ជៈ', costPrice: 0.80, price: 1.75, stock: 24, emoji: '🧋', image: '' },
      { id: 'p3', name: 'កូកាកូឡា (កំប៉ុង)', category: 'ភេសជ្ជៈ', costPrice: 0.45, price: 0.75, stock: 45, emoji: '🥤', image: '' },
      { id: 'p4', name: 'ទឹកបរិសុទ្ធ (ដបធំ)', category: 'ភេសជ្ជៈ', costPrice: 0.25, price: 0.50, stock: 60, emoji: '💧', image: '' },
      { id: 'p5', name: 'មីកំប៉ុងរសជាតិសាច់ជ្រូក', category: 'អាហារសម្រន់', costPrice: 0.55, price: 1.00, stock: 4, emoji: '🍜', image: '' },
      { id: 'p6', name: 'នំប៉័ងសាច់ពិសេស', category: 'អាហារសម្រន់', costPrice: 1.10, price: 2.00, stock: 12, emoji: '🥖', image: '' },
      { id: 'p7', name: 'នំស្រួយកញ្ចប់ធំ', category: 'អាហារសម្រន់', costPrice: 0.65, price: 1.25, stock: 3, emoji: '🍪', image: '' },
      { id: 'p8', name: 'ទឹកដោះគោឆៅប្រអប់', category: 'ភេសជ្ជៈ', costPrice: 0.85, price: 1.50, stock: 18, emoji: '🥛', image: '' },
      { id: 'p9', name: 'អង្ករផ្កាម្លិះ (៥គីឡូ)', category: 'គ្រឿងទេស', costPrice: 5.20, price: 6.50, stock: 14, emoji: '🌾', image: '' },
      { id: 'p10', name: 'ស្ករស (១គីឡូក្រាម)', category: 'គ្រឿងទេស', costPrice: 0.90, price: 1.35, stock: 0, emoji: '🧂', image: '' },
      { id: 'p11', name: 'ពងទាខ្មែរ (១០គ្រាប់)', category: 'គ្រឿងទេស', costPrice: 1.25, price: 1.80, stock: 22, emoji: '🥚', image: '' },
      { id: 'p12', name: 'សាប៊ូលាងចាន', category: 'របស់ប្រើប្រាស់', costPrice: 1.40, price: 2.25, stock: 5, emoji: '🧴', image: '' }
    ];

    const sales = [
      {
        id: 'sale_demo_1',
        invoiceNo: `INV-${today.replace(/-/g, '')}-001`,
        createdAt: makeTimestampForOffset(0, 8, 45),
        customerName: 'អតិថិជនទូទៅ',
        customerPhone: '',
        paymentStatus: 'paid',
        paymentMethod: '📱 ABA / QR',
        items: [
          { productId: 'p1', name: 'កាហ្វេទឹកដោះគោទឹកកក', emoji: '☕', qty: 4, price: 1.50, costPrice: 0.75 },
          { productId: 'p6', name: 'នំប៉័ងសាច់ពិសេស', emoji: '🥖', qty: 2, price: 2.00, costPrice: 1.10 }
        ],
        subtotalUSD: 10.00,
        discountUSD: 0,
        totalUSD: 10.00,
        paidUSD: 10.00,
        receivedUSD: 10.00,
        changeUSD: 0,
        totalCostUSD: 5.20
      },
      {
        id: 'sale_demo_2',
        invoiceNo: `INV-${today.replace(/-/g, '')}-002`,
        createdAt: makeTimestampForOffset(0, 10, 15),
        customerName: 'សុខ ដារ៉ា',
        customerPhone: '012 889 456',
        paymentStatus: 'debt',
        paymentMethod: '📝 ជំពាក់',
        items: [
          { productId: 'p9', name: 'អង្ករផ្កាម្លិះ (៥គីឡូ)', emoji: '🌾', qty: 2, price: 6.50, costPrice: 5.20 },
          { productId: 'p11', name: 'ពងទាខ្មែរ (១០គ្រាប់)', emoji: '🥚', qty: 2, price: 1.80, costPrice: 1.25 }
        ],
        subtotalUSD: 16.60,
        discountUSD: 0.60,
        totalUSD: 16.00,
        paidUSD: 0,
        receivedUSD: 0,
        changeUSD: 0,
        totalCostUSD: 12.90
      },
      {
        id: 'sale_demo_3',
        invoiceNo: `INV-${yesterday.replace(/-/g, '')}-001`,
        createdAt: makeTimestampForOffset(-1, 14, 20),
        customerName: 'ចាន់ ស្រីនាង',
        customerPhone: '096 551 234',
        paymentStatus: 'partial',
        paymentMethod: '📝 ជំពាក់',
        items: [
          { productId: 'p2', name: 'តែបៃតងទឹកដោះគោ', emoji: '🧋', qty: 4, price: 1.75, costPrice: 0.80 },
          { productId: 'p12', name: 'សាប៊ូលាងចាន', emoji: '🧴', qty: 2, price: 2.25, costPrice: 1.40 },
          { productId: 'p7', name: 'នំស្រួយកញ្ចប់ធំ', emoji: '🍪', qty: 2, price: 1.25, costPrice: 0.65 }
        ],
        subtotalUSD: 14.00,
        discountUSD: 0,
        totalUSD: 14.00,
        paidUSD: 6.00,
        receivedUSD: 6.00,
        changeUSD: 0,
        totalCostUSD: 7.30
      },
      {
        id: 'sale_demo_4',
        invoiceNo: `INV-${twoDaysAgo.replace(/-/g, '')}-001`,
        createdAt: makeTimestampForOffset(-2, 16, 10),
        customerName: 'កែវ វិបុល',
        customerPhone: '077 321 987',
        paymentStatus: 'paid',
        paymentMethod: '💵 សាច់ប្រាក់',
        items: [
          { productId: 'p9', name: 'អង្ករផ្កាម្លិះ (៥គីឡូ)', emoji: '🌾', qty: 1, price: 6.50, costPrice: 5.20 },
          { productId: 'p3', name: 'កូកាកូឡា (កំប៉ុង)', emoji: '🥤', qty: 6, price: 0.75, costPrice: 0.45 }
        ],
        subtotalUSD: 11.00,
        discountUSD: 0,
        totalUSD: 11.00,
        paidUSD: 11.00,
        receivedUSD: 11.00,
        changeUSD: 0,
        totalCostUSD: 7.90
      },
      {
        id: 'sale_demo_5',
        invoiceNo: `INV-${fiveDaysAgo.replace(/-/g, '')}-001`,
        createdAt: makeTimestampForOffset(-5, 11, 5),
        customerName: 'អតិថិជនទូទៅ',
        customerPhone: '',
        paymentStatus: 'paid',
        paymentMethod: '💵 សាច់ប្រាក់',
        items: [
          { productId: 'p1', name: 'កាហ្វេទឹកដោះគោទឹកកក', emoji: '☕', qty: 6, price: 1.50, costPrice: 0.75 },
          { productId: 'p4', name: 'ទឹកបរិសុទ្ធ (ដបធំ)', emoji: '💧', qty: 10, price: 0.50, costPrice: 0.25 }
        ],
        subtotalUSD: 14.00,
        discountUSD: 1.00,
        totalUSD: 13.00,
        paidUSD: 13.00,
        receivedUSD: 15.00,
        changeUSD: 2.00,
        totalCostUSD: 7.00
      }
    ];

    const debts = [
      {
        id: 'debt_demo_1',
        saleId: 'sale_demo_2',
        invoiceNo: sales[1].invoiceNo,
        customerName: 'សុខ ដារ៉ា',
        customerPhone: '012 889 456',
        createdAt: sales[1].createdAt,
        originalAmount: 16.00,
        paidAmount: 0,
        remainingAmount: 16.00,
        status: 'unpaid',
        note: 'សន្យាសងថ្ងៃសុក្រ',
        repayments: []
      },
      {
        id: 'debt_demo_2',
        saleId: 'sale_demo_3',
        invoiceNo: sales[2].invoiceNo,
        customerName: 'ចាន់ ស្រីនាង',
        customerPhone: '096 551 234',
        createdAt: sales[2].createdAt,
        originalAmount: 14.00,
        paidAmount: 6.00,
        remainingAmount: 8.00,
        status: 'partial',
        note: 'កក់មុន $2 និងសងបន្ថែម $4',
        repayments: [
          {
            id: 'rep_demo_1',
            date: makeTimestampForOffset(-1, 14, 20),
            amountUSD: 2.00,
            method: '💵 សាច់ប្រាក់',
            note: 'កក់ប្រាក់ពេលទិញ'
          },
          {
            id: 'rep_demo_2',
            date: makeTimestampForOffset(0, 9, 0),
            amountUSD: 4.00,
            method: '📱 ABA / QR',
            note: 'សងប្រាក់ខ្លះតាម ABA'
          }
        ]
      },
      {
        id: 'debt_demo_3',
        saleId: 'sale_demo_4',
        invoiceNo: sales[3].invoiceNo,
        customerName: 'កែវ វិបុល',
        customerPhone: '077 321 987',
        createdAt: sales[3].createdAt,
        originalAmount: 11.00,
        paidAmount: 11.00,
        remainingAmount: 0,
        status: 'settled',
        note: 'បានទូទាត់រួចរាល់',
        repayments: [
          {
            id: 'rep_demo_3',
            date: makeTimestampForOffset(-1, 17, 30),
            amountUSD: 11.00,
            method: '💵 សាច់ប្រាក់',
            note: 'សងផ្ដាច់ទាំងអស់'
          }
        ]
      }
    ];

    const transactions = [
      {
        id: 'tx_demo_1',
        type: 'income',
        category: 'ការលក់ទំនិញ',
        description: `លក់ទំនិញ (${sales[0].invoiceNo})`,
        amountUSD: 10.00,
        date: today,
        createdAt: sales[0].createdAt,
        source: 'sale',
        refId: sales[0].id
      },
      {
        id: 'tx_demo_2',
        type: 'income',
        category: 'ការលក់ទំនិញ (កក់មុន)',
        description: `ប្រាក់កក់ជំពាក់ - ចាន់ ស្រីនាង (${sales[2].invoiceNo})`,
        amountUSD: 2.00,
        date: yesterday,
        createdAt: makeTimestampForOffset(-1, 14, 20),
        source: 'sale',
        refId: sales[2].id
      },
      {
        id: 'tx_demo_3',
        type: 'income',
        category: 'សងប្រាក់ជំពាក់',
        description: `ទទួលប្រាក់សងជំពាក់ពី ចាន់ ស្រីនាង`,
        amountUSD: 4.00,
        date: today,
        createdAt: makeTimestampForOffset(0, 9, 0),
        source: 'debt_repayment',
        refId: 'debt_demo_2'
      },
      {
        id: 'tx_demo_4',
        type: 'income',
        category: 'សងប្រាក់ជំពាក់',
        description: `ទទួលប្រាក់សងផ្ដាច់ពី កែវ វិបុល`,
        amountUSD: 11.00,
        date: yesterday,
        createdAt: makeTimestampForOffset(-1, 17, 30),
        source: 'debt_repayment',
        refId: 'debt_demo_3'
      },
      {
        id: 'tx_demo_5',
        type: 'income',
        category: 'ការលក់ទំនិញ',
        description: `លក់ទំនិញ (${sales[4].invoiceNo})`,
        amountUSD: 13.00,
        date: fiveDaysAgo,
        createdAt: sales[4].createdAt,
        source: 'sale',
        refId: sales[4].id
      },
      {
        id: 'tx_demo_exp_1',
        type: 'expense',
        category: 'សម្ភារៈប្រើប្រាស់',
        description: 'ទិញទឹកកក និងកែវជ័រសម្រាប់លក់',
        amountUSD: 4.50,
        date: today,
        createdAt: makeTimestampForOffset(0, 7, 30),
        source: 'manual',
        refId: null
      },
      {
        id: 'tx_demo_exp_2',
        type: 'expense',
        category: 'ថ្លៃដឹកជញ្ជូន',
        description: 'ថ្លៃដឹកទំនិញចូលហាង',
        amountUSD: 3.00,
        date: yesterday,
        createdAt: makeTimestampForOffset(-1, 11, 0),
        source: 'manual',
        refId: null
      },
      {
        id: 'tx_demo_exp_3',
        type: 'expense',
        category: 'ថ្លៃទឹក-ភ្លើង',
        description: 'បង់ថ្លៃអគ្គិសនីប្រចាំខែ',
        amountUSD: 12.50,
        date: threeDaysAgo,
        createdAt: makeTimestampForOffset(-3, 9, 15),
        source: 'manual',
        refId: null
      }
    ];

    return {
      version: 1,
      settings: {
        shopName: 'ហាងទំនិញ មិត្តភាព',
        shopPhone: '012 345 678 / 096 789 123',
        shopAddress: 'ផ្លូវលេខ ២៧១ សង្កាត់ទឹកថ្លា រាជធានីភ្នំពេញ',
        exchangeRate: 4100,
        lowStockThreshold: 5,
        primaryCurrency: 'USD',
        rememberLastUsage: true,
        theme: {
          accentId: 'emerald',
          customHex: '#10b981',
          bgId: 'obsidian',
          customBgHex: '#060913'
        }
      },
      products,
      sales,
      transactions,
      debts
    };
  }

  /* -------------------------------------------------------
     3. STATE PERSISTENCE (localStorage + JSON Export/Import)
     ------------------------------------------------------- */
  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        state = getInitialDemoData();
        saveState();
        return;
      }
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.products) && Array.isArray(parsed.sales)) {
        state = {
          version: 1,
          settings: {
            shopName: parsed.settings?.shopName || 'ហាងទំនិញ មិត្តភាព',
            shopPhone: parsed.settings?.shopPhone || '',
            shopAddress: parsed.settings?.shopAddress || '',
            exchangeRate: Number(parsed.settings?.exchangeRate) >= 100 ? Number(parsed.settings.exchangeRate) : 4100,
            lowStockThreshold: Number(parsed.settings?.lowStockThreshold) >= 1 ? Number(parsed.settings.lowStockThreshold) : 5,
            primaryCurrency: parsed.settings?.primaryCurrency === 'KHR' ? 'KHR' : 'USD',
            rememberLastUsage: parsed.settings?.rememberLastUsage !== false,
            theme: {
              accentId: parsed.settings?.theme?.accentId || 'emerald',
              customHex: parsed.settings?.theme?.customHex || '#10b981',
              bgId: parsed.settings?.theme?.bgId || 'obsidian',
              customBgHex: parsed.settings?.theme?.customBgHex || '#060913'
            }
          },
          products: parsed.products || [],
          sales: parsed.sales || [],
          transactions: parsed.transactions || [],
          debts: parsed.debts || []
        };
      } else {
        state = getInitialDemoData();
        saveState();
      }
    } catch (err) {
      console.error('Failed to load state:', err);
      state = getInitialDemoData();
      saveState();
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (err) {
      console.error('Failed to save state:', err);
      showToast('ទំហំផ្ទុក localStorage ពេញ! សូមនាំចេញ JSON ទុកបម្រុង។', 'error');
    }
  }

  function exportJSON() {
    const payload = {
      app: 'POSPro-KH',
      exportedAt: new Date().toISOString(),
      data: state
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `POSPro-Backup-${getLocalDateStr()}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast('បាននាំចេញឯកសារបម្រុងទុក JSON ដោយជោគជ័យ!', 'success');
  }

  function triggerImportJSON() {
    const input = document.getElementById('import-json-input');
    input.value = '';
    input.click();
  }

  function handleImportJSON(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const parsed = JSON.parse(e.target.result);
        const candidate = parsed?.data || parsed;
        if (
          !candidate ||
          !Array.isArray(candidate.products) ||
          !Array.isArray(candidate.sales) ||
          !Array.isArray(candidate.transactions) ||
          !Array.isArray(candidate.debts)
        ) {
          showToast('ទម្រង់ឯកសារ JSON មិនត្រឹមត្រូវទេ!', 'error');
          return;
        }

        const ok = await showConfirm({
          title: 'នាំចូលទិន្នន័យបម្រុងទុក?',
          message: 'ទិន្នន័យបច្ចុប្បន្នទាំងអស់នឹងត្រូវជំនួសដោយទិន្នន័យពីឯកសារ JSON នេះ។',
          confirmText: '⬆️ នាំចូលឥឡូវ',
          icon: '📂'
        });
        if (!ok) return;

        state = {
          version: 1,
          settings: {
            shopName: candidate.settings?.shopName || 'ហាងទំនិញ មិត្តភាព',
            shopPhone: candidate.settings?.shopPhone || '',
            shopAddress: candidate.settings?.shopAddress || '',
            exchangeRate: Number(candidate.settings?.exchangeRate) >= 100 ? Number(candidate.settings.exchangeRate) : 4100,
            lowStockThreshold: Number(candidate.settings?.lowStockThreshold) >= 1 ? Number(candidate.settings.lowStockThreshold) : 5,
            primaryCurrency: candidate.settings?.primaryCurrency === 'KHR' ? 'KHR' : 'USD',
            rememberLastUsage: candidate.settings?.rememberLastUsage !== false,
            theme: {
              accentId: candidate.settings?.theme?.accentId || 'emerald',
              customHex: candidate.settings?.theme?.customHex || '#10b981',
              bgId: candidate.settings?.theme?.bgId || 'obsidian',
              customBgHex: candidate.settings?.theme?.customBgHex || '#060913'
            }
          },
          products: candidate.products,
          sales: candidate.sales,
          transactions: candidate.transactions,
          debts: candidate.debts
        };
        ui.cart = [];
        ui.discountValue = 0;
        ui.lastExpCurrency = null;
        ui.lastRepayCurrency = null;
        const discInput = document.getElementById('pos-discount-input');
        if (discInput) discInput.value = '0';
        saveState();
        if (!isRememberLastUsageEnabled()) {
          clearPersistedSession();
        } else {
          saveSession();
        }
        renderAll();
        closeModal('settings-modal');
        showToast('បាននាំចូលទិន្នន័យ JSON ដោយជោគជ័យ!', 'success');
      } catch (err) {
        console.error(err);
        showToast('មិនអាចអានឯកសារ JSON បានទេ!', 'error');
      }
    };
    reader.readAsText(file);
  }

  async function resetDemoData() {
    const ok = await showConfirm({
      title: 'កំណត់ទិន្នន័យសាកល្បងឡើងវិញ?',
      message: 'ទិន្នន័យដែលអ្នកបានបញ្ចូលទាំងអស់នឹងត្រូវលុប ហើយបង្ហាញទិន្នន័យគំរូដើមឡើងវិញ។',
      confirmText: '🔄 កំណត់ឡើងវិញ',
      icon: '⚠️'
    });
    if (!ok) return;
    state = getInitialDemoData();
    ui.cart = [];
    ui.discountValue = 0;
    document.getElementById('pos-discount-input').value = 0;
    saveState();
    saveSession();
    renderAll();
    closeModal('settings-modal');
    showToast('បានកំណត់ទិន្នន័យសាកល្បងឡើងវិញរួចរាល់!', 'info');
  }

  /* -------------------------------------------------------
     3B. LAST-USAGE SESSION PERSISTENCE (ចងចាំការប្រើប្រាស់លើកចុងក្រោយ)
     ------------------------------------------------------- */
  function isRememberLastUsageEnabled() {
    return state?.settings?.rememberLastUsage !== false;
  }

  function serializeSession() {
    return {
      version: 1,
      activeTab: ui.activeTab,
      posSearch: ui.posSearch,
      posCategory: ui.posCategory,
      discountType: ui.discountType,
      discountValue: ui.discountValue,
      cart: ui.cart.map(item => ({ productId: item.productId, qty: item.qty })),
      lastPaymentMethod: ui.lastPaymentMethod,
      invSearch: ui.invSearch,
      invCategory: ui.invCategory,
      invStockFilter: ui.invStockFilter,
      finPreset: ui.finPreset,
      finDateFrom: ui.finDateFrom,
      finDateTo: ui.finDateTo,
      finTypeFilter: ui.finTypeFilter,
      lastExpCurrency: ui.lastExpCurrency,
      lastExpenseCategory: ui.lastExpenseCategory,
      lastIncomeCategory: ui.lastIncomeCategory,
      lastRepayCurrency: ui.lastRepayCurrency,
      lastRepayMethod: ui.lastRepayMethod,
      lastProductCategory: ui.lastProductCategory,
      debtSearch: ui.debtSearch,
      debtFilter: ui.debtFilter,
      tabScrolls: ui.tabScrolls,
      lastActiveAt: ui.lastActiveAt || null
    };
  }

  function saveSession({ touchTimestamp = true } = {}) {
    if (isRestoring || !isRememberLastUsageEnabled()) return;
    if (touchTimestamp) {
      ui.lastActiveAt = new Date().toISOString();
    }
    try {
      localStorage.setItem(SESSION_KEY, JSON.stringify(serializeSession()));
    } catch (err) {
      console.warn('Failed to save session state:', err);
    }
  }

  function clearPersistedSession() {
    try {
      localStorage.removeItem(SESSION_KEY);
    } catch (err) {
      console.warn('Failed to clear session state:', err);
    }
  }

  function resetUIState({ keepCart = false } = {}) {
    ui.activeTab = 'dashboard';
    ui.posSearch = '';
    ui.posCategory = 'all';
    if (!keepCart) {
      ui.cart = [];
      ui.discountType = 'usd';
      ui.discountValue = 0;
    }
    ui.checkoutMode = 'paid';
    ui.lastPaymentMethod = '💵 សាច់ប្រាក់';
    ui.invSearch = '';
    ui.invCategory = 'all';
    ui.invStockFilter = 'all';
    ui.finPreset = 'month';
    ui.finDateFrom = '';
    ui.finDateTo = '';
    ui.finTypeFilter = 'all';
    ui.lastExpCurrency = null;
    ui.lastExpenseCategory = '';
    ui.lastIncomeCategory = '';
    ui.lastRepayCurrency = null;
    ui.lastRepayMethod = '💵 សាច់ប្រាក់';
    ui.lastProductCategory = 'ភេសជ្ជៈ';
    ui.debtSearch = '';
    ui.debtFilter = 'unpaid';
    ui.tabScrolls = {};
  }

  function loadSession() {
    if (!isRememberLastUsageEnabled()) {
      clearPersistedSession();
      return;
    }
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return;

      if (TAB_TITLES[parsed.activeTab]) ui.activeTab = parsed.activeTab;
      if (typeof parsed.posSearch === 'string') ui.posSearch = parsed.posSearch;
      if (typeof parsed.posCategory === 'string' && parsed.posCategory) ui.posCategory = parsed.posCategory;
      ui.discountType = parsed.discountType === 'pct' ? 'pct' : 'usd';
      const discVal = Number(parsed.discountValue);
      ui.discountValue = Number.isFinite(discVal) && discVal >= 0 ? discVal : 0;

      if (Array.isArray(parsed.cart)) {
        ui.cart = parsed.cart
          .filter(item => item && typeof item.productId === 'string' && Number(item.qty) > 0)
          .map(item => ({ productId: item.productId, qty: Math.floor(Number(item.qty)) }));
      }

      if (typeof parsed.lastPaymentMethod === 'string' && parsed.lastPaymentMethod) {
        ui.lastPaymentMethod = parsed.lastPaymentMethod;
      }
      if (typeof parsed.invSearch === 'string') ui.invSearch = parsed.invSearch;
      if (typeof parsed.invCategory === 'string' && parsed.invCategory) ui.invCategory = parsed.invCategory;
      if (['all', 'in', 'low', 'out'].includes(parsed.invStockFilter)) {
        ui.invStockFilter = parsed.invStockFilter;
      }

      if (['today', 'month', 'all', 'custom'].includes(parsed.finPreset)) {
        ui.finPreset = parsed.finPreset;
      }
      if (typeof parsed.finDateFrom === 'string') ui.finDateFrom = parsed.finDateFrom;
      if (typeof parsed.finDateTo === 'string') ui.finDateTo = parsed.finDateTo;
      if (['all', 'income', 'expense'].includes(parsed.finTypeFilter)) {
        ui.finTypeFilter = parsed.finTypeFilter;
      }

      if (parsed.lastExpCurrency === 'USD' || parsed.lastExpCurrency === 'KHR') {
        ui.lastExpCurrency = parsed.lastExpCurrency;
      }
      if (typeof parsed.lastExpenseCategory === 'string') ui.lastExpenseCategory = parsed.lastExpenseCategory;
      if (typeof parsed.lastIncomeCategory === 'string') ui.lastIncomeCategory = parsed.lastIncomeCategory;

      if (parsed.lastRepayCurrency === 'USD' || parsed.lastRepayCurrency === 'KHR') {
        ui.lastRepayCurrency = parsed.lastRepayCurrency;
      }
      if (typeof parsed.lastRepayMethod === 'string' && parsed.lastRepayMethod) {
        ui.lastRepayMethod = parsed.lastRepayMethod;
      }
      if (typeof parsed.lastProductCategory === 'string' && parsed.lastProductCategory) {
        ui.lastProductCategory = parsed.lastProductCategory;
      }

      if (typeof parsed.debtSearch === 'string') ui.debtSearch = parsed.debtSearch;
      if (['unpaid', 'settled', 'all'].includes(parsed.debtFilter)) {
        ui.debtFilter = parsed.debtFilter;
      }

      if (parsed.tabScrolls && typeof parsed.tabScrolls === 'object' && !Array.isArray(parsed.tabScrolls)) {
        const cleanScrolls = {};
        for (const tab of Object.keys(TAB_TITLES)) {
          const val = Number(parsed.tabScrolls[tab]);
          if (Number.isFinite(val) && val >= 0) cleanScrolls[tab] = Math.round(val);
        }
        ui.tabScrolls = cleanScrolls;
      }

      if (typeof parsed.lastActiveAt === 'string' && parsed.lastActiveAt) {
        ui.previousActiveAt = parsed.lastActiveAt;
        ui.lastActiveAt = parsed.lastActiveAt;
      }
    } catch (err) {
      console.warn('Failed to load session state:', err);
    }
  }

  function applyRestoredSessionToDOM() {
    const posSearchInput = document.getElementById('pos-search-input');
    if (posSearchInput) posSearchInput.value = ui.posSearch;
    const posSearchClear = document.getElementById('pos-search-clear');
    if (posSearchClear) posSearchClear.classList.toggle('hidden', !ui.posSearch);

    const posDiscInput = document.getElementById('pos-discount-input');
    if (posDiscInput) posDiscInput.value = ui.discountValue > 0 ? String(ui.discountValue) : '0';
    syncDiscountTypeButtons();

    const invSearchInput = document.getElementById('inv-search-input');
    if (invSearchInput) invSearchInput.value = ui.invSearch;
    const invStockSelect = document.getElementById('inv-stock-filter');
    if (invStockSelect) invStockSelect.value = ui.invStockFilter;

    if (ui.finPreset === 'custom') {
      const fromEl = document.getElementById('fin-date-from');
      const toEl = document.getElementById('fin-date-to');
      if (fromEl) fromEl.value = ui.finDateFrom;
      if (toEl) toEl.value = ui.finDateTo;
    } else {
      applyFinancePresetDates(ui.finPreset);
    }
    const finTypeSelect = document.getElementById('fin-type-filter');
    if (finTypeSelect) finTypeSelect.value = ui.finTypeFilter;

    const debtSearchInput = document.getElementById('debt-search-input');
    if (debtSearchInput) debtSearchInput.value = ui.debtSearch;
  }

  /* -------------------------------------------------------
     4. NAVIGATION & HEADER SYNC
     ------------------------------------------------------- */
  const TAB_TITLES = {
    dashboard: '📊 ផ្ទាំងគ្រប់គ្រង',
    pos: '🛒 លក់ទំនិញ (POS)',
    inventory: '📦 គ្រប់គ្រងស្ដុកទំនិញ',
    finance: '💰 ចំណូល និង ចំណាយ',
    debts: '📝 បញ្ជីអតិថិជនជំពាក់'
  };

  function switchTab(tabName, options = {}) {
    if (!TAB_TITLES[tabName]) return;
    const { scrollToTop = true, persist = true } = options;
    ui.activeTab = tabName;

    document.querySelectorAll('.tab-view').forEach(el => {
      el.classList.add('hidden');
    });
    const target = document.getElementById(`view-${tabName}`);
    if (target) {
      target.classList.remove('hidden');
      target.classList.remove('animate-view');
      void target.offsetWidth;
      target.classList.add('animate-view');
    }

    // Update Desktop Nav Styles
    document.querySelectorAll('.nav-btn-desktop').forEach(btn => {
      const isActive = btn.dataset.tab === tabName;
      btn.className = isActive
        ? 'nav-btn-desktop w-full flex items-center gap-3.5 px-4 py-3.5 rounded-2xl text-sm font-bold transition-all duration-200 text-left border theme-nav-desktop-active'
        : 'nav-btn-desktop w-full flex items-center gap-3.5 px-4 py-3.5 rounded-2xl text-sm font-medium transition-all duration-200 text-left text-slate-300 hover:bg-white/5 hover:text-white border border-transparent';
    });

    // Update Mobile Nav Styles
    document.querySelectorAll('.nav-btn-mobile').forEach(btn => {
      const isActive = btn.dataset.tab === tabName;
      btn.className = isActive
        ? 'nav-btn-mobile relative flex flex-col items-center justify-center py-1.5 px-1 rounded-xl text-[10px] font-bold transition border theme-nav-mobile-active'
        : 'nav-btn-mobile relative flex flex-col items-center justify-center py-1.5 px-1 rounded-xl text-[10px] font-medium transition text-slate-400 hover:text-slate-200 border border-transparent';
    });

    document.getElementById('header-page-title').textContent = TAB_TITLES[tabName];

    // Refresh specific tab data
    if (tabName === 'dashboard') renderDashboard();
    if (tabName === 'pos') renderPOS();
    if (tabName === 'inventory') renderInventory();
    if (tabName === 'finance') renderFinance();
    if (tabName === 'debts') renderDebts();

    updateMobileFloatingCartBar();
    if (tabName !== 'pos') toggleMobileCart(false);
    if (scrollToTop) {
      ui.tabScrolls[tabName] = 0;
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    if (persist) saveSession();
  }

  function syncGlobalBadgesAndBranding() {
    document.getElementById('sidebar-shop-name').textContent = state.settings.shopName;
    if (state.settings.shopName) {
      document.title = `${state.settings.shopName} - ប្រព័ន្ធគ្រប់គ្រងការលក់ POSPro`;
    }
    const rateFormatted = Number(state.settings.exchangeRate).toLocaleString('en-US');
    document.getElementById('sidebar-rate-display').textContent = `$1 = ${rateFormatted} ៛`;
    document.getElementById('header-rate-badge').textContent = `${rateFormatted} ៛/$`;

    const discFixedBtn = document.getElementById('discount-type-usd');
    if (discFixedBtn) discFixedBtn.textContent = primarySymbol();

    const threshold = state.settings.lowStockThreshold || 5;
    const lowCount = state.products.filter(p => p.stock <= threshold).length;
    const sbLow = document.getElementById('sidebar-lowstock-badge');
    const mbLow = document.getElementById('mobile-nav-lowstock-badge');
    if (lowCount > 0) {
      sbLow.textContent = lowCount;
      sbLow.classList.remove('hidden');
      mbLow.classList.remove('hidden');
    } else {
      sbLow.classList.add('hidden');
      mbLow.classList.add('hidden');
    }

    const activeDebts = state.debts.filter(d => d.remainingAmount > 0.0005).length;
    const sbDebt = document.getElementById('sidebar-debt-badge');
    const mbDebt = document.getElementById('mobile-nav-debt-badge');
    if (activeDebts > 0) {
      sbDebt.textContent = activeDebts;
      sbDebt.classList.remove('hidden');
      mbDebt.textContent = activeDebts;
      mbDebt.classList.remove('hidden');
      mbDebt.classList.add('flex');
    } else {
      sbDebt.classList.add('hidden');
      mbDebt.classList.add('hidden');
      mbDebt.classList.remove('flex');
    }

    const cartUnits = ui.cart.reduce((sum, i) => sum + i.qty, 0);
    const sbCart = document.getElementById('sidebar-cart-badge');
    const mbCart = document.getElementById('mobile-nav-cart-badge');
    if (cartUnits > 0) {
      sbCart.textContent = cartUnits;
      sbCart.classList.remove('hidden');
      mbCart.textContent = cartUnits;
      mbCart.classList.remove('hidden');
      mbCart.classList.add('flex');
    } else {
      sbCart.classList.add('hidden');
      mbCart.classList.add('hidden');
      mbCart.classList.remove('flex');
    }
  }

  function updateClock() {
    const now = new Date();
    const dayName = KHMER_DAYS[now.getDay()];
    const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    document.getElementById('header-clock').textContent = `ថ្ងៃ${dayName} ទី ${formatKhmerDate(now)} • ម៉ោង ${timeStr}`;
  }

  /* -------------------------------------------------------
     5. TAB 1: DASHBOARD (ផ្ទាំងគ្រប់គ្រង)
     ------------------------------------------------------- */
  function renderDashboard() {
    const todayStr = getLocalDateStr();
    const threshold = state.settings.lowStockThreshold || 5;

    // Today's sales
    const todaySales = state.sales.filter(s => getLocalDateStr(s.createdAt) === todayStr);
    const todaySalesUSD = roundPrecise(todaySales.reduce((sum, s) => sum + (s.totalUSD || 0), 0));

    // Total Profit (Gross profit from all sales = Revenue - COGS)
    const totalGrossProfitUSD = roundPrecise(
      state.sales.reduce((sum, s) => sum + ((s.totalUSD || 0) - (s.totalCostUSD || 0)), 0)
    );
    const totalIncomeUSD = roundPrecise(
      state.transactions.filter(t => t.type === 'income').reduce((s, t) => s + t.amountUSD, 0)
    );
    const totalExpenseUSD = roundPrecise(
      state.transactions.filter(t => t.type === 'expense').reduce((s, t) => s + t.amountUSD, 0)
    );
    const netProfitUSD = roundPrecise(totalIncomeUSD - totalExpenseUSD);

    // Low stock
    const lowStockItems = state.products
      .filter(p => p.stock <= threshold)
      .sort((a, b) => a.stock - b.stock);
    const outStockCount = lowStockItems.filter(p => p.stock <= 0).length;

    // Unpaid debts
    const activeDebts = state.debts.filter(d => d.remainingAmount > 0.0005);
    const totalUnpaidDebtUSD = roundPrecise(activeDebts.reduce((sum, d) => sum + d.remainingAmount, 0));

    // Populate KPI Cards
    document.getElementById('kpi-today-sales-usd').textContent = formatPrimary(todaySalesUSD);
    document.getElementById('kpi-today-sales-khr').textContent = formatSecondary(todaySalesUSD);
    document.getElementById('kpi-today-orders').textContent = `${todaySales.length} វិក្កយបត្រថ្ងៃនេះ`;

    document.getElementById('kpi-total-profit-usd').textContent = formatPrimary(totalGrossProfitUSD);
    document.getElementById('kpi-total-profit-khr').textContent = formatSecondary(totalGrossProfitUSD);
    document.getElementById('kpi-net-profit-note').textContent = `សាច់ប្រាក់សុទ្ធ៖ ${formatPrimary(netProfitUSD)}`;

    document.getElementById('kpi-low-stock-count').textContent = `${lowStockItems.length} មុខ`;
    document.getElementById('kpi-low-stock-sub').textContent = lowStockItems.length === 0
      ? 'ស្ដុកទំនិញមានគ្រប់គ្រាន់'
      : `${outStockCount} អស់ស្ដុក • ${lowStockItems.length - outStockCount} ជិតអស់`;
    document.getElementById('kpi-total-products').textContent = `សរុប ${state.products.length} មុខទំនិញ`;

    document.getElementById('kpi-unpaid-debt-usd').textContent = formatPrimary(totalUnpaidDebtUSD);
    document.getElementById('kpi-unpaid-debt-khr').textContent = formatSecondary(totalUnpaidDebtUSD);
    document.getElementById('kpi-active-debtors').textContent = `${activeDebts.length} បញ្ជីកំពុងជំពាក់`;

    const chartSub = document.getElementById('dashboard-chart-subtitle');
    if (chartSub) {
      chartSub.textContent = `ទិន្នន័យសង្ខេបប្រចាំថ្ងៃគិតជា${isKHRPrimary() ? 'រៀល (៛)' : 'ដុល្លារ ($)'}`;
    }

    // 7-Day Sales Mini Bar Chart
    const chartEl = document.getElementById('dashboard-7day-chart');
    const days = [];
    for (let i = -6; i <= 0; i++) {
      const dStr = getOffsetDateStr(i);
      const dObj = new Date();
      dObj.setDate(dObj.getDate() + i);
      const dayTotal = roundPrecise(
        state.sales
          .filter(s => getLocalDateStr(s.createdAt) === dStr)
          .reduce((sum, s) => sum + (s.totalUSD || 0), 0)
      );
      days.push({
        label: i === 0 ? 'ថ្ងៃនេះ' : `${dObj.getDate()}/${dObj.getMonth() + 1}`,
        total: dayTotal,
        isToday: i === 0
      });
    }
    const maxDay = Math.max(...days.map(d => d.total), 10);
    chartEl.innerHTML = days.map(d => {
      const heightPct = Math.max(8, Math.round((d.total / maxDay) * 100));
      const barStyle = d.isToday
        ? `height: ${d.total > 0 ? heightPct : 6}%; background: linear-gradient(180deg, var(--accent-2), var(--accent)); box-shadow: 0 6px 18px -4px rgba(var(--accent-rgb), 0.45);`
        : d.total > 0
          ? `height: ${heightPct}%; background: linear-gradient(180deg, rgba(var(--accent-rgb), 0.78), rgba(var(--accent-rgb), 0.45));`
          : `height: 6%; background: rgba(51, 65, 85, 0.4);`;

      return `
        <div class="flex flex-col items-center justify-end h-full gap-1.5 group">
          <span class="text-[10px] font-semibold ${d.total > 0 ? 'theme-text' : 'text-slate-500'} truncate max-w-full">
            ${formatChartValue(d.total)}
          </span>
          <div class="w-full max-w-[40px] flex-1 flex items-end bg-slate-900/60 rounded-xl p-1 border border-white/5">
            <div
              style="${barStyle}"
              class="w-full rounded-lg transition-all duration-500 group-hover:brightness-110"
              title="${d.label}: ${formatPrimary(d.total)}"
            ></div>
          </div>
          <span class="text-[10px] ${d.isToday ? 'theme-text font-bold' : 'text-slate-400'}">${d.label}</span>
        </div>
      `;
    }).join('');

    // Low Stock Alert List
    const lowEl = document.getElementById('dashboard-low-stock-list');
    if (lowStockItems.length === 0) {
      lowEl.innerHTML = `
        <div class="h-full flex flex-col items-center justify-center py-8 text-center">
          <span class="text-4xl mb-2">✅</span>
          <p class="text-sm font-semibold text-emerald-400">ស្ដុកទំនិញទាំងអស់មានគ្រប់គ្រាន់!</p>
          <p class="text-xs text-slate-400 mt-0.5">គ្មានទំនិញក្រោមកម្រិត ${threshold} ទេ</p>
        </div>
      `;
    } else {
      lowEl.innerHTML = lowStockItems.map(p => `
        <div class="flex items-center justify-between gap-3 p-2.5 rounded-2xl bg-slate-900/70 border border-white/5 hover:border-amber-500/30 transition">
          <div class="flex items-center gap-3 min-w-0">
            ${renderMediaThumb(p, 'w-10 h-10 text-xl')}
            <div class="min-w-0">
              <p class="text-sm font-semibold text-white truncate">${escapeHTML(p.name)}</p>
              <p class="text-[11px] text-slate-400">${escapeHTML(p.category)}</p>
            </div>
          </div>
          <div class="flex items-center gap-2 shrink-0">
            <span class="px-2.5 py-1 rounded-xl text-xs font-bold ${
              p.stock <= 0
                ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
            }">
              ${p.stock <= 0 ? 'អស់ស្ដុក (0)' : `សល់ ${p.stock}`}
            </span>
            <button onclick="App.quickRestock('${p.id}')" class="px-2.5 py-1 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/30 text-emerald-300 text-xs font-bold transition" title="បន្ថែមស្ដុករហ័ស">
              +ស្ដុក
            </button>
          </div>
        </div>
      `).join('');
    }

    // Recent Transactions Table
    const recentBody = document.getElementById('dashboard-recent-sales');
    const recentSales = [...state.sales]
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, 8);

    if (recentSales.length === 0) {
      recentBody.innerHTML = `
        <tr>
          <td colspan="7" class="py-10 text-center text-slate-400">
            <div class="text-3xl mb-2">🧾</div>
            មិនទាន់មានប្រតិបត្តិការលក់នៅឡើយទេ
          </td>
        </tr>
      `;
    } else {
      recentBody.innerHTML = recentSales.map(s => {
        const itemsCount = s.items.reduce((sum, i) => sum + i.qty, 0);
        const statusBadge = s.paymentStatus === 'paid'
          ? '<span class="px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/25 text-xs font-semibold">✅ បង់ប្រាក់រួច</span>'
          : s.paymentStatus === 'partial'
            ? '<span class="px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/25 text-xs font-semibold">🟡 សងខ្លះ</span>'
            : '<span class="px-2.5 py-1 rounded-full bg-rose-500/15 text-rose-300 border border-rose-500/25 text-xs font-semibold">📝 ជំពាក់</span>';

        return `
          <tr class="hover:bg-white/[0.03] transition">
            <td class="py-3 px-3 font-semibold text-cyan-300">${escapeHTML(s.invoiceNo)}</td>
            <td class="py-3 px-3 text-slate-200">${escapeHTML(s.customerName || 'អតិថិជនទូទៅ')}</td>
            <td class="py-3 px-3 text-slate-300 text-xs">${s.items.length} មុខ (${itemsCount} ឯកតា)</td>
            <td class="py-3 px-3 text-slate-400 text-xs">${formatKhmerDateTime(s.createdAt)}</td>
            <td class="py-3 px-3">${statusBadge}</td>
            <td class="py-3 px-3 text-right">
              <div class="font-bold text-white">${formatPrimary(s.totalUSD)}</div>
              <div class="text-[11px] text-amber-300">${formatSecondary(s.totalUSD)}</div>
            </td>
            <td class="py-3 px-3 text-right">
              <button onclick="App.openReceiptModal('${s.id}')" class="px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/15 border border-white/10 text-xs font-medium text-slate-200 transition">
                🖨️ មើលវិក្កយបត្រ
              </button>
            </td>
          </tr>
        `;
      }).join('');
    }
  }

  /* -------------------------------------------------------
     6. TAB 2: POS (លក់ទំនិញ)
     ------------------------------------------------------- */
  function renderPOS() {
    renderPOSCategories();
    renderPOSProductGrid();
    renderPOSCart();
  }

  function renderPOSCategories() {
    const categories = ['all', ...new Set(state.products.map(p => p.category).filter(Boolean))];
    if (!categories.includes(ui.posCategory)) {
      ui.posCategory = 'all';
      saveSession({ touchTimestamp: false });
    }

    const container = document.getElementById('pos-category-pills');
    container.innerHTML = categories.map(cat => {
      const active = ui.posCategory === cat;
      const label = cat === 'all' ? '🏷️ ទាំងអស់' : escapeHTML(cat);
      return `
        <button
          data-cat="${escapeHTML(cat)}"
          onclick="App.setPOSCategory(this.dataset.cat)"
          class="px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition ${
            active
              ? 'theme-pill-active font-bold'
              : 'bg-white/5 hover:bg-white/10 text-slate-300 border border-white/10'
          }"
        >
          ${label}
        </button>
      `;
    }).join('');
  }

  function setPOSCategory(cat) {
    ui.posCategory = cat;
    saveSession();
    renderPOSCategories();
    renderPOSProductGrid();
  }

  function clearPOSSearch() {
    ui.posSearch = '';
    saveSession();
    const input = document.getElementById('pos-search-input');
    input.value = '';
    document.getElementById('pos-search-clear').classList.add('hidden');
    renderPOSProductGrid();
    input.focus();
  }

  function renderPOSProductGrid() {
    const q = ui.posSearch.trim().toLowerCase();
    const threshold = state.settings.lowStockThreshold || 5;

    const filtered = state.products.filter(p => {
      const matchCat = ui.posCategory === 'all' || p.category === ui.posCategory;
      const matchSearch = !q ||
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q);
      return matchCat && matchSearch;
    });

    const grid = document.getElementById('pos-product-grid');
    if (filtered.length === 0) {
      grid.innerHTML = `
        <div class="col-span-full glass-card rounded-3xl p-10 text-center">
          <div class="text-4xl mb-2">🔍</div>
          <p class="text-sm font-semibold text-slate-200">រកមិនឃើញទំនិញដែលត្រូវគ្នាទេ</p>
          <p class="text-xs text-slate-400 mt-1">សាកល្បងស្វែងរកពាក្យផ្សេង ឬបន្ថែមទំនិញថ្មី</p>
        </div>
      `;
      return;
    }

    grid.innerHTML = filtered.map(p => {
      const inCart = ui.cart.find(c => c.productId === p.id);
      const inCartQty = inCart ? inCart.qty : 0;
      const remainingAvailable = p.stock - inCartQty;
      const outOfStock = p.stock <= 0;
      const stockColor = p.stock <= 0
        ? 'bg-rose-500/20 text-rose-300 border-rose-500/30'
        : p.stock <= threshold
          ? 'bg-amber-500/20 text-amber-300 border-amber-500/30'
          : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/25';

      return `
        <div
          role="button"
          tabindex="${outOfStock ? '-1' : '0'}"
          aria-disabled="${outOfStock ? 'true' : 'false'}"
          onclick="${outOfStock ? '' : `App.addToCart('${p.id}')`}"
          onkeydown="${outOfStock ? '' : `if(event.key==='Enter'||event.key===' '){event.preventDefault();App.addToCart('${p.id}');}`}"
          class="glass-card rounded-3xl p-3.5 text-left flex flex-col justify-between gap-2.5 transition-all duration-200 group relative select-none ${
            outOfStock
              ? 'opacity-50 cursor-not-allowed'
              : 'cursor-pointer hover:border-white/25 hover:-translate-y-0.5 active:scale-[0.98]'
          } ${inCartQty > 0 ? 'theme-ring-active' : ''}"
        >
          <div class="flex items-start justify-between gap-2">
            ${renderMediaThumb(p, 'w-12 h-12 text-2xl')}
            <div class="flex flex-col items-end gap-1">
              <span class="px-2 py-0.5 rounded-lg text-[10px] font-bold border ${stockColor}">
                ${outOfStock ? 'អស់ស្ដុក' : `សល់ ${remainingAvailable}`}
              </span>
              ${inCartQty > 0 ? `
                <div onclick="event.stopPropagation()" class="inline-flex items-center gap-1 rounded-xl bg-slate-950/80 border theme-border-soft p-0.5 shadow-md">
                  <button type="button" onclick="event.stopPropagation(); App.updateCartQty('${p.id}', -1)" class="w-6 h-6 rounded-lg bg-white/10 hover:bg-white/20 text-white font-bold text-xs flex items-center justify-center transition" title="ដក ១">−</button>
                  <span class="px-1.5 text-xs font-extrabold theme-text">${inCartQty}</span>
                  <button type="button" onclick="event.stopPropagation(); App.updateCartQty('${p.id}', 1)" class="w-6 h-6 rounded-lg theme-bg-solid font-bold text-xs flex items-center justify-center transition" title="បន្ថែម ១">+</button>
                </div>
              ` : ''}
            </div>
          </div>

          <div>
            <p class="text-[11px] text-slate-400 truncate">${escapeHTML(p.category)}</p>
            <h4 class="font-bold text-sm text-white line-clamp-2 leading-snug mt-0.5 min-h-[2.4rem]">
              ${escapeHTML(p.name)}
            </h4>
          </div>

          <div class="pt-2 border-t border-white/5 flex items-baseline justify-between gap-1">
            <span class="text-base font-extrabold text-emerald-400">${formatPrimary(p.price)}</span>
            <span class="text-[11px] font-semibold text-amber-300">${formatSecondary(p.price)}</span>
          </div>
        </div>
      `;
    }).join('');
  }

  function reconcileCartWithStock() {
    const cleaned = [];
    let changed = false;
    for (const item of ui.cart) {
      const prod = state.products.find(p => p.id === item.productId);
      if (!prod || prod.stock <= 0) {
        changed = true;
        continue;
      }
      if (item.qty > prod.stock) {
        cleaned.push({ productId: item.productId, qty: prod.stock });
        changed = true;
      } else if (item.qty > 0) {
        cleaned.push(item);
      }
    }
    if (changed) {
      ui.cart = cleaned;
      saveSession({ touchTimestamp: false });
    }
  }

  function addToCart(productId) {
    const product = state.products.find(p => p.id === productId);
    if (!product) return;
    if (product.stock <= 0) {
      showToast(`ទំនិញ "${product.name}" អស់ស្ដុកហើយ!`, 'warning');
      return;
    }

    const existing = ui.cart.find(c => c.productId === productId);
    if (existing) {
      if (existing.qty >= product.stock) {
        showToast(`ស្ដុក "${product.name}" មានត្រឹម ${product.stock} ប៉ុណ្ណោះ!`, 'warning');
        return;
      }
      existing.qty += 1;
    } else {
      ui.cart.push({ productId, qty: 1 });
    }

    saveSession();
    renderPOSProductGrid();
    renderPOSCart();
    syncGlobalBadgesAndBranding();
  }

  function updateCartQty(productId, delta) {
    const idx = ui.cart.findIndex(c => c.productId === productId);
    if (idx === -1) return;

    const product = state.products.find(p => p.id === productId);
    if (!product) {
      ui.cart.splice(idx, 1);
      saveSession();
      renderPOS();
      return;
    }

    const nextQty = ui.cart[idx].qty + delta;
    if (nextQty <= 0) {
      ui.cart.splice(idx, 1);
    } else if (nextQty > product.stock) {
      showToast(`ស្ដុក "${product.name}" មានត្រឹម ${product.stock} ប៉ុណ្ណោះ!`, 'warning');
      return;
    } else {
      ui.cart[idx].qty = nextQty;
    }

    saveSession();
    renderPOSProductGrid();
    renderPOSCart();
    syncGlobalBadgesAndBranding();
  }

  function removeFromCart(productId) {
    ui.cart = ui.cart.filter(c => c.productId !== productId);
    saveSession();
    renderPOSProductGrid();
    renderPOSCart();
    syncGlobalBadgesAndBranding();
  }

  async function clearCart() {
    if (ui.cart.length === 0) return;
    const ok = await showConfirm({
      title: 'សម្អាតកន្ត្រកទំនិញ?',
      message: 'តើអ្នកពិតជាចង់ដកទំនិញទាំងអស់ចេញពីកន្ត្រកមែនទេ?',
      confirmText: '🗑️ សម្អាត',
      icon: '🛒'
    });
    if (!ok) return;
    ui.cart = [];
    ui.discountValue = 0;
    document.getElementById('pos-discount-input').value = 0;
    saveSession();
    renderPOSProductGrid();
    renderPOSCart();
    syncGlobalBadgesAndBranding();
  }

  function syncDiscountTypeButtons() {
    const usdBtn = document.getElementById('discount-type-usd');
    const pctBtn = document.getElementById('discount-type-pct');
    if (!usdBtn || !pctBtn) return;
    if (ui.discountType === 'usd') {
      usdBtn.className = 'px-2.5 py-1.5 text-xs font-bold theme-bg-solid transition';
      pctBtn.className = 'px-2.5 py-1.5 text-xs font-bold text-slate-300 hover:text-white transition';
    } else {
      pctBtn.className = 'px-2.5 py-1.5 text-xs font-bold theme-bg-solid transition';
      usdBtn.className = 'px-2.5 py-1.5 text-xs font-bold text-slate-300 hover:text-white transition';
    }
  }

  function setDiscountType(type) {
    ui.discountType = type;
    syncDiscountTypeButtons();
    saveSession();
    renderPOSCartSummary();
  }

  function calculateCartTotals() {
    reconcileCartWithStock();
    let subtotalUSD = 0;
    let totalCostUSD = 0;
    let totalUnits = 0;

    const detailedItems = ui.cart.map(c => {
      const p = state.products.find(prod => prod.id === c.productId);
      const lineTotal = roundPrecise(p.price * c.qty);
      const lineCost = roundPrecise(p.costPrice * c.qty);
      subtotalUSD += lineTotal;
      totalCostUSD += lineCost;
      totalUnits += c.qty;
      return {
        product: p,
        qty: c.qty,
        lineTotal,
        lineCost
      };
    });

    subtotalUSD = roundPrecise(subtotalUSD);
    totalCostUSD = roundPrecise(totalCostUSD);

    const rawDisc = Math.max(0, Number(ui.discountValue) || 0);
    let discountUSD = 0;
    if (ui.discountType === 'pct') {
      const pct = Math.min(100, rawDisc);
      discountUSD = roundPrecise((subtotalUSD * pct) / 100);
    } else {
      discountUSD = roundPrecise(Math.min(subtotalUSD, parsePrimaryToUSD(rawDisc)));
    }

    const totalUSD = roundPrecise(Math.max(0, subtotalUSD - discountUSD));

    return {
      detailedItems,
      totalUnits,
      subtotalUSD,
      discountUSD,
      totalUSD,
      totalCostUSD
    };
  }

  function renderPOSCart() {
    const totals = calculateCartTotals();
    const itemsEl = document.getElementById('pos-cart-items');

    if (totals.detailedItems.length === 0) {
      itemsEl.innerHTML = `
        <div class="h-full flex flex-col items-center justify-center py-10 text-center">
          <div class="w-16 h-16 rounded-3xl bg-white/5 flex items-center justify-center text-3xl mb-3">🛒</div>
          <p class="text-sm font-semibold text-slate-300">កន្ត្រកទំនិញនៅទទេ</p>
          <p class="text-xs text-slate-500 mt-1">សូមចុចលើទំនិញខាងឆ្វេងដើម្បីបញ្ចូលក្នុងការលក់</p>
        </div>
      `;
    } else {
      itemsEl.innerHTML = totals.detailedItems.map(({ product, qty, lineTotal }) => `
        <div class="rounded-2xl bg-slate-900/75 border border-white/10 p-3 space-y-2">
          <div class="flex items-start justify-between gap-2.5">
            <div class="flex items-center gap-2.5 min-w-0">
              ${renderMediaThumb(product, 'w-10 h-10 text-xl')}
              <div class="min-w-0">
                <p class="text-sm font-bold text-white leading-snug line-clamp-2">${escapeHTML(product.name)}</p>
                <p class="text-[11px] text-slate-400">${formatPrimary(product.price)} / ១ ឯកតា</p>
              </div>
            </div>
            <button type="button" onclick="App.removeFromCart('${product.id}')" class="w-8 h-8 rounded-xl bg-rose-500/15 hover:bg-rose-500/30 text-rose-300 text-xs flex items-center justify-center transition shrink-0" title="ដកចេញ">🗑️</button>
          </div>

          <div class="flex items-center justify-between gap-2 pt-2 border-t border-white/5">
            <div class="flex items-center gap-1.5">
              <button type="button" onclick="App.updateCartQty('${product.id}', -1)" class="w-8 h-8 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-base flex items-center justify-center transition">−</button>
              <span class="min-w-[2rem] text-center text-sm font-extrabold text-white">${qty}</span>
              <button type="button" onclick="App.updateCartQty('${product.id}', 1)" class="w-8 h-8 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/35 text-emerald-300 font-bold text-base flex items-center justify-center transition">+</button>
            </div>
            <div class="text-right">
              <span class="text-sm font-extrabold theme-text">${formatPrimary(lineTotal)}</span>
              <span class="block text-[10px] text-slate-400">${formatSecondary(lineTotal)}</span>
            </div>
          </div>
        </div>
      `).join('');
    }

    renderPOSCartSummary(totals);
  }

  function renderPOSCartSummary(precomputedTotals = null) {
    const totals = precomputedTotals || calculateCartTotals();
    document.getElementById('cart-item-summary').textContent = `${totals.detailedItems.length} មុខ (${totals.totalUnits} ឯកតា)`;
    document.getElementById('cart-subtotal-display').textContent = formatBothInline(totals.subtotalUSD);
    document.getElementById('cart-discount-display').textContent = `-${formatBothInline(totals.discountUSD)}`;
    document.getElementById('cart-total-usd').textContent = formatPrimary(totals.totalUSD);
    document.getElementById('cart-total-khr').textContent = formatSecondary(totals.totalUSD);

    const checkoutBtn = document.getElementById('pos-checkout-btn');
    checkoutBtn.disabled = totals.detailedItems.length === 0;

    updateMobileFloatingCartBar(totals);
  }

  function updateMobileFloatingCartBar(precomputedTotals = null) {
    const totals = precomputedTotals || calculateCartTotals();

    // Update POS top bar cart button (always visible on < lg)
    const topBtn = document.getElementById('pos-top-cart-btn');
    const topLbl = document.getElementById('pos-top-cart-label');
    if (topBtn && topLbl) {
      if (totals.totalUnits > 0) {
        topBtn.className = 'lg:hidden flex-1 sm:flex-initial px-4 py-2.5 rounded-2xl theme-btn-primary text-xs font-bold transition whitespace-nowrap flex items-center justify-center gap-1.5';
        topLbl.textContent = `មើលកន្ត្រក (${totals.totalUnits}) • ${formatPrimary(totals.totalUSD)}`;
      } else {
        topBtn.className = 'lg:hidden flex-1 sm:flex-initial px-4 py-2.5 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold text-slate-100 transition whitespace-nowrap flex items-center justify-center gap-1.5';
        topLbl.textContent = 'កន្ត្រក (0)';
      }
    }

    const bar = document.getElementById('mobile-floating-cart-bar');
    if (ui.activeTab !== 'pos') {
      bar.classList.add('hidden');
      return;
    }
    if (totals.totalUnits > 0) {
      bar.classList.remove('hidden');
      document.getElementById('mobile-cart-count').textContent = totals.totalUnits;
      document.getElementById('mobile-cart-usd').textContent = formatPrimary(totals.totalUSD);
      document.getElementById('mobile-cart-khr').textContent = formatSecondary(totals.totalUSD);
    } else {
      bar.classList.add('hidden');
    }
  }

  function toggleMobileCart(show) {
    const drawer = document.getElementById('pos-cart-drawer');
    if (show) {
      drawer.classList.remove('hidden');
      document.body.classList.add('overflow-hidden', 'lg:overflow-auto');
    } else {
      drawer.classList.add('hidden');
      document.body.classList.remove('overflow-hidden', 'lg:overflow-auto');
    }
  }

  /* -------------------------------------------------------
     CHECKOUT MODAL & RECEIPT GENERATION
     ------------------------------------------------------- */
  function openCheckoutModal() {
    const totals = calculateCartTotals();
    if (totals.detailedItems.length === 0) {
      showToast('សូមជ្រើសរើសទំនិញជាមុនសិន!', 'warning');
      return;
    }

    document.getElementById('chk-items-count').textContent = totals.totalUnits;
    document.getElementById('chk-total-usd').textContent = formatPrimary(totals.totalUSD);
    document.getElementById('chk-total-khr').textContent = formatSecondary(totals.totalUSD);

    const discEl = document.getElementById('chk-discount-note');
    if (totals.discountUSD > 0) {
      discEl.textContent = `បានបញ្ចុះតម្លៃ៖ -${formatPrimary(totals.discountUSD)}`;
      discEl.classList.remove('hidden');
    } else {
      discEl.classList.add('hidden');
    }

    // Reset fields matching primary currency
    document.getElementById('chk-paid-customer').value = '';
    const payMethodEl = document.getElementById('chk-payment-method');
    if (payMethodEl && ui.lastPaymentMethod && [...payMethodEl.options].some(opt => opt.value === ui.lastPaymentMethod)) {
      payMethodEl.value = ui.lastPaymentMethod;
    }
    if (isKHRPrimary()) {
      document.getElementById('chk-recv-usd').value = '';
      document.getElementById('chk-recv-khr').value = String(toKHR(totals.totalUSD));
    } else {
      document.getElementById('chk-recv-usd').value = totals.totalUSD.toFixed(2);
      document.getElementById('chk-recv-khr').value = '';
    }
    const depLbl = document.getElementById('chk-debt-deposit-label');
    if (depLbl) depLbl.textContent = `ប្រាក់កក់ / បង់មុន (${primarySymbol()})`;
    document.getElementById('chk-debt-customer').value = '';
    document.getElementById('chk-debt-phone').value = '';
    document.getElementById('chk-debt-deposit').value = '0';
    document.getElementById('chk-debt-note').value = '';

    // Populate existing debtors datalist
    const debtorNames = [...new Set(state.debts.map(d => d.customerName).filter(Boolean))];
    document.getElementById('existing-debtors-list').innerHTML = debtorNames
      .map(name => `<option value="${escapeHTML(name)}"></option>`)
      .join('');

    setCheckoutMode('paid');
    updateCheckoutChange();
    updateDebtRemainingPreview();
    openModal('checkout-modal');
  }

  function setCheckoutMode(mode) {
    ui.checkoutMode = mode;
    const paidBtn = document.getElementById('chk-opt-paid');
    const debtBtn = document.getElementById('chk-opt-debt');
    const paidFields = document.getElementById('chk-paid-fields');
    const debtFields = document.getElementById('chk-debt-fields');

    if (mode === 'paid') {
      paidBtn.className = 'p-3.5 rounded-2xl border-2 border-emerald-500 bg-emerald-500/15 text-emerald-300 text-left transition flex items-center gap-2.5';
      debtBtn.className = 'p-3.5 rounded-2xl border-2 border-white/10 bg-white/5 text-slate-300 hover:border-white/25 text-left transition flex items-center gap-2.5';
      paidFields.classList.remove('hidden');
      debtFields.classList.add('hidden');
    } else {
      debtBtn.className = 'p-3.5 rounded-2xl border-2 border-rose-500 bg-rose-500/15 text-rose-300 text-left transition flex items-center gap-2.5';
      paidBtn.className = 'p-3.5 rounded-2xl border-2 border-white/10 bg-white/5 text-slate-300 hover:border-white/25 text-left transition flex items-center gap-2.5';
      debtFields.classList.remove('hidden');
      paidFields.classList.add('hidden');
    }
  }

  function fillExactCash() {
    const totals = calculateCartTotals();
    if (isKHRPrimary()) {
      document.getElementById('chk-recv-usd').value = '';
      document.getElementById('chk-recv-khr').value = String(toKHR(totals.totalUSD));
    } else {
      document.getElementById('chk-recv-usd').value = totals.totalUSD.toFixed(2);
      document.getElementById('chk-recv-khr').value = '';
    }
    updateCheckoutChange();
  }

  function updateCheckoutChange() {
    const totals = calculateCartTotals();
    const recvUSD = Math.max(0, Number(document.getElementById('chk-recv-usd').value) || 0);
    const recvKHR = Math.max(0, Number(document.getElementById('chk-recv-khr').value) || 0);
    const rate = state.settings.exchangeRate || 4100;
    const totalReceivedUSD = roundPrecise(recvUSD + recvKHR / rate);
    const diffUSD = roundPrecise(totalReceivedUSD - totals.totalUSD);

    const lbl = document.getElementById('chk-change-label');
    const chgUsdEl = document.getElementById('chk-change-usd');
    const chgKhrEl = document.getElementById('chk-change-khr');

    if (diffUSD >= -0.0005) {
      const cleanDiff = Math.max(0, diffUSD);
      lbl.textContent = 'ប្រាក់អាប់ត្រឡប់៖';
      chgUsdEl.className = 'font-bold text-cyan-400';
      chgUsdEl.textContent = formatPrimary(cleanDiff);
      chgKhrEl.textContent = formatSecondary(cleanDiff);
    } else {
      lbl.textContent = 'នៅខ្វះប្រាក់៖';
      chgUsdEl.className = 'font-bold text-rose-400';
      chgUsdEl.textContent = formatPrimary(Math.abs(diffUSD));
      chgKhrEl.textContent = formatSecondary(Math.abs(diffUSD));
    }
  }

  function updateDebtRemainingPreview() {
    const totals = calculateCartTotals();
    const depositUSD = parsePrimaryToUSD(document.getElementById('chk-debt-deposit').value);
    const remaining = roundPrecise(Math.max(0, totals.totalUSD - depositUSD));
    document.getElementById('chk-debt-remaining-preview').textContent = formatBothInline(remaining);
  }

  function submitCheckout(event) {
    event.preventDefault();
    const totals = calculateCartTotals();
    if (totals.detailedItems.length === 0) {
      showToast('កន្ត្រកទំនិញទទេ!', 'error');
      return;
    }

    // Final stock guard
    for (const item of totals.detailedItems) {
      if (item.qty > item.product.stock) {
        showToast(`ស្ដុក "${item.product.name}" មិនគ្រប់គ្រាន់ទេ!`, 'error');
        return;
      }
    }

    const rate = state.settings.exchangeRate || 4100;
    const nowISO = new Date().toISOString();
    const todayStr = getLocalDateStr();
    const invoiceNo = generateInvoiceNumber();

    let customerName = 'អតិថិជនទូទៅ';
    let customerPhone = '';
    let paymentStatus = 'paid';
    let paymentMethod = document.getElementById('chk-payment-method').value;
    let receivedUSD = totals.totalUSD;
    let changeUSD = 0;
    let paidUSD = totals.totalUSD;
    let debtNote = '';

    if (ui.checkoutMode === 'paid') {
      ui.lastPaymentMethod = paymentMethod;
      customerName = document.getElementById('chk-paid-customer').value.trim() || 'អតិថិជនទូទៅ';
      const recvU = Math.max(0, Number(document.getElementById('chk-recv-usd').value) || 0);
      const recvK = Math.max(0, Number(document.getElementById('chk-recv-khr').value) || 0);
      const combinedRecv = roundPrecise(recvU + recvK / rate);
      if (combinedRecv > 0 && combinedRecv + 0.0005 < totals.totalUSD) {
        showToast('ប្រាក់ទទួលបានតិចជាងទឹកប្រាក់ត្រូវបង់! សូមពិនិត្យឡើងវិញ ឬជ្រើសរើស "ជំពាក់"។', 'warning');
        return;
      }
      receivedUSD = combinedRecv > 0 ? combinedRecv : totals.totalUSD;
      changeUSD = roundPrecise(Math.max(0, receivedUSD - totals.totalUSD));
    } else {
      customerName = document.getElementById('chk-debt-customer').value.trim();
      if (!customerName) {
        showToast('សូមបញ្ចូលឈ្មោះអតិថិជនដែលជំពាក់!', 'warning');
        document.getElementById('chk-debt-customer').focus();
        return;
      }
      customerPhone = document.getElementById('chk-debt-phone').value.trim();
      const deposit = parsePrimaryToUSD(document.getElementById('chk-debt-deposit').value);
      if (deposit + 0.0005 >= totals.totalUSD && totals.totalUSD > 0) {
        showToast('ទឹកប្រាក់កក់ស្មើ ឬលើសពីតម្លៃសរុប! សូមជ្រើសរើស "បង់ប្រាក់រួច"។', 'warning');
        return;
      }
      paidUSD = deposit;
      receivedUSD = deposit;
      changeUSD = 0;
      paymentStatus = deposit > 0 ? 'partial' : 'debt';
      paymentMethod = '📝 ជំពាក់';
      debtNote = document.getElementById('chk-debt-note').value.trim();
    }

    // 1. Auto-deduct inventory stock
    for (const item of totals.detailedItems) {
      item.product.stock = Math.max(0, item.product.stock - item.qty);
    }

    // 2. Create Sale Record
    const saleId = genId('sale');
    const saleRecord = {
      id: saleId,
      invoiceNo,
      createdAt: nowISO,
      customerName,
      customerPhone,
      paymentStatus,
      paymentMethod,
      items: totals.detailedItems.map(i => ({
        productId: i.product.id,
        name: i.product.name,
        emoji: i.product.emoji || '📦',
        qty: i.qty,
        price: i.product.price,
        costPrice: i.product.costPrice
      })),
      subtotalUSD: totals.subtotalUSD,
      discountUSD: totals.discountUSD,
      totalUSD: totals.totalUSD,
      paidUSD,
      receivedUSD,
      changeUSD,
      totalCostUSD: totals.totalCostUSD
    };
    state.sales.unshift(saleRecord);

    // 3. Auto-log Income OR Create Debt Record
    if (ui.checkoutMode === 'paid') {
      if (totals.totalUSD > 0) {
        state.transactions.unshift({
          id: genId('tx'),
          type: 'income',
          category: 'ការលក់ទំនិញ',
          description: `លក់ទំនិញ (${invoiceNo})${customerName !== 'អតិថិជនទូទៅ' ? ' - ' + customerName : ''}`,
          amountUSD: totals.totalUSD,
          date: todayStr,
          createdAt: nowISO,
          source: 'sale',
          refId: saleId
        });
      }
    } else {
      const remainingAmount = roundPrecise(Math.max(0, totals.totalUSD - paidUSD));
      const debtId = genId('debt');
      const repayments = [];
      if (paidUSD > 0) {
        repayments.push({
          id: genId('rep'),
          date: nowISO,
          amountUSD: paidUSD,
          method: '💵 សាច់ប្រាក់',
          note: 'ប្រាក់កក់ពេលទិញ'
        });
        state.transactions.unshift({
          id: genId('tx'),
          type: 'income',
          category: 'ការលក់ទំនិញ (កក់មុន)',
          description: `ប្រាក់កក់ជំពាក់ - ${customerName} (${invoiceNo})`,
          amountUSD: paidUSD,
          date: todayStr,
          createdAt: nowISO,
          source: 'sale',
          refId: saleId
        });
      }

      state.debts.unshift({
        id: debtId,
        saleId,
        invoiceNo,
        customerName,
        customerPhone,
        createdAt: nowISO,
        originalAmount: totals.totalUSD,
        paidAmount: paidUSD,
        remainingAmount,
        status: paidUSD > 0 ? 'partial' : 'unpaid',
        note: debtNote,
        repayments
      });
    }

    // 4. Clear cart & persist
    ui.cart = [];
    ui.discountValue = 0;
    document.getElementById('pos-discount-input').value = 0;
    saveState();
    saveSession();

    closeModal('checkout-modal');
    toggleMobileCart(false);
    renderAll();
    openReceiptModal(saleId);
    showToast(`បានកត់ត្រាការលក់ ${invoiceNo} ដោយជោគជ័យ!`, 'success');
  }

  function buildReceiptHTML(sale) {
    const statusText = sale.paymentStatus === 'paid'
      ? '✅ បង់ប្រាក់រួច'
      : sale.paymentStatus === 'partial'
        ? '🟡 ជំពាក់ (បង់មុនខ្លះ)'
        : '📝 ជំពាក់';

    const rowsHTML = sale.items.map(item => `
      <tr>
        <td style="padding:4px 0; vertical-align:top;">
          <div style="font-weight:600;">${escapeHTML(item.name)}</div>
          <div style="font-size:10px; color:#555;">${item.qty} x ${formatPrimary(item.price)}</div>
        </td>
        <td style="padding:4px 0; text-align:right; vertical-align:top; font-weight:600;">
          ${formatPrimary(roundPrecise(item.qty * item.price))}
        </td>
      </tr>
    `).join('');

    return `
      <div style="text-align:center; border-bottom:1px dashed #94a3b8; padding-bottom:10px; margin-bottom:10px;">
        <div style="font-size:16px; font-weight:800;">${escapeHTML(state.settings.shopName)}</div>
        ${state.settings.shopAddress ? `<div style="font-size:10px; color:#475569; margin-top:2px;">${escapeHTML(state.settings.shopAddress)}</div>` : ''}
        ${state.settings.shopPhone ? `<div style="font-size:10px; color:#475569;">ទូរស័ព្ទ៖ ${escapeHTML(state.settings.shopPhone)}</div>` : ''}
      </div>

      <div style="font-size:11px; margin-bottom:10px; border-bottom:1px dashed #94a3b8; padding-bottom:8px;">
        <div style="display:flex; justify-content:space-between;">
          <span>លេខវិក្កយបត្រ៖</span>
          <strong>${escapeHTML(sale.invoiceNo)}</strong>
        </div>
        <div style="display:flex; justify-content:space-between;">
          <span>កាលបរិច្ឆេទ៖</span>
          <span>${formatKhmerDateTime(sale.createdAt)}</span>
        </div>
        <div style="display:flex; justify-content:space-between;">
          <span>អតិថិជន៖</span>
          <span>${escapeHTML(sale.customerName || 'អតិថិជនទូទៅ')}</span>
        </div>
        <div style="display:flex; justify-content:space-between;">
          <span>ការទូទាត់៖</span>
          <strong>${statusText}</strong>
        </div>
      </div>

      <table style="width:100%; border-collapse:collapse; font-size:11px; margin-bottom:10px;">
        <thead>
          <tr style="border-bottom:1px solid #cbd5e1; text-align:left; font-size:10px; color:#475569;">
            <th style="padding-bottom:4px;">មុខទំនិញ</th>
            <th style="padding-bottom:4px; text-align:right;">សរុប</th>
          </tr>
        </thead>
        <tbody>
          ${rowsHTML}
        </tbody>
      </table>

      <div style="border-top:1px dashed #94a3b8; padding-top:8px; font-size:11px;">
        <div style="display:flex; justify-content:space-between;">
          <span>សរុបរង៖</span>
          <span>${formatPrimary(sale.subtotalUSD)}</span>
        </div>
        ${sale.discountUSD > 0 ? `
          <div style="display:flex; justify-content:space-between; color:#b45309;">
            <span>បញ្ចុះតម្លៃ៖</span>
            <span>-${formatPrimary(sale.discountUSD)}</span>
          </div>
        ` : ''}
        <div style="display:flex; justify-content:space-between; font-size:14px; font-weight:800; margin-top:4px; padding-top:4px; border-top:1px solid #cbd5e1;">
          <span>សរុបរួម (${primarySymbol()})៖</span>
          <span>${formatPrimary(sale.totalUSD)}</span>
        </div>
        <div style="display:flex; justify-content:space-between; font-size:12px; font-weight:700; color:#475569;">
          <span>សមមូល (${isKHRPrimary() ? '$' : '៛'})៖</span>
          <span>${formatSecondary(sale.totalUSD)}</span>
        </div>
        ${sale.paymentStatus === 'paid' ? `
          <div style="display:flex; justify-content:space-between; font-size:10px; color:#475569; margin-top:6px;">
            <span>ប្រាក់ទទួល (${escapeHTML(sale.paymentMethod)})៖</span>
            <span>${formatPrimary(sale.receivedUSD)}</span>
          </div>
          <div style="display:flex; justify-content:space-between; font-size:10px; color:#475569;">
            <span>ប្រាក់អាប់៖</span>
            <span>${formatBothInline(sale.changeUSD)}</span>
          </div>
        ` : `
          <div style="display:flex; justify-content:space-between; font-size:11px; color:#be123c; margin-top:6px; font-weight:700;">
            <span>បានបង់មុន៖</span>
            <span>${formatPrimary(sale.paidUSD)}</span>
          </div>
          <div style="display:flex; justify-content:space-between; font-size:11px; color:#be123c; font-weight:700;">
            <span>នៅជំពាក់៖</span>
            <span>${formatBothInline(roundPrecise(Math.max(0, sale.totalUSD - sale.paidUSD)))}</span>
          </div>
        `}
      </div>

      <div style="text-align:center; border-top:1px dashed #94a3b8; margin-top:12px; padding-top:8px; font-size:10px; color:#475569;">
        <div>🙏 សូមអរគុណសម្រាប់ការគាំទ្រ!</div>
        <div>អត្រាប្តូរប្រាក់៖ $1 = ${Number(state.settings.exchangeRate).toLocaleString('en-US')} ៛</div>
      </div>
    `;
  }

  function openReceiptModal(saleId) {
    const sale = state.sales.find(s => s.id === saleId);
    if (!sale) return;
    ui.activeReceiptSaleId = saleId;
    const html = buildReceiptHTML(sale);
    document.getElementById('receipt-preview-box').innerHTML = html;
    document.getElementById('print-sheet').innerHTML = html;
    openModal('receipt-modal');
  }

  function printReceipt() {
    window.print();
  }

  /* -------------------------------------------------------
     7. TAB 3: INVENTORY CRUD (ស្ដុកទំនិញ)
     ------------------------------------------------------- */
  function renderInventory() {
    const threshold = state.settings.lowStockThreshold || 5;
    const totalProducts = state.products.length;
    const totalUnits = state.products.reduce((s, p) => s + (p.stock || 0), 0);
    const totalCostVal = roundPrecise(state.products.reduce((s, p) => s + ((p.costPrice || 0) * (p.stock || 0)), 0));
    const lowCount = state.products.filter(p => p.stock <= threshold).length;

    document.getElementById('inv-stat-count').textContent = `${totalProducts} មុខ`;
    document.getElementById('inv-stat-units').textContent = `${totalUnits.toLocaleString('en-US')} ឯកតា`;
    document.getElementById('inv-stat-cost').textContent = formatPrimary(totalCostVal);
    document.getElementById('inv-stat-low').textContent = `${lowCount} មុខ`;

    // Update Category Filter Dropdown & Datalist
    const cats = [...new Set(state.products.map(p => p.category).filter(Boolean))];
    const catSelect = document.getElementById('inv-category-filter');
    const targetCat = cats.includes(ui.invCategory) ? ui.invCategory : 'all';
    if (ui.invCategory !== targetCat) {
      ui.invCategory = targetCat;
      saveSession({ touchTimestamp: false });
    }
    catSelect.innerHTML = `<option value="all">ប្រភេទ៖ ទាំងអស់</option>` +
      cats.map(c => `<option value="${escapeHTML(c)}">${escapeHTML(c)}</option>`).join('');
    catSelect.value = targetCat;

    const stockSelect = document.getElementById('inv-stock-filter');
    const targetStock = ['all', 'in', 'low', 'out'].includes(ui.invStockFilter) ? ui.invStockFilter : 'all';
    if (ui.invStockFilter !== targetStock) {
      ui.invStockFilter = targetStock;
      saveSession({ touchTimestamp: false });
    }
    if (stockSelect) stockSelect.value = targetStock;

    const q = ui.invSearch.trim().toLowerCase();
    const catF = targetCat;
    const stockF = targetStock;

    const filtered = state.products.filter(p => {
      const matchQ = !q || p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q);
      const matchC = catF === 'all' || p.category === catF;
      let matchS = true;
      if (stockF === 'in') matchS = p.stock > threshold;
      else if (stockF === 'low') matchS = p.stock > 0 && p.stock <= threshold;
      else if (stockF === 'out') matchS = p.stock <= 0;
      return matchQ && matchC && matchS;
    });

    const tbody = document.getElementById('inv-table-body');
    const mobileWrap = document.getElementById('inv-mobile-cards');

    if (filtered.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="7" class="py-10 text-center text-slate-400">
            <div class="text-3xl mb-2">📦</div>
            មិនមានទំនិញត្រូវតាមលក្ខខណ្ឌស្វែងរកទេ
          </td>
        </tr>
      `;
      mobileWrap.innerHTML = `
        <div class="py-10 text-center text-slate-400 text-sm">
          <div class="text-3xl mb-2">📦</div>
          មិនមានទំនិញត្រូវតាមលក្ខខណ្ឌស្វែងរកទេ
        </div>
      `;
      return;
    }

    tbody.innerHTML = filtered.map(p => {
      const profit = roundPrecise(p.price - p.costPrice);
      const stockBadge = p.stock <= 0
        ? '<span class="px-2.5 py-1 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/30 text-xs font-bold">អស់ស្ដុក (0)</span>'
        : p.stock <= threshold
          ? `<span class="px-2.5 py-1 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 text-xs font-bold">ជិតអស់ (${p.stock})</span>`
          : `<span class="px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/25 text-xs font-bold">${p.stock}</span>`;

      return `
        <tr class="hover:bg-white/[0.03] transition">
          <td class="py-3 px-3">
            <div class="flex items-center gap-3">
              ${renderMediaThumb(p, 'w-11 h-11 text-xl')}
              <span class="font-bold text-white">${escapeHTML(p.name)}</span>
            </div>
          </td>
          <td class="py-3 px-3">
            <span class="px-2.5 py-1 rounded-lg bg-white/5 text-slate-300 text-xs">${escapeHTML(p.category)}</span>
          </td>
          <td class="py-3 px-3 text-right text-slate-300">${formatPrimary(p.costPrice)}</td>
          <td class="py-3 px-3 text-right">
            <div class="font-bold text-emerald-400">${formatPrimary(p.price)}</div>
            <div class="text-[11px] text-amber-300">${formatSecondary(p.price)}</div>
          </td>
          <td class="py-3 px-3 text-right font-semibold ${profit >= 0 ? 'text-cyan-300' : 'text-rose-400'}">
            ${formatPrimary(profit)}
          </td>
          <td class="py-3 px-3 text-center">${stockBadge}</td>
          <td class="py-3 px-3 text-right">
            <div class="inline-flex items-center gap-1.5">
              <button onclick="App.quickRestock('${p.id}')" class="px-2.5 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 text-xs font-bold transition" title="បន្ថែមស្ដុក +10">+ស្ដុក</button>
              <button onclick="App.openProductModal('${p.id}')" class="px-2.5 py-1.5 rounded-xl bg-white/5 hover:bg-white/15 text-slate-200 text-xs font-medium transition">✏️ កែប្រែ</button>
              <button onclick="App.deleteProduct('${p.id}')" class="px-2.5 py-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/30 text-rose-300 text-xs font-medium transition">🗑️</button>
            </div>
          </td>
        </tr>
      `;
    }).join('');

    mobileWrap.innerHTML = filtered.map(p => {
      const profit = roundPrecise(p.price - p.costPrice);
      const stockColor = p.stock <= 0 ? 'text-rose-400' : p.stock <= threshold ? 'text-amber-400' : 'text-emerald-400';
      return `
        <div class="rounded-2xl bg-slate-900/75 border border-white/10 p-3.5 space-y-3">
          <div class="flex items-start justify-between gap-3">
            <div class="flex items-center gap-3 min-w-0">
              ${renderMediaThumb(p, 'w-12 h-12 text-2xl')}
              <div class="min-w-0">
                <h4 class="font-bold text-sm text-white truncate">${escapeHTML(p.name)}</h4>
                <span class="inline-block mt-0.5 px-2 py-0.5 rounded-md bg-white/5 text-[11px] text-slate-400">${escapeHTML(p.category)}</span>
              </div>
            </div>
            <span class="text-sm font-extrabold ${stockColor} shrink-0">ស្ដុក៖ ${p.stock}</span>
          </div>

          <div class="grid grid-cols-3 gap-2 pt-2 border-t border-white/5 text-xs">
            <div>
              <span class="text-slate-400 block text-[10px]">តម្លៃដើម</span>
              <span class="font-semibold text-slate-200">${formatPrimary(p.costPrice)}</span>
            </div>
            <div>
              <span class="text-slate-400 block text-[10px]">តម្លៃលក់</span>
              <span class="font-bold text-emerald-400">${formatPrimary(p.price)}</span>
            </div>
            <div class="text-right">
              <span class="text-slate-400 block text-[10px]">ចំណេញ</span>
              <span class="font-semibold text-cyan-300">${formatPrimary(profit)}</span>
            </div>
          </div>

          <div class="flex gap-2 pt-1">
            <button onclick="App.quickRestock('${p.id}')" class="flex-1 py-2 rounded-xl bg-emerald-500/15 text-emerald-300 text-xs font-bold">+ បន្ថែមស្ដុក</button>
            <button onclick="App.openProductModal('${p.id}')" class="flex-1 py-2 rounded-xl bg-white/5 text-slate-200 text-xs font-semibold">✏️ កែប្រែ</button>
            <button onclick="App.deleteProduct('${p.id}')" class="px-3 py-2 rounded-xl bg-rose-500/15 text-rose-300 text-xs font-semibold">🗑️</button>
          </div>
        </div>
      `;
    }).join('');
  }

  function openProductModal(productId = null) {
    const titleEl = document.getElementById('product-modal-title');
    document.getElementById('prod-image-file').value = '';
    ui.tempUploadedImage = '';

    const sym = primarySymbol();
    const costLbl = document.getElementById('prod-cost-label');
    const priceLbl = document.getElementById('prod-price-label');
    if (costLbl) costLbl.innerHTML = `តម្លៃដើម (${sym}) <span class="text-rose-400">*</span>`;
    if (priceLbl) priceLbl.innerHTML = `តម្លៃលក់ (${sym}) <span class="text-rose-400">*</span>`;
    document.getElementById('prod-cost').placeholder = isKHRPrimary() ? '3000' : '0.75';
    document.getElementById('prod-price').placeholder = isKHRPrimary() ? '5000' : '1.50';

    if (productId) {
      const p = state.products.find(item => item.id === productId);
      if (!p) return;
      titleEl.innerHTML = '<span>✏️</span><span>កែប្រែព័ត៌មានទំនិញ</span>';
      document.getElementById('prod-id').value = p.id;
      document.getElementById('prod-name').value = p.name;
      document.getElementById('prod-category').value = p.category;
      document.getElementById('prod-cost').value = usdToPrimaryInputValue(p.costPrice);
      document.getElementById('prod-price').value = usdToPrimaryInputValue(p.price);
      document.getElementById('prod-stock').value = p.stock;
      document.getElementById('prod-emoji').value = p.emoji || '📦';
      if (p.image && p.image.startsWith('data:image/')) {
        ui.tempUploadedImage = p.image;
        document.getElementById('prod-image-url').value = '';
      } else {
        document.getElementById('prod-image-url').value = p.image || '';
      }
    } else {
      titleEl.innerHTML = '<span>📦</span><span>បន្ថែមទំនិញថ្មី</span>';
      document.getElementById('prod-id').value = '';
      document.getElementById('prod-name').value = '';
      document.getElementById('prod-category').value = ui.lastProductCategory || 'ភេសជ្ជៈ';
      document.getElementById('prod-cost').value = '';
      document.getElementById('prod-price').value = '';
      document.getElementById('prod-stock').value = '10';
      document.getElementById('prod-emoji').value = '📦';
      document.getElementById('prod-image-url').value = '';
    }

    updateProductMediaPreview();
    updateProductProfitPreview();
    openModal('product-modal');
  }

  function pickProductEmoji(emoji) {
    document.getElementById('prod-emoji').value = emoji;
    updateProductMediaPreview();
  }

  function clearProductImage() {
    ui.tempUploadedImage = '';
    document.getElementById('prod-image-url').value = '';
    document.getElementById('prod-image-file').value = '';
    updateProductMediaPreview();
  }

  function handleProductImageUpload(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const maxDim = 180;
        const scale = Math.min(maxDim / img.width, maxDim / img.height, 1);
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        ui.tempUploadedImage = canvas.toDataURL('image/jpeg', 0.8);
        document.getElementById('prod-image-url').value = '';
        updateProductMediaPreview();
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  }

  function updateProductMediaPreview() {
    const preview = document.getElementById('prod-media-preview');
    const urlVal = document.getElementById('prod-image-url').value.trim();
    const emojiVal = document.getElementById('prod-emoji').value.trim() || '📦';
    const activeImg = ui.tempUploadedImage || urlVal;

    if (activeImg && (activeImg.startsWith('data:image/') || /^https?:\/\//i.test(activeImg))) {
      preview.innerHTML = `<img src="${escapeHTML(activeImg)}" alt="preview" data-fallback="${escapeHTML(emojiVal)}" class="w-full h-full object-cover" onerror="this.parentElement.textContent=this.dataset.fallback||'📦'" />`;
    } else {
      preview.textContent = emojiVal;
    }
  }

  function updateProductProfitPreview() {
    const costUSD = parsePrimaryToUSD(document.getElementById('prod-cost').value);
    const priceUSD = parsePrimaryToUSD(document.getElementById('prod-price').value);
    const profitUSD = roundPrecise(priceUSD - costUSD);
    const marginPct = priceUSD > 0 ? Math.round((profitUSD / priceUSD) * 100) : 0;
    const box = document.getElementById('prod-profit-preview');
    box.innerHTML = `
      <span>ចំណេញ/១ឯកតា (តម្លៃលក់ ≈ ${formatSecondary(priceUSD)})៖</span>
      <span class="font-bold ${profitUSD >= 0 ? 'text-emerald-300' : 'text-rose-300'}">${formatPrimary(profitUSD)} (${marginPct}%)</span>
    `;
  }

  function saveProduct(event) {
    event.preventDefault();
    const id = document.getElementById('prod-id').value;
    const name = document.getElementById('prod-name').value.trim();
    const category = document.getElementById('prod-category').value.trim() || 'ផ្សេងៗ';
    const costPrice = parsePrimaryToUSD(document.getElementById('prod-cost').value);
    const price = parsePrimaryToUSD(document.getElementById('prod-price').value);
    const stock = Math.max(0, Math.floor(Number(document.getElementById('prod-stock').value) || 0));
    const emoji = document.getElementById('prod-emoji').value.trim() || '📦';
    const urlImg = document.getElementById('prod-image-url').value.trim();
    const image = ui.tempUploadedImage || urlImg;

    if (!name) {
      showToast('សូមបញ្ចូលឈ្មោះទំនិញ!', 'warning');
      return;
    }

    if (id) {
      const existing = state.products.find(p => p.id === id);
      if (existing) {
        existing.name = name;
        existing.category = category;
        existing.costPrice = costPrice;
        existing.price = price;
        existing.stock = stock;
        existing.emoji = emoji;
        existing.image = image;
        showToast(`បានកែប្រែ "${name}" រួចរាល់!`, 'success');
      }
    } else {
      state.products.unshift({
        id: genId('p'),
        name,
        category,
        costPrice,
        price,
        stock,
        emoji,
        image
      });
      showToast(`បានបន្ថែមទំនិញ "${name}" រួចរាល់!`, 'success');
    }

    ui.lastProductCategory = category;
    saveState();
    saveSession();
    closeModal('product-modal');
    renderAll();
  }

  function quickRestock(productId) {
    const p = state.products.find(item => item.id === productId);
    if (!p) return;
    p.stock += 10;
    saveState();
    renderAll();
    showToast(`បានបន្ថែមស្ដុក "${p.name}" +10 (សរុប ${p.stock})`, 'success');
  }

  async function deleteProduct(productId) {
    const p = state.products.find(item => item.id === productId);
    if (!p) return;
    const ok = await showConfirm({
      title: 'លុបទំនិញចេញពីស្ដុក?',
      message: `តើអ្នកប្រាកដជាចង់លុប "${p.name}" ចេញពីបញ្ជីស្ដុកមែនទេ?`,
      confirmText: '🗑️ លុបចោល',
      icon: '📦'
    });
    if (!ok) return;

    state.products = state.products.filter(item => item.id !== productId);
    ui.cart = ui.cart.filter(c => c.productId !== productId);
    saveState();
    saveSession();
    renderAll();
    showToast(`បានលុប "${p.name}" ចេញពីស្ដុក!`, 'info');
  }

  /* -------------------------------------------------------
     8. TAB 4: INCOME & EXPENSE (ចំណូល-ចំណាយ)
     ------------------------------------------------------- */
  function applyFinancePresetDates(preset) {
    ui.finPreset = preset;
    const today = getLocalDateStr();
    const now = new Date();
    const firstOfMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;

    const fromInput = document.getElementById('fin-date-from');
    const toInput = document.getElementById('fin-date-to');

    if (preset === 'today') {
      fromInput.value = today;
      toInput.value = today;
    } else if (preset === 'month') {
      fromInput.value = firstOfMonth;
      toInput.value = today;
    } else if (preset === 'all') {
      fromInput.value = '';
      toInput.value = '';
    }

    ui.finDateFrom = fromInput.value;
    ui.finDateTo = toInput.value;
  }

  function setFinancePreset(preset) {
    applyFinancePresetDates(preset);
    saveSession();
    renderFinance();
  }

  function renderFinance() {
    // Highlight active preset button
    document.querySelectorAll('.fin-preset-btn').forEach(btn => {
      const isAct = btn.dataset.preset === ui.finPreset;
      btn.className = isAct
        ? 'fin-preset-btn px-3.5 py-2 rounded-xl text-xs font-bold transition theme-pill-active'
        : 'fin-preset-btn px-3.5 py-2 rounded-xl text-xs font-semibold transition bg-white/5 hover:bg-white/10 text-slate-300 border border-white/10';
    });

    const dateFrom = document.getElementById('fin-date-from').value;
    const dateTo = document.getElementById('fin-date-to').value;
    const typeSelect = document.getElementById('fin-type-filter');
    const typeFilter = ['all', 'income', 'expense'].includes(ui.finTypeFilter) ? ui.finTypeFilter : 'all';
    if (typeSelect && typeSelect.value !== typeFilter) typeSelect.value = typeFilter;

    // Filter by date first for Income/Expense summary
    const dateFiltered = state.transactions.filter(t => {
      const d = t.date || getLocalDateStr(t.createdAt);
      if (dateFrom && d < dateFrom) return false;
      if (dateTo && d > dateTo) return false;
      return true;
    });

    const totalIncomeUSD = roundPrecise(dateFiltered.filter(t => t.type === 'income').reduce((s, t) => s + t.amountUSD, 0));
    const totalExpenseUSD = roundPrecise(dateFiltered.filter(t => t.type === 'expense').reduce((s, t) => s + t.amountUSD, 0));
    const netProfitUSD = roundPrecise(totalIncomeUSD - totalExpenseUSD);

    document.getElementById('fin-total-income-usd').textContent = formatPrimary(totalIncomeUSD);
    document.getElementById('fin-total-income-khr').textContent = formatSecondary(totalIncomeUSD);
    document.getElementById('fin-total-expense-usd').textContent = formatPrimary(totalExpenseUSD);
    document.getElementById('fin-total-expense-khr').textContent = formatSecondary(totalExpenseUSD);

    const netEl = document.getElementById('fin-net-profit-usd');
    netEl.textContent = formatPrimary(netProfitUSD);
    netEl.className = `text-2xl font-extrabold mt-1 ${netProfitUSD >= 0 ? 'text-cyan-400' : 'text-rose-400'}`;
    document.getElementById('fin-net-profit-khr').textContent = formatSecondary(netProfitUSD);

    // Apply type filter for ledger listing
    const visible = dateFiltered
      .filter(t => typeFilter === 'all' || t.type === typeFilter)
      .sort((a, b) => (b.date || '').localeCompare(a.date || '') || new Date(b.createdAt) - new Date(a.createdAt));

    document.getElementById('fin-records-count').textContent = `${visible.length} ប្រតិបត្តិការ`;

    const tbody = document.getElementById('fin-table-body');
    const mobileWrap = document.getElementById('fin-mobile-cards');

    if (visible.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="7" class="py-10 text-center text-slate-400">
            <div class="text-3xl mb-2">📒</div>
            មិនមានប្រតិបត្តិការចំណូល-ចំណាយក្នុងកំឡុងពេលនេះទេ
          </td>
        </tr>
      `;
      mobileWrap.innerHTML = `
        <div class="py-10 text-center text-slate-400 text-sm">
          <div class="text-3xl mb-2">📒</div>
          មិនមានប្រតិបត្តិការក្នុងកំឡុងពេលនេះទេ
        </div>
      `;
      return;
    }

    const sourceBadge = (src) => {
      if (src === 'sale') return '<span class="px-2 py-0.5 rounded-lg bg-cyan-500/15 text-cyan-300 text-[11px]">🤖 ពីការលក់</span>';
      if (src === 'debt_repayment') return '<span class="px-2 py-0.5 rounded-lg bg-indigo-500/15 text-indigo-300 text-[11px]">📝 សងជំពាក់</span>';
      return '<span class="px-2 py-0.5 rounded-lg bg-white/10 text-slate-300 text-[11px]">✍️ កត់ត្រាដៃ</span>';
    };

    tbody.innerHTML = visible.map(t => {
      const isInc = t.type === 'income';
      return `
        <tr class="hover:bg-white/[0.03] transition">
          <td class="py-3 px-3 text-xs text-slate-300">${formatKhmerDate(t.date)}</td>
          <td class="py-3 px-3">
            <span class="px-2.5 py-1 rounded-full text-xs font-bold ${
              isInc
                ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/25'
                : 'bg-rose-500/15 text-rose-300 border border-rose-500/25'
            }">
              ${isInc ? '📈 ចំណូល' : '📉 ចំណាយ'}
            </span>
          </td>
          <td class="py-3 px-3 text-xs text-slate-300">${escapeHTML(t.category)}</td>
          <td class="py-3 px-3 font-medium text-white">${escapeHTML(t.description)}</td>
          <td class="py-3 px-3">${sourceBadge(t.source)}</td>
          <td class="py-3 px-3 text-right">
            <div class="font-bold ${isInc ? 'text-emerald-400' : 'text-rose-400'}">
              ${isInc ? '+' : '-'}${formatPrimary(t.amountUSD)}
            </div>
            <div class="text-[11px] text-slate-400">${formatSecondary(t.amountUSD)}</div>
          </td>
          <td class="py-3 px-3 text-right">
            ${t.source === 'manual' ? `
              <button onclick="App.deleteTransaction('${t.id}')" class="px-2.5 py-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/30 text-rose-300 text-xs font-medium transition">
                🗑️ លុប
              </button>
            ` : t.source === 'sale' && t.refId ? `
              <button onclick="App.openReceiptModal('${t.refId}')" class="px-2.5 py-1.5 rounded-xl bg-white/5 hover:bg-white/15 text-slate-300 text-xs transition">
                🧾 វិក្កយបត្រ
              </button>
            ` : '<span class="text-xs text-slate-500">—</span>'}
          </td>
        </tr>
      `;
    }).join('');

    mobileWrap.innerHTML = visible.map(t => {
      const isInc = t.type === 'income';
      return `
        <div class="rounded-2xl bg-slate-900/75 border border-white/10 p-3.5 space-y-2">
          <div class="flex items-start justify-between gap-2">
            <div>
              <span class="px-2 py-0.5 rounded-full text-[11px] font-bold ${isInc ? 'bg-emerald-500/15 text-emerald-300' : 'bg-rose-500/15 text-rose-300'}">
                ${isInc ? '📈 ចំណូល' : '📉 ចំណាយ'}
              </span>
              <span class="text-[11px] text-slate-400 ml-1.5">${formatKhmerDate(t.date)}</span>
            </div>
            <div class="text-right">
              <div class="font-extrabold text-sm ${isInc ? 'text-emerald-400' : 'text-rose-400'}">${isInc ? '+' : '-'}${formatPrimary(t.amountUSD)}</div>
              <div class="text-[10px] text-slate-400">${formatSecondary(t.amountUSD)}</div>
            </div>
          </div>
          <p class="text-sm font-semibold text-white">${escapeHTML(t.description)}</p>
          <div class="flex items-center justify-between pt-1 border-t border-white/5 text-xs">
            <span class="text-slate-400">${escapeHTML(t.category)}</span>
            ${t.source === 'manual' ? `
              <button onclick="App.deleteTransaction('${t.id}')" class="text-rose-300 font-semibold">🗑️ លុប</button>
            ` : sourceBadge(t.source)}
          </div>
        </div>
      `;
    }).join('');
  }

  function openExpenseModal(type = 'expense') {
    document.getElementById('exp-type').value = type;
    document.getElementById('exp-desc').value = '';
    document.getElementById('exp-amount').value = '';
    document.getElementById('exp-date').value = getLocalDateStr();

    const catSelect = document.getElementById('exp-category');
    const titleEl = document.getElementById('expense-modal-title');
    const submitBtn = document.getElementById('exp-submit-btn');

    if (type === 'income') {
      titleEl.innerHTML = '<span>💵</span><span>កត់ត្រាចំណូលផ្សេងៗ</span>';
      catSelect.innerHTML = INCOME_CATEGORIES.map(c => `<option value="${c}">${c}</option>`).join('');
      if (ui.lastIncomeCategory && INCOME_CATEGORIES.includes(ui.lastIncomeCategory)) {
        catSelect.value = ui.lastIncomeCategory;
      }
      submitBtn.className = 'flex-[2] py-3 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-bold text-sm shadow-lg transition';
      submitBtn.textContent = '💾 រក្សាទុកចំណូល';
    } else {
      titleEl.innerHTML = '<span>💸</span><span>កត់ត្រាចំណាយប្រចាំថ្ងៃ</span>';
      catSelect.innerHTML = EXPENSE_CATEGORIES.map(c => `<option value="${c}">${c}</option>`).join('');
      if (ui.lastExpenseCategory && EXPENSE_CATEGORIES.includes(ui.lastExpenseCategory)) {
        catSelect.value = ui.lastExpenseCategory;
      }
      submitBtn.className = 'flex-[2] py-3 rounded-2xl bg-gradient-to-r from-rose-500 to-pink-600 hover:from-rose-400 hover:to-pink-500 text-white font-bold text-sm shadow-lg transition';
      submitBtn.textContent = '💾 រក្សាទុកចំណាយ';
    }

    setExpenseCurrency(ui.lastExpCurrency || state.settings.primaryCurrency || 'USD', { persist: false });
    updateExpenseConversionPreview();
    openModal('expense-modal');
  }

  function setExpenseCurrency(curr, options = {}) {
    ui.expCurrency = curr;
    if (options.persist !== false) {
      ui.lastExpCurrency = curr;
      saveSession();
    }
    const usdBtn = document.getElementById('exp-curr-usd');
    const khrBtn = document.getElementById('exp-curr-khr');
    if (curr === 'USD') {
      usdBtn.className = 'px-2.5 py-1 text-xs font-bold bg-emerald-500 text-slate-950';
      khrBtn.className = 'px-2.5 py-1 text-xs font-bold text-slate-300';
    } else {
      khrBtn.className = 'px-2.5 py-1 text-xs font-bold bg-amber-400 text-slate-950';
      usdBtn.className = 'px-2.5 py-1 text-xs font-bold text-slate-300';
    }
    updateExpenseConversionPreview();
  }

  function updateExpenseConversionPreview() {
    const val = Math.max(0, Number(document.getElementById('exp-amount').value) || 0);
    const rate = state.settings.exchangeRate || 4100;
    const amountUSD = ui.expCurrency === 'USD' ? roundUSD(val) : roundPrecise(val / rate);
    document.getElementById('exp-conversion-preview').textContent = `ស្មើនឹង៖ ${formatBothInline(amountUSD)}`;
  }

  function saveManualTransaction(event) {
    event.preventDefault();
    const type = document.getElementById('exp-type').value;
    const description = document.getElementById('exp-desc').value.trim();
    const category = document.getElementById('exp-category').value;
    const date = document.getElementById('exp-date').value || getLocalDateStr();
    const rawAmount = Number(document.getElementById('exp-amount').value) || 0;
    const rate = state.settings.exchangeRate || 4100;
    const amountUSD = ui.expCurrency === 'USD' ? roundUSD(rawAmount) : roundPrecise(rawAmount / rate);

    if (!description || amountUSD <= 0) {
      showToast('សូមបញ្ចូលបរិយាយ និងចំនួនទឹកប្រាក់ត្រឹមត្រូវ!', 'warning');
      return;
    }

    state.transactions.unshift({
      id: genId('tx'),
      type,
      category,
      description,
      amountUSD,
      date,
      createdAt: new Date().toISOString(),
      source: 'manual',
      refId: null
    });

    ui.lastExpCurrency = ui.expCurrency;
    if (type === 'income') ui.lastIncomeCategory = category;
    else ui.lastExpenseCategory = category;

    saveState();
    saveSession();
    closeModal('expense-modal');
    renderAll();
    showToast(type === 'expense' ? 'បានកត់ត្រាចំណាយរួចរាល់!' : 'បានកត់ត្រាចំណូលរួចរាល់!', 'success');
  }

  async function deleteTransaction(txId) {
    const tx = state.transactions.find(t => t.id === txId);
    if (!tx) return;
    const ok = await showConfirm({
      title: 'លុបកំណត់ត្រានេះ?',
      message: `តើអ្នកពិតជាចង់លុប "${tx.description}" (${formatPrimary(tx.amountUSD)}) មែនទេ?`,
      confirmText: '🗑️ លុបចោល',
      icon: '💸'
    });
    if (!ok) return;

    state.transactions = state.transactions.filter(t => t.id !== txId);
    saveState();
    renderAll();
    showToast('បានលុបកំណត់ត្រារួចរាល់!', 'info');
  }

  /* -------------------------------------------------------
     9. TAB 5: DEBT MANAGEMENT (បញ្ជីជំពាក់)
     ------------------------------------------------------- */
  function setDebtFilter(filter) {
    ui.debtFilter = filter;
    saveSession();
    renderDebts();
  }

  function renderDebts() {
    document.querySelectorAll('.debt-filter-btn').forEach(btn => {
      const isAct = btn.dataset.debtFilter === ui.debtFilter;
      btn.className = isAct
        ? 'debt-filter-btn px-3.5 py-2 rounded-xl text-xs font-bold transition theme-pill-active'
        : 'debt-filter-btn px-3.5 py-2 rounded-xl text-xs font-semibold transition bg-white/5 hover:bg-white/10 text-slate-300 border border-white/10';
    });

    // Summary stats
    const activeCount = state.debts.filter(d => d.remainingAmount > 0.0005).length;
    const totalOriginal = roundPrecise(state.debts.reduce((s, d) => s + d.originalAmount, 0));
    const totalPaid = roundPrecise(state.debts.reduce((s, d) => s + d.paidAmount, 0));
    const totalRemaining = roundPrecise(state.debts.reduce((s, d) => s + d.remainingAmount, 0));

    document.getElementById('debt-stat-active').textContent = `${activeCount} បញ្ជី`;
    document.getElementById('debt-stat-original').textContent = formatPrimary(totalOriginal);
    document.getElementById('debt-stat-paid').textContent = formatPrimary(totalPaid);
    document.getElementById('debt-stat-remaining').textContent = formatPrimary(totalRemaining);

    const q = ui.debtSearch.trim().toLowerCase();
    const filtered = state.debts
      .filter(d => {
        if (ui.debtFilter === 'unpaid' && d.remainingAmount <= 0.0005) return false;
        if (ui.debtFilter === 'settled' && d.remainingAmount > 0.0005) return false;
        if (!q) return true;
        return (
          d.customerName.toLowerCase().includes(q) ||
          (d.customerPhone || '').toLowerCase().includes(q) ||
          (d.invoiceNo || '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        // Unpaid first, then newest
        if ((a.remainingAmount > 0.0005) !== (b.remainingAmount > 0.0005)) {
          return a.remainingAmount > 0.0005 ? -1 : 1;
        }
        return new Date(b.createdAt) - new Date(a.createdAt);
      });

    const container = document.getElementById('debt-list-container');
    if (filtered.length === 0) {
      container.innerHTML = `
        <div class="col-span-full glass-card rounded-3xl p-10 text-center">
          <div class="text-4xl mb-2">📝</div>
          <p class="text-sm font-semibold text-slate-200">មិនមានបញ្ជីជំពាក់ត្រូវតាមការស្វែងរកទេ</p>
          <p class="text-xs text-slate-400 mt-1">បំណុលថ្មីនឹងបង្ហាញនៅទីនេះនៅពេលអតិថិជនទិញជំពាក់ពីផ្ទាំងលក់</p>
        </div>
      `;
      return;
    }

    container.innerHTML = filtered.map(d => {
      const isSettled = d.remainingAmount <= 0.0005;
      const pct = d.originalAmount > 0 ? Math.min(100, Math.round((d.paidAmount / d.originalAmount) * 100)) : 100;
      const statusBadge = isSettled
        ? '<span class="px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/25 text-xs font-bold">🟢 សងរួចរាល់</span>'
        : d.paidAmount > 0
          ? '<span class="px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/25 text-xs font-bold">🟡 សងខ្លះ</span>'
          : '<span class="px-2.5 py-1 rounded-full bg-rose-500/15 text-rose-300 border border-rose-500/25 text-xs font-bold">🔴 មិនទាន់សង</span>';

      return `
        <div class="glass-card rounded-3xl p-5 flex flex-col justify-between gap-4 hover:border-white/20 transition">
          <div class="flex items-start justify-between gap-3">
            <div>
              <div class="flex items-center gap-2 flex-wrap">
                <h4 class="text-base font-bold text-white">${escapeHTML(d.customerName)}</h4>
                ${statusBadge}
              </div>
              <p class="text-xs text-slate-400 mt-1">
                ${d.customerPhone ? `📞 ${escapeHTML(d.customerPhone)} • ` : ''}
                🧾 ${escapeHTML(d.invoiceNo)} • ${formatKhmerDate(d.createdAt)}
              </p>
              ${d.note ? `<p class="text-xs text-amber-300/90 mt-1">💬 ${escapeHTML(d.note)}</p>` : ''}
            </div>

            <div class="text-right shrink-0">
              <p class="text-[11px] text-slate-400">${isSettled ? 'សងគ្រប់ហើយ' : 'នៅសល់ត្រូវសង'}</p>
              <p class="text-xl font-extrabold ${isSettled ? 'text-emerald-400' : 'text-rose-400'}">${formatPrimary(d.remainingAmount)}</p>
              <p class="text-[11px] text-amber-300">${formatSecondary(d.remainingAmount)}</p>
            </div>
          </div>

          <!-- Progress Bar -->
          <div class="space-y-1.5">
            <div class="flex justify-between text-xs text-slate-400">
              <span>បានសង៖ <strong class="text-emerald-300">${formatPrimary(d.paidAmount)}</strong> / ${formatPrimary(d.originalAmount)}</span>
              <span class="font-bold text-slate-200">${pct}%</span>
            </div>
            <div class="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
              <div class="h-full rounded-full transition-all duration-500 ${isSettled ? 'bg-emerald-500' : 'bg-gradient-to-r from-amber-400 to-emerald-400'}" style="width: ${pct}%"></div>
            </div>
          </div>

          <!-- Actions -->
          <div class="flex flex-wrap gap-2 pt-2 border-t border-white/5">
            <button onclick="App.openDebtDetailsModal('${d.id}')" class="flex-1 py-2 px-3 rounded-xl bg-white/5 hover:bg-white/10 text-slate-200 text-xs font-semibold transition">
              👁️ មើលលម្អិត
            </button>
            ${!isSettled ? `
              <button onclick="App.openRepayModal('${d.id}')" class="flex-1 py-2 px-3 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/30 text-emerald-300 text-xs font-bold transition">
                💵 សងប្រាក់
              </button>
              <button onclick="App.markDebtSettled('${d.id}')" class="py-2 px-3 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/30 text-cyan-300 text-xs font-bold transition" title="កត់ត្រាថាសងផ្ដាច់រួចរាល់">
                ✅ សងផ្ដាច់
              </button>
            ` : ''}
          </div>
        </div>
      `;
    }).join('');
  }

  function openDebtDetailsModal(debtId) {
    const d = state.debts.find(item => item.id === debtId);
    if (!d) return;
    const sale = state.sales.find(s => s.id === d.saleId);
    const isSettled = d.remainingAmount <= 0.0005;

    const itemsListHTML = sale ? sale.items.map(i => `
      <div class="flex justify-between text-xs py-1.5 border-b border-white/5 last:border-0">
        <span class="text-slate-200">${escapeHTML(i.emoji || '📦')} ${escapeHTML(i.name)} × ${i.qty}</span>
        <span class="font-semibold text-white">${formatPrimary(roundPrecise(i.qty * i.price))}</span>
      </div>
    `).join('') : '<p class="text-xs text-slate-400">មិនមានទិន្នន័យមុខទំនិញ</p>';

    const repaysHTML = (d.repayments && d.repayments.length > 0)
      ? d.repayments.map(r => `
        <div class="rounded-xl bg-slate-900/80 border border-white/5 p-2.5 flex items-center justify-between text-xs">
          <div>
            <p class="font-semibold text-emerald-300">+${formatBothInline(r.amountUSD)}</p>
            <p class="text-[11px] text-slate-400">${formatKhmerDateTime(r.date)} • ${escapeHTML(r.method || '')}</p>
            ${r.note ? `<p class="text-[11px] text-slate-300 mt-0.5">${escapeHTML(r.note)}</p>` : ''}
          </div>
          <span class="text-emerald-400 text-base">✅</span>
        </div>
      `).join('')
      : '<p class="text-xs text-slate-400 text-center py-3">មិនទាន់មានប្រវត្តិសងប្រាក់នៅឡើយទេ</p>';

    document.getElementById('debt-details-content').innerHTML = `
      <div class="rounded-2xl bg-slate-950/60 border border-white/10 p-4 space-y-2 text-xs">
        <div class="flex justify-between"><span class="text-slate-400">អតិថិជន៖</span><strong class="text-white text-sm">${escapeHTML(d.customerName)}</strong></div>
        <div class="flex justify-between"><span class="text-slate-400">លេខទូរស័ព្ទ៖</span><span class="text-slate-200">${escapeHTML(d.customerPhone || '-')}</span></div>
        <div class="flex justify-between"><span class="text-slate-400">វិក្កយបត្រ៖</span><span class="text-cyan-300 font-semibold">${escapeHTML(d.invoiceNo)}</span></div>
        <div class="flex justify-between"><span class="text-slate-400">ជំពាក់ដើម៖</span><span class="text-white font-semibold">${formatPrimary(d.originalAmount)}</span></div>
        <div class="flex justify-between"><span class="text-slate-400">បានសងរួច៖</span><span class="text-emerald-400 font-semibold">${formatPrimary(d.paidAmount)}</span></div>
        <div class="flex justify-between pt-2 border-t border-white/10 text-sm">
          <span class="text-slate-300 font-bold">នៅសល់៖</span>
          <span class="font-extrabold ${isSettled ? 'text-emerald-400' : 'text-rose-400'}">${formatBothInline(d.remainingAmount)}</span>
        </div>
      </div>

      <div>
        <h4 class="text-xs font-bold text-slate-300 mb-2">🛒 មុខទំនិញដែលបានទិញ</h4>
        <div class="rounded-2xl bg-slate-900/60 border border-white/10 p-3">
          ${itemsListHTML}
        </div>
      </div>

      <div>
        <h4 class="text-xs font-bold text-slate-300 mb-2">📜 ប្រវត្តិនៃការសងប្រាក់</h4>
        <div class="space-y-2 max-h-48 overflow-y-auto pr-1">
          ${repaysHTML}
        </div>
      </div>

      <div class="flex gap-2.5 pt-2">
        ${sale ? `
          <button onclick="App.closeModal('debt-details-modal'); App.openReceiptModal('${sale.id}')" class="flex-1 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-slate-200 text-xs font-semibold transition">
            🖨️ មើលវិក្កយបត្រ
          </button>
        ` : ''}
        ${!isSettled ? `
          <button onclick="App.closeModal('debt-details-modal'); App.openRepayModal('${d.id}')" class="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 text-xs font-bold transition">
            💵 កត់ត្រាសងប្រាក់
          </button>
        ` : ''}
      </div>
    `;
    openModal('debt-details-modal');
  }

  function openRepayModal(debtId) {
    const d = state.debts.find(item => item.id === debtId);
    if (!d || d.remainingAmount <= 0.0005) return;

    const targetCurr = ui.lastRepayCurrency || state.settings.primaryCurrency || 'USD';
    document.getElementById('repay-debt-id').value = d.id;
    document.getElementById('repay-customer-name').textContent = d.customerName;
    document.getElementById('repay-remaining-usd').textContent = formatPrimary(d.remainingAmount);
    document.getElementById('repay-remaining-khr').textContent = formatSecondary(d.remainingAmount);
    document.getElementById('repay-amount').value = targetCurr === 'KHR'
      ? String(toKHR(d.remainingAmount))
      : roundUSD(d.remainingAmount).toFixed(2);
    document.getElementById('repay-note').value = '';

    const repayMethodEl = document.getElementById('repay-method');
    if (repayMethodEl && ui.lastRepayMethod && [...repayMethodEl.options].some(o => o.value === ui.lastRepayMethod)) {
      repayMethodEl.value = ui.lastRepayMethod;
    }

    setRepayCurrency(targetCurr, { persist: false });
    updateRepayPreview();
    openModal('debt-repay-modal');
  }

  function setRepayCurrency(curr, options = {}) {
    ui.repayCurrency = curr;
    if (options.persist !== false) {
      ui.lastRepayCurrency = curr;
      saveSession();
    }
    const usdBtn = document.getElementById('repay-curr-usd');
    const khrBtn = document.getElementById('repay-curr-khr');
    if (curr === 'USD') {
      usdBtn.className = 'px-2.5 py-1 text-xs font-bold bg-emerald-500 text-slate-950';
      khrBtn.className = 'px-2.5 py-1 text-xs font-bold text-slate-300';
    } else {
      khrBtn.className = 'px-2.5 py-1 text-xs font-bold bg-amber-400 text-slate-950';
      usdBtn.className = 'px-2.5 py-1 text-xs font-bold text-slate-300';
    }
    updateRepayPreview();
  }

  function fillRepayAmount(ratio) {
    const debtId = document.getElementById('repay-debt-id').value;
    const d = state.debts.find(item => item.id === debtId);
    if (!d) return;
    const targetUSD = roundPrecise(d.remainingAmount * ratio);
    if (ui.repayCurrency === 'USD') {
      document.getElementById('repay-amount').value = roundUSD(targetUSD).toFixed(2);
    } else {
      document.getElementById('repay-amount').value = toKHR(targetUSD);
    }
    updateRepayPreview();
  }

  function updateRepayPreview() {
    const debtId = document.getElementById('repay-debt-id').value;
    const d = state.debts.find(item => item.id === debtId);
    if (!d) return;
    const raw = Math.max(0, Number(document.getElementById('repay-amount').value) || 0);
    const rate = state.settings.exchangeRate || 4100;
    const payUSD = ui.repayCurrency === 'USD' ? roundUSD(raw) : roundPrecise(raw / rate);
    const afterUSD = roundPrecise(Math.max(0, d.remainingAmount - payUSD));
    document.getElementById('repay-preview').textContent = `សង ${formatBothInline(payUSD)} • នៅសល់ក្រោយសង៖ ${formatPrimary(afterUSD)}`;
  }

  function applyDebtRepayment(debt, payUSD, method, note) {
    const nowISO = new Date().toISOString();
    const todayStr = getLocalDateStr();
    const actualPay = roundPrecise(Math.min(debt.remainingAmount, payUSD));

    debt.paidAmount = roundPrecise(debt.paidAmount + actualPay);
    debt.remainingAmount = roundPrecise(Math.max(0, debt.originalAmount - debt.paidAmount));
    if (debt.remainingAmount <= 0.0005) {
      debt.remainingAmount = 0;
      debt.paidAmount = debt.originalAmount;
      debt.status = 'settled';
    } else {
      debt.status = 'partial';
    }

    debt.repayments = debt.repayments || [];
    debt.repayments.push({
      id: genId('rep'),
      date: nowISO,
      amountUSD: actualPay,
      method,
      note
    });

    // Update linked sale status
    const linkedSale = state.sales.find(s => s.id === debt.saleId);
    if (linkedSale) {
      linkedSale.paidUSD = debt.paidAmount;
      linkedSale.paymentStatus = debt.remainingAmount === 0 ? 'paid' : 'partial';
    }

    // Auto-add to Income in Tab 4
    state.transactions.unshift({
      id: genId('tx'),
      type: 'income',
      category: 'សងប្រាក់ជំពាក់',
      description: `ទទួលប្រាក់សងជំពាក់ពី ${debt.customerName} (${debt.invoiceNo})`,
      amountUSD: actualPay,
      date: todayStr,
      createdAt: nowISO,
      source: 'debt_repayment',
      refId: debt.id
    });

    return actualPay;
  }

  function submitRepayment(event) {
    event.preventDefault();
    const debtId = document.getElementById('repay-debt-id').value;
    const debt = state.debts.find(item => item.id === debtId);
    if (!debt) return;

    const raw = Number(document.getElementById('repay-amount').value) || 0;
    const rate = state.settings.exchangeRate || 4100;
    const payUSD = ui.repayCurrency === 'USD' ? roundUSD(raw) : roundPrecise(raw / rate);

    if (payUSD <= 0) {
      showToast('សូមបញ្ចូលចំនួនទឹកប្រាក់សងត្រឹមត្រូវ!', 'warning');
      return;
    }
    if (payUSD > debt.remainingAmount + 0.02) {
      showToast(`ចំនួនទឹកប្រាក់សងលើសពីប្រាក់ជំពាក់ (${formatPrimary(debt.remainingAmount)})!`, 'warning');
      return;
    }

    const method = document.getElementById('repay-method').value;
    const note = document.getElementById('repay-note').value.trim() || 'សងប្រាក់ជំពាក់';
    const paid = applyDebtRepayment(debt, payUSD, method, note);

    ui.lastRepayCurrency = ui.repayCurrency;
    ui.lastRepayMethod = method;
    saveState();
    saveSession();
    closeModal('debt-repay-modal');
    renderAll();
    showToast(
      debt.remainingAmount === 0
        ? `បានសងផ្ដាច់ ${formatPrimary(paid)} និងបញ្ចូលក្នុងចំណូលរួចរាល់!`
        : `បានកត់ត្រាសងប្រាក់ ${formatPrimary(paid)} និងបញ្ចូលក្នុងចំណូលរួចរាល់!`,
      'success'
    );
  }

  async function markDebtSettled(debtId) {
    const debt = state.debts.find(item => item.id === debtId);
    if (!debt || debt.remainingAmount <= 0.0005) return;

    const ok = await showConfirm({
      title: 'សងផ្ដាច់បំណុលទាំងអស់?',
      message: `តើ ${debt.customerName} បានសងប្រាក់នៅសល់ ${formatBothInline(debt.remainingAmount)} គ្រប់ចំនួនហើយមែនទេ? ទឹកប្រាក់នេះនឹងត្រូវបញ្ចូលក្នុងចំណូលដោយស្វ័យប្រវត្តិ។`,
      confirmText: '✅ សងផ្ដាច់រួចរាល់',
      icon: '💵'
    });
    if (!ok) return;

    const paid = applyDebtRepayment(debt, debt.remainingAmount, '💵 សាច់ប្រាក់', 'សងផ្ដាច់ទាំងអស់');
    saveState();
    renderAll();
    showToast(`បានកត់ត្រាសងផ្ដាច់ ${formatPrimary(paid)} សម្រាប់ ${debt.customerName}!`, 'success');
  }

  /* -------------------------------------------------------
     10. SETTINGS & MODAL HELPERS
     ------------------------------------------------------- */
  function selectSettingsPrimaryCurrency(curr) {
    const val = curr === 'KHR' ? 'KHR' : 'USD';
    const input = document.getElementById('set-primary-currency');
    if (input) input.value = val;

    const usdBtn = document.getElementById('set-curr-opt-usd');
    const khrBtn = document.getElementById('set-curr-opt-khr');
    const activeCls = 'p-3 rounded-2xl border-2 text-left transition flex items-center gap-2.5 theme-ring-active theme-soft-box';
    const inactiveCls = 'p-3 rounded-2xl border-2 border-white/10 bg-white/5 text-slate-300 hover:border-white/25 text-left transition flex items-center gap-2.5';
    if (usdBtn && khrBtn) {
      usdBtn.className = val === 'USD' ? activeCls : inactiveCls;
      khrBtn.className = val === 'KHR' ? activeCls : inactiveCls;
    }
  }

  function setPrimaryCurrency(curr) {
    const target = curr === 'KHR' ? 'KHR' : 'USD';
    const prev = state.settings.primaryCurrency || 'USD';
    if (prev === target) return;

    // Keep fixed discount value equivalent across currency switch
    const rate = state.settings.exchangeRate || 4100;
    if (ui.discountType === 'usd' && ui.discountValue > 0) {
      if (target === 'KHR') {
        ui.discountValue = Math.round(ui.discountValue * rate);
      } else {
        ui.discountValue = roundUSD(ui.discountValue / rate);
      }
      const discInput = document.getElementById('pos-discount-input');
      if (discInput) discInput.value = ui.discountValue;
    }

    state.settings.primaryCurrency = target;
    ui.lastExpCurrency = null;
    ui.lastRepayCurrency = null;
    saveState();
    saveSession();
    renderAll();
    showToast(
      target === 'KHR'
        ? 'បានកំណត់រូបិយប័ណ្ណគោលជា រៀល (៛)!'
        : 'បានកំណត់រូបិយប័ណ្ណគោលជា ដុល្លារ ($)!',
      'success'
    );
  }

  function openSettingsModal() {
    document.getElementById('set-shop-name').value = state.settings.shopName;
    document.getElementById('set-shop-phone').value = state.settings.shopPhone;
    document.getElementById('set-shop-address').value = state.settings.shopAddress;
    document.getElementById('set-exchange-rate').value = state.settings.exchangeRate;
    document.getElementById('set-low-stock').value = state.settings.lowStockThreshold;
    const rememberChk = document.getElementById('set-remember-usage');
    if (rememberChk) rememberChk.checked = isRememberLastUsageEnabled();
    const infoEl = document.getElementById('set-last-usage-info');
    if (infoEl) {
      const ts = ui.lastActiveAt || ui.previousActiveAt;
      infoEl.textContent = ts
        ? `ប្រើប្រាស់ចុងក្រោយ៖ ${formatKhmerDateTime(ts)}`
        : 'មិនទាន់មានកំណត់ត្រាប្រើប្រាស់';
    }
    selectSettingsPrimaryCurrency(state.settings.primaryCurrency || 'USD');
    openModal('settings-modal');
  }

  function saveSettings(event) {
    event.preventDefault();
    const shopName = document.getElementById('set-shop-name').value.trim() || 'ហាងទំនិញ មិត្តភាព';
    const shopPhone = document.getElementById('set-shop-phone').value.trim();
    const shopAddress = document.getElementById('set-shop-address').value.trim();
    const exchangeRate = Math.max(100, Number(document.getElementById('set-exchange-rate').value) || 4100);
    const lowStockThreshold = Math.max(1, Math.floor(Number(document.getElementById('set-low-stock').value) || 5));
    const nextPrimaryCurr = document.getElementById('set-primary-currency')?.value === 'KHR' ? 'KHR' : 'USD';
    const prevPrimaryCurr = state.settings.primaryCurrency || 'USD';
    const rememberLastUsage = document.getElementById('set-remember-usage')?.checked !== false;

    if (prevPrimaryCurr !== nextPrimaryCurr) {
      ui.lastExpCurrency = null;
      ui.lastRepayCurrency = null;
      if (ui.discountType === 'usd' && ui.discountValue > 0) {
        ui.discountValue = nextPrimaryCurr === 'KHR'
          ? Math.round(ui.discountValue * exchangeRate)
          : roundUSD(ui.discountValue / exchangeRate);
        const discInput = document.getElementById('pos-discount-input');
        if (discInput) discInput.value = ui.discountValue;
      }
    }

    state.settings = {
      shopName,
      shopPhone,
      shopAddress,
      exchangeRate,
      lowStockThreshold,
      primaryCurrency: nextPrimaryCurr,
      rememberLastUsage,
      theme: state.settings.theme || { accentId: 'emerald', customHex: '#10b981', bgId: 'obsidian' }
    };
    saveState();
    if (rememberLastUsage) {
      saveSession();
    } else {
      clearPersistedSession();
    }
    closeModal('settings-modal');
    renderAll();
    showToast('បានរក្សាទុកការកំណត់ហាងរួចរាល់!', 'success');
  }

  async function resetLastUsageMemory() {
    const hasCart = ui.cart.length > 0;
    const ok = await showConfirm({
      title: 'សម្អាតការចងចាំការប្រើប្រាស់?',
      message: hasCart
        ? 'ផ្ទាំងចុងក្រោយ ការស្វែងរក តម្រង និងកន្ត្រកទំនិញបច្ចុប្បន្ននឹងត្រូវកំណត់ទៅលំនាំដើមវិញ (ទិន្នន័យហាង និងការលក់មិនត្រូវបានលុបទេ)។'
        : 'ផ្ទាំងចុងក្រោយ ការស្វែងរក និងតម្រងទាំងអស់នឹងត្រូវកំណត់ទៅលំនាំដើមវិញ (ទិន្នន័យហាង និងការលក់មិនត្រូវបានលុបទេ)។',
      confirmText: '🧹 សម្អាត',
      icon: '🧠'
    });
    if (!ok) return;

    clearPersistedSession();
    resetUIState({ keepCart: false });
    ui.lastActiveAt = null;
    ui.previousActiveAt = null;
    applyRestoredSessionToDOM();
    syncGlobalBadgesAndBranding();
    switchTab('dashboard', { scrollToTop: true, persist: false });
    const infoEl = document.getElementById('set-last-usage-info');
    if (infoEl) infoEl.textContent = 'មិនទាន់មានកំណត់ត្រាប្រើប្រាស់';
    closeModal('settings-modal');
    showToast('បានសម្អាតការចងចាំការប្រើប្រាស់រួចរាល់!', 'info');
  }

  /* -------------------------------------------------------
     10B. THEME COLOR ENGINE (ប្ដូរពណ៌កម្មវិធី)
     ------------------------------------------------------- */
  function hexToRgb(hex) {
    const clean = String(hex || '').replace('#', '');
    const full = clean.length === 3
      ? clean.split('').map(c => c + c).join('')
      : clean.padEnd(6, '0').slice(0, 6);
    const num = parseInt(full, 16);
    if (Number.isNaN(num)) return { r: 16, g: 185, b: 129 };
    return {
      r: (num >> 16) & 255,
      g: (num >> 8) & 255,
      b: num & 255
    };
  }

  function adjustHexShade(hex, shift = 20) {
    const { r, g, b } = hexToRgb(hex);
    const clamp = v => Math.max(0, Math.min(255, v));
    const nr = clamp(r + shift);
    const ng = clamp(g + Math.round(shift * 0.6));
    const nb = clamp(b + shift);
    return '#' + [nr, ng, nb].map(x => x.toString(16).padStart(2, '0')).join('');
  }

  function getContrastTextColor(hex) {
    const { r, g, b } = hexToRgb(hex);
    const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    return luminance > 0.54 ? '#020617' : '#ffffff';
  }

  function applyTheme() {
    const themeCfg = state?.settings?.theme || { accentId: 'emerald', customHex: '#10b981', bgId: 'obsidian', customBgHex: '#060913' };
    const preset = THEME_ACCENTS.find(a => a.id === themeCfg.accentId);
    const accentHex = preset ? preset.hex : (themeCfg.customHex || '#10b981');
    const accentHex2 = preset ? preset.hex2 : adjustHexShade(accentHex, -18);
    const { r, g, b } = hexToRgb(accentHex);
    const contrast = getContrastTextColor(accentHex);

    const bgPreset = THEME_BACKGROUNDS.find(bg => bg.id === themeCfg.bgId);
    const bgHex = bgPreset ? bgPreset.base : (themeCfg.customBgHex || '#060913');
    const { r: br, g: bgG, b: bb } = hexToRgb(bgHex);
    const bgLum = (0.299 * br + 0.587 * bgG + 0.114 * bb) / 255;
    const isBgLight = bgPreset ? Boolean(bgPreset.isLight) : bgLum > 0.54;

    let sr, sg, sb;
    if (bgPreset && bgPreset.cardRgb) {
      [sr, sg, sb] = bgPreset.cardRgb;
    } else if (isBgLight) {
      sr = 255;
      sg = 255;
      sb = 255;
    } else {
      sr = Math.min(255, br + 14);
      sg = Math.min(255, bgG + 14);
      sb = Math.min(255, bb + 18);
    }

    const clamp255 = v => Math.max(0, Math.min(255, Math.round(v)));
    const rgbaShift = (shift, alpha) =>
      `rgba(${clamp255(sr + shift)}, ${clamp255(sg + shift)}, ${clamp255(sb + shift)}, ${alpha})`;

    const cardStart = isBgLight ? rgbaShift(0, 0.96) : rgbaShift(4, 0.84);
    const cardEnd = isBgLight ? rgbaShift(-6, 0.98) : rgbaShift(-8, 0.9);
    const surfSoft = isBgLight ? rgbaShift(-14, 0.9) : rgbaShift(2, 0.65);
    const surfSoftHover = isBgLight ? rgbaShift(-24, 0.92) : rgbaShift(16, 0.78);
    const surfInput = isBgLight ? rgbaShift(6, 0.98) : rgbaShift(-10, 0.86);
    const surfInputFocus = isBgLight ? '#ffffff' : rgbaShift(-14, 0.96);
    const surfInner = isBgLight ? rgbaShift(-14, 0.92) : rgbaShift(-8, 0.76);
    const surfFloating = isBgLight ? rgbaShift(0, 0.97) : rgbaShift(0, 0.95);
    const surfThumb = isBgLight ? rgbaShift(-24, 0.92) : rgbaShift(14, 0.82);
    const surfThumbHover = isBgLight ? rgbaShift(-36, 0.95) : rgbaShift(26, 0.9);

    const accentLum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    const accentText = isBgLight && accentLum > 0.45 ? adjustHexShade(accentHex, -52) : accentHex;

    const root = document.documentElement;
    if (root) {
      if (root.classList) {
        root.classList.toggle('theme-light', isBgLight);
        root.classList.toggle('dark', !isBgLight);
      }
      if (root.style && typeof root.style.setProperty === 'function') {
        root.style.setProperty('--accent', accentHex);
        root.style.setProperty('--accent-2', accentHex2);
        root.style.setProperty('--accent-text', accentText);
        root.style.setProperty('--accent-rgb', `${r}, ${g}, ${b}`);
        root.style.setProperty('--accent-contrast', contrast);
        root.style.setProperty('--bg-base', bgHex);
        root.style.setProperty('--bg-card-start', cardStart);
        root.style.setProperty('--bg-card-end', cardEnd);
        root.style.setProperty('--surface-soft', surfSoft);
        root.style.setProperty('--surface-soft-hover', surfSoftHover);
        root.style.setProperty('--surface-input', surfInput);
        root.style.setProperty('--surface-input-focus', surfInputFocus);
        root.style.setProperty('--surface-inner', surfInner);
        root.style.setProperty('--surface-floating', surfFloating);
        root.style.setProperty('--surface-thumb', surfThumb);
        root.style.setProperty('--surface-thumb-hover', surfThumbHover);
        root.style.setProperty('--blob-1', `rgba(${r}, ${g}, ${b}, 0.14)`);
        root.style.setProperty('--blob-2', `rgba(${r}, ${g}, ${b}, ${isBgLight ? 0.08 : 0.09})`);
        root.style.setProperty('--blob-3', isBgLight ? 'rgba(99, 102, 241, 0.06)' : 'rgba(99, 102, 241, 0.11)');
      }
    }

    const previewLabel = document.getElementById('theme-preview-label');
    if (previewLabel) {
      const accentTitle = preset ? `${preset.emoji} ${preset.name}` : `🎯 ផ្ទាល់ខ្លួន (${accentHex})`;
      const bgTitle = bgPreset ? bgPreset.name : `ផ្ទៃ ${bgHex}`;
      previewLabel.textContent = `${accentTitle} • ${bgTitle}`;
    }

    const customInput = document.getElementById('theme-custom-color');
    const customText = document.getElementById('theme-custom-hex-text');
    if (customInput) customInput.value = accentHex;
    if (customText) customText.textContent = accentHex;

    const customBgInput = document.getElementById('theme-custom-bg');
    const customBgText = document.getElementById('theme-custom-bg-hex');
    if (customBgInput) customBgInput.value = bgHex;
    if (customBgText) customBgText.textContent = bgHex;

    if (typeof document.querySelector === 'function') {
      const themeMeta = document.querySelector('meta[name="theme-color"]');
      if (themeMeta && typeof themeMeta.setAttribute === 'function') {
        themeMeta.setAttribute('content', bgHex);
      }
    }
  }

  function renderThemeModalOptions() {
    const themeCfg = state.settings.theme || { accentId: 'emerald', customHex: '#10b981', bgId: 'obsidian', customBgHex: '#060913' };

    const accentGrid = document.getElementById('theme-accent-grid');
    accentGrid.innerHTML = THEME_ACCENTS.map(a => {
      const isAct = themeCfg.accentId === a.id;
      return `
        <button
          type="button"
          onclick="App.selectAccentPreset('${a.id}')"
          class="p-2.5 rounded-2xl border text-left transition flex items-center gap-2.5 ${
            isAct
              ? 'theme-ring-active bg-white/10 text-white'
              : 'border-white/10 bg-white/[0.03] hover:bg-white/[0.08] text-slate-300'
          }"
        >
          <span class="w-6 h-6 rounded-full shrink-0 border border-white/25" style="background: linear-gradient(135deg, ${a.hex}, ${a.hex2})"></span>
          <span class="text-xs font-semibold truncate">${a.emoji} ${a.name}</span>
        </button>
      `;
    }).join('');

    const bgGrid = document.getElementById('theme-bg-grid');
    bgGrid.innerHTML = THEME_BACKGROUNDS.map(bg => {
      const isAct = themeCfg.bgId === bg.id;
      return `
        <button
          type="button"
          onclick="App.selectBgPreset('${bg.id}')"
          class="p-2.5 rounded-2xl border text-left transition flex items-center gap-2.5 ${
            isAct
              ? 'theme-ring-active bg-white/10 text-white'
              : 'border-white/10 bg-white/[0.03] hover:bg-white/[0.08] text-slate-300'
          }"
        >
          <span class="w-6 h-6 rounded-lg shrink-0 border border-white/25" style="background-color: ${bg.base}"></span>
          <span class="text-xs font-semibold truncate">${bg.emoji} ${bg.name}</span>
        </button>
      `;
    }).join('');
  }

  function openThemeModal() {
    applyTheme();
    renderThemeModalOptions();
    openModal('theme-modal');
  }

  function selectAccentPreset(accentId) {
    const preset = THEME_ACCENTS.find(a => a.id === accentId);
    if (!preset) return;
    state.settings.theme = state.settings.theme || { accentId: 'emerald', customHex: '#10b981', bgId: 'obsidian', customBgHex: '#060913' };
    state.settings.theme.accentId = preset.id;
    state.settings.theme.customHex = preset.hex;
    saveState();
    applyTheme();
    renderThemeModalOptions();
  }

  function selectCustomAccent(hex) {
    if (!/^#[0-9a-fA-F]{6}$/.test(hex)) return;
    state.settings.theme = state.settings.theme || { accentId: 'emerald', customHex: '#10b981', bgId: 'obsidian', customBgHex: '#060913' };
    state.settings.theme.accentId = 'custom';
    state.settings.theme.customHex = hex;
    saveState();
    applyTheme();
    renderThemeModalOptions();
  }

  function selectBgPreset(bgId) {
    const bg = THEME_BACKGROUNDS.find(b => b.id === bgId);
    if (!bg) return;
    state.settings.theme = state.settings.theme || { accentId: 'emerald', customHex: '#10b981', bgId: 'obsidian', customBgHex: '#060913' };
    state.settings.theme.bgId = bg.id;
    state.settings.theme.customBgHex = bg.base;
    saveState();
    applyTheme();
    renderThemeModalOptions();
  }

  function selectCustomBg(hex) {
    if (!/^#[0-9a-fA-F]{6}$/.test(hex)) return;
    state.settings.theme = state.settings.theme || { accentId: 'emerald', customHex: '#10b981', bgId: 'obsidian', customBgHex: '#060913' };
    state.settings.theme.bgId = 'custom';
    state.settings.theme.customBgHex = hex;
    saveState();
    applyTheme();
    renderThemeModalOptions();
  }

  function resetThemeDefault() {
    state.settings.theme = { accentId: 'emerald', customHex: '#10b981', bgId: 'obsidian', customBgHex: '#060913' };
    saveState();
    applyTheme();
    renderThemeModalOptions();
    showToast('បានកំណត់ពណ៌កម្មវិធីទៅដើមវិញរួចរាល់!', 'info');
  }

  function openModal(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.remove('hidden');
    el.classList.add('flex');
  }

  function closeModal(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.add('hidden');
    el.classList.remove('flex');
  }

  function showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    const icons = {
      success: '✅',
      warning: '⚠️',
      error: '❌',
      info: 'ℹ️'
    };
    const styles = {
      success: 'border-emerald-500/40 bg-slate-900/95 text-emerald-200',
      warning: 'border-amber-500/40 bg-slate-900/95 text-amber-200',
      error: 'border-rose-500/40 bg-slate-900/95 text-rose-200',
      info: 'border-cyan-500/40 bg-slate-900/95 text-cyan-200'
    };

    const toast = document.createElement('div');
    toast.className = `pointer-events-auto glass-card border ${styles[type] || styles.info} rounded-2xl px-4 py-3 shadow-2xl flex items-center gap-3 text-xs sm:text-sm font-medium animate-modal`;
    toast.innerHTML = `
      <span class="text-lg shrink-0">${icons[type] || 'ℹ️'}</span>
      <span class="flex-1">${escapeHTML(message)}</span>
    `;
    container.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(-6px)';
      toast.style.transition = 'all 0.25s ease';
      setTimeout(() => toast.remove(), 250);
    }, 3200);
  }

  function showConfirm({ title = 'បញ្ជាក់', message = '', confirmText = 'យល់ព្រម', icon = '⚠️' }) {
    return new Promise(resolve => {
      ui.confirmResolver = resolve;
      document.getElementById('confirm-title').textContent = title;
      document.getElementById('confirm-message').textContent = message;
      document.getElementById('confirm-ok-btn').textContent = confirmText;
      document.getElementById('confirm-icon').textContent = icon;
      openModal('confirm-modal');
    });
  }

  function resolveConfirm(result) {
    closeModal('confirm-modal');
    if (ui.confirmResolver) {
      const fn = ui.confirmResolver;
      ui.confirmResolver = null;
      fn(result);
    }
  }

  /* -------------------------------------------------------
     11. MASTER RENDER & EVENT LISTENERS
     ------------------------------------------------------- */
  function renderAll() {
    applyTheme();
    syncGlobalBadgesAndBranding();
    if (ui.activeTab === 'dashboard') renderDashboard();
    if (ui.activeTab === 'pos') renderPOS();
    if (ui.activeTab === 'inventory') renderInventory();
    if (ui.activeTab === 'finance') renderFinance();
    if (ui.activeTab === 'debts') renderDebts();
  }

  function bindListeners() {
    // POS Search (updates only grid so input retains focus)
    const posSearch = document.getElementById('pos-search-input');
    posSearch.addEventListener('input', (e) => {
      ui.posSearch = e.target.value;
      document.getElementById('pos-search-clear').classList.toggle('hidden', !ui.posSearch);
      saveSession();
      renderPOSProductGrid();
    });

    // POS Discount Input (updates only summary so input retains focus)
    const posDisc = document.getElementById('pos-discount-input');
    posDisc.addEventListener('input', (e) => {
      ui.discountValue = Math.max(0, Number(e.target.value) || 0);
      saveSession();
      renderPOSCartSummary();
    });

    // Checkout Payment Method preference
    document.getElementById('chk-payment-method').addEventListener('change', (e) => {
      ui.lastPaymentMethod = e.target.value;
      saveSession();
    });

    // Inventory Filters
    document.getElementById('inv-search-input').addEventListener('input', (e) => {
      ui.invSearch = e.target.value;
      saveSession();
      renderInventory();
    });
    document.getElementById('inv-category-filter').addEventListener('change', (e) => {
      ui.invCategory = e.target.value || 'all';
      saveSession();
      renderInventory();
    });
    document.getElementById('inv-stock-filter').addEventListener('change', (e) => {
      ui.invStockFilter = e.target.value || 'all';
      saveSession();
      renderInventory();
    });

    // Finance Filters
    document.getElementById('fin-date-from').addEventListener('change', (e) => {
      ui.finPreset = 'custom';
      ui.finDateFrom = e.target.value;
      saveSession();
      renderFinance();
    });
    document.getElementById('fin-date-to').addEventListener('change', (e) => {
      ui.finPreset = 'custom';
      ui.finDateTo = e.target.value;
      saveSession();
      renderFinance();
    });
    document.getElementById('fin-type-filter').addEventListener('change', (e) => {
      ui.finTypeFilter = e.target.value || 'all';
      saveSession();
      renderFinance();
    });

    // Expense / Income Category preference
    document.getElementById('exp-category').addEventListener('change', (e) => {
      const type = document.getElementById('exp-type').value;
      if (type === 'income') ui.lastIncomeCategory = e.target.value;
      else ui.lastExpenseCategory = e.target.value;
      saveSession();
    });

    // Debt Search & Repayment Method preference
    document.getElementById('debt-search-input').addEventListener('input', (e) => {
      ui.debtSearch = e.target.value;
      saveSession();
      renderDebts();
    });
    document.getElementById('repay-method').addEventListener('change', (e) => {
      ui.lastRepayMethod = e.target.value;
      saveSession();
    });

    // Save scroll position & flush session before leaving
    window.addEventListener('scroll', () => {
      if (isRestoring || !isRememberLastUsageEnabled()) return;
      ui.tabScrolls = ui.tabScrolls || {};
      ui.tabScrolls[ui.activeTab] = Math.max(0, Math.round(window.scrollY || 0));
      clearTimeout(scrollSaveTimer);
      scrollSaveTimer = setTimeout(() => {
        saveSession({ touchTimestamp: false });
      }, 180);
    }, { passive: true });

    const flushSessionOnLeave = () => {
      if (isRestoring || !isRememberLastUsageEnabled()) return;
      ui.tabScrolls = ui.tabScrolls || {};
      ui.tabScrolls[ui.activeTab] = Math.max(0, Math.round(window.scrollY || 0));
      saveSession({ touchTimestamp: false });
    };
    window.addEventListener('pagehide', flushSessionOnLeave);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') flushSessionOnLeave();
    });

    // Confirm Modal Buttons
    document.getElementById('confirm-cancel-btn').addEventListener('click', () => resolveConfirm(false));
    document.getElementById('confirm-ok-btn').addEventListener('click', () => resolveConfirm(true));

    // Backdrop click & Escape key to close modals
    ['checkout-modal', 'receipt-modal', 'product-modal', 'expense-modal', 'debt-details-modal', 'debt-repay-modal', 'settings-modal', 'theme-modal'].forEach(id => {
      const modal = document.getElementById(id);
      modal.addEventListener('click', (e) => {
        if (e.target === modal) closeModal(id);
      });
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (!document.getElementById('confirm-modal').classList.contains('hidden')) {
          resolveConfirm(false);
          return;
        }
        ['debt-repay-modal', 'debt-details-modal', 'receipt-modal', 'checkout-modal', 'product-modal', 'expense-modal', 'settings-modal', 'theme-modal']
          .forEach(id => closeModal(id));
        toggleMobileCart(false);
      }
    });
  }

  function registerServiceWorker() {
    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
    if (typeof location === 'undefined') return;
    const isLocal = location.hostname === 'localhost' || location.hostname === '127.0.0.1';
    if (location.protocol !== 'https:' && !isLocal) return;
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js', { scope: './' }).catch(err => {
        console.warn('ServiceWorker registration skipped:', err);
      });
    });
  }

  function init() {
    isRestoring = true;
    loadState();
    loadSession();
    reconcileCartWithStock();
    applyTheme();
    bindListeners();
    applyRestoredSessionToDOM();
    updateClock();
    setInterval(updateClock, 30000);
    syncGlobalBadgesAndBranding();
    const initialTab = TAB_TITLES[ui.activeTab] ? ui.activeTab : 'dashboard';
    switchTab(initialTab, { scrollToTop: false, persist: false });
    const savedScroll = ui.tabScrolls?.[initialTab] || 0;
    isRestoring = false;
    if (savedScroll > 0 && isRememberLastUsageEnabled()) {
      requestAnimationFrame(() => {
        window.scrollTo(0, savedScroll);
      });
      if (document.readyState !== 'complete') {
        let userScrolled = false;
        const markUserScroll = () => { userScrolled = true; };
        window.addEventListener('wheel', markUserScroll, { once: true, passive: true });
        window.addEventListener('touchstart', markUserScroll, { once: true, passive: true });
        window.addEventListener('load', () => {
          if (!userScrolled && ui.activeTab === initialTab) {
            window.scrollTo(0, savedScroll);
          }
        }, { once: true });
      }
    }
    saveSession({ touchTimestamp: false });
    registerServiceWorker();
  }

  // Initialize once DOM is ready
  document.addEventListener('DOMContentLoaded', init);

  return {
    switchTab,
    setPOSCategory,
    clearPOSSearch,
    addToCart,
    updateCartQty,
    removeFromCart,
    clearCart,
    setDiscountType,
    toggleMobileCart,
    openCheckoutModal,
    setCheckoutMode,
    fillExactCash,
    updateCheckoutChange,
    updateDebtRemainingPreview,
    submitCheckout,
    openReceiptModal,
    printReceipt,
    openProductModal,
    pickProductEmoji,
    clearProductImage,
    handleProductImageUpload,
    updateProductMediaPreview,
    updateProductProfitPreview,
    saveProduct,
    quickRestock,
    deleteProduct,
    setFinancePreset,
    openExpenseModal,
    setExpenseCurrency,
    updateExpenseConversionPreview,
    saveManualTransaction,
    deleteTransaction,
    setDebtFilter,
    openDebtDetailsModal,
    openRepayModal,
    setRepayCurrency,
    fillRepayAmount,
    updateRepayPreview,
    submitRepayment,
    markDebtSettled,
    openSettingsModal,
    saveSettings,
    selectSettingsPrimaryCurrency,
    setPrimaryCurrency,
    openThemeModal,
    selectAccentPreset,
    selectCustomAccent,
    selectBgPreset,
    selectCustomBg,
    resetThemeDefault,
    exportJSON,
    triggerImportJSON,
    handleImportJSON,
    resetDemoData,
    resetLastUsageMemory,
    closeModal
  };
})();
