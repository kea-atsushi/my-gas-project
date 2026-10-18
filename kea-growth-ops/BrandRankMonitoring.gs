/**
 * Kea Growth Ops: brand-name organic-search monitoring.
 *
 * This extends the existing Growth Ops project only. It uses its existing
 * Shopify Admin and Search Console OAuth paths and writes to the existing
 * dashboard spreadsheet. It never changes Shopify catalog or SEO data.
 */
const KEA_BRAND_RANK_SUMMARY_SHEET_ = 'BrandSEOBrandRank';
const KEA_BRAND_RANK_QUERY_SHEET_ = 'BrandSEOQueries';
const KEA_BRAND_RANK_TECH_SHEET_ = 'BrandSEOTechnical';
const KEA_BRAND_RANK_LEASE_KEY_ = 'KEA_BRAND_RANK_MONITOR_LEASE_V1';
const KEA_BRAND_RANK_TRIGGER_HANDLER_ = 'runBrandNameRankMonitor';
// Fixed owner-approved cohort: catalog changes must not move the 8/16 goalpost.
const KEA_BRAND_RANK_TARGET_BRANDS_ = ['77circa', 'Agapantha Jewelry', 'BATONER', 'blurhms', 'Button Works', 'Chloé', 'COEL', 'kit・sch', "LEVI'S", 'mikomori', 'MONOEARTH', 'Oblada', 'SEA', 'SINME', 'SUICOKE', 'Velnica'];
const KEA_BRAND_RANK_FOCUS_BRANDS_ = ['Button Works', 'Oblada', 'SEA', 'COEL', '77circa'];

const KEA_BRAND_RANK_SUMMARY_HEADERS_ = [
  'checkedAt', 'window', 'windowStart', 'windowEnd', 'brand', 'english',
  'japanese', 'notationVariants', 'collectionUrl', 'productCount',
  'brandQuery', 'brandQueryClicks', 'brandQueryImpressions', 'brandQueryCtr',
  'brandQueryPosition', 'googleSelectedLandingPage',
  'collectionLandingPage', 'collectionClicks', 'collectionImpressions',
  'collectionCtr', 'collectionPosition', 'top10Collection',
  'gscRowsComplete', 'notes', 'inStockProductCount',
];

const KEA_BRAND_RANK_QUERY_HEADERS_ = [
  'checkedAt', 'window', 'windowStart', 'windowEnd', 'brand', 'axis',
  'query', 'queryVariant', 'category', 'productHandle', 'productTitle',
  'productCode', 'clicks', 'impressions', 'ctr', 'position',
  'googleSelectedLandingPage', 'collectionUrl', 'collectionClicks',
  'collectionImpressions', 'collectionCtr', 'collectionPosition',
  'gscRowsComplete', 'queryAvailable',
];

const KEA_BRAND_RANK_TECH_HEADERS_ = [
  'checkedAt', 'brand', 'collectionUrl', 'productCount', 'indexed', 'verdict',
  'coverageState', 'indexingState', 'robotsTxtState', 'lastCrawlTime',
  'googleCanonical', 'shopifyCanonical', 'canonicalMatches', 'httpStatus',
  'finalHttpStatus', 'redirectLocation', 'title', 'descriptionPresent',
  'bodyPresent', 'collectionRuleOk', 'oldEcUrl', 'oldEcStatus',
  'oldEcLocation', 'oldEcTargetExpected', 'oldEcOneToOne',
];

// Search aliases only; this reference never writes Shopify SEO or product data.
// Company references checked 2026-09-20; qualifications remain visible per query.
const KEA_BRAND_QUERY_REFERENCES_ = {
  "77circa": {
    "aliases": [
      "77サーカ",
      "ナナナナサーカ"
    ],
    "companies": [
      "ERA, Inc",
      "ERA"
    ],
    "source": "https://es-77circa.com/policies/legal-notice"
  },
  "Agapantha Jewelry": {
    "aliases": [
      "AGAPANTHA",
      "アガパンサ"
    ],
    "companies": [
      "Agapantha Jewelry"
    ],
    "source": "https://www.agapantha.com/pages/faq",
    "note": "公式事業表記 Agapantha Jewelry。海外の個人による運営（取引先確認）"
  },
  "BATONER": {
    "aliases": [
      "バトナー"
    ],
    "companies": [
      "有限会社奥山メリヤス",
      "奥山メリヤス",
      "OKUYAMA MERIYASU"
    ],
    "source": "https://www.batoner.com/contact/"
  },
  "Button Works": {
    "aliases": [
      "ボタンワークス"
    ],
    "companies": [
      "株式会社ビー・エスアンドティー",
      "ビー・エスアンドティー"
    ],
    "source": "https://buttonworks.thebase.in/law"
  },
  "COEL": {
    "aliases": [
      "コエル"
    ],
    "companies": [
      "株式会社ビッグヒット",
      "ビッグヒット"
    ],
    "source": "https://ec.coel-y.net/shop/pages/company.aspx"
  },
  "Chloé": {
    "aliases": [
      "Chloe",
      "クロエ"
    ],
    "companies": [
      "Richemont",
      "リシュモン"
    ],
    "source": "https://www.chloe.com/ja-jp/sustainability/products.html",
    "note": "ブランド親会社"
  },
  "LEVI'S": {
    "aliases": [
      "Levi's®",
      "リーバイス"
    ],
    "companies": [
      "リーバイ・ストラウス ジャパン株式会社",
      "リーバイストラウスジャパン"
    ],
    "source": "https://levi.jp/pages/about-us"
  },
  "MONOEARTH": {
    "aliases": [
      "モノアース"
    ],
    "companies": [
      "モノアースアンドカンパニー株式会社",
      "モノアースアンドカンパニー"
    ],
    "source": "https://monoearth.jp/pages/company"
  },
  "Oblada": {
    "aliases": [
      "オブラダ"
    ],
    "companies": [
      "株式会社CINCH",
      "CINCH",
      "シンチ"
    ],
    "source": "https://cinch-inc.com/pages/company-1"
  },
  "SEA": {
    "aliases": [
      "シー"
    ],
    "companies": [
      "株式会社ピア",
      "PIER INC."
    ],
    "source": "https://www.riescloset.com/me"
  },
  "SINME": {
    "aliases": [
      "シンメ"
    ],
    "companies": [
      "有限会社チェルシーフィルムズ",
      "チェルシーフィルムズ"
    ],
    "source": "https://sinme.shop-pro.jp/?mode=sk"
  },
  "SUICOKE": {
    "aliases": [
      "スイコック"
    ],
    "companies": [
      "株式会社INOD",
      "INOD"
    ],
    "source": "https://suicoke.com/pages/terms-conditions",
    "verifiedProductCategories": {
      "product-7272": {
        "categories": ["バッグ"],
        "source": "https://store.kea.co.jp/products/product-7272"
      }
    }
  },
  "Velnica": {
    "aliases": [
      "ヴェルニカ"
    ],
    "companies": [
      "株式会社VelnicaRoom",
      "VelnicaRoom"
    ],
    "source": "https://velnica.com/blog/law/"
  },
  "blurhms": {
    "aliases": [
      "ブラームス"
    ],
    "companies": [
      "株式会社WONDERISM",
      "WONDERISM",
      "ワンダリズム"
    ],
    "source": "https://nestbowl.com/company/268676e3-ba0c-4090-ae01-92f693f3f675"
  },
  "kit・sch": {
    "aliases": [
      "KITSCH",
      "キッチュ"
    ],
    "companies": [
      "KITSCH LLC",
      "KITSCH, LLC"
    ],
    "source": "https://www.mykitsch.com/ja-jp/pages/privacy-policy-terms-of-use"
  },
  "mikomori": {
    "aliases": [
      "ミコモリ"
    ],
    "companies": [
      "株式会社AKM",
      "AKM"
    ],
    "source": "https://mikomori.us.com/policies/legal-notice",
    "note": "現行公式サイトの特定商取引法に基づく表記：販売事業者 株式会社AKM"
  }
};

/** Include current SEO spellings and explicit search aliases. */
function brandRankAliases_(entry) {
  const vendor = String(entry && entry.vendor || '').trim();
  const title = String(entry && entry.collection && entry.collection.seo &&
    entry.collection.seo.title || '');
  const reference = KEA_BRAND_QUERY_REFERENCES_[vendor] || {};
  const values = [vendor].concat(reference.aliases || []);
  const parentheses = title.match(/[（(]([^（）()]+)[）)]/g) || [];
  parentheses.forEach(function (value) {
    values.push(value.replace(/[（）()]/g, '').trim());
  });
  if (vendor) {
    values.push(vendor.replace(/®/g, '').trim());
    values.push(vendor.replace(/[’']/g, '').trim());
    values.push(vendor.replace(/[・]/g, '').trim());
    values.push(vendor.replace(/\s+/g, '').trim());
  }
  const seen = {};
  return values.filter(function (value) {
    const text = String(value || '').replace(/\s+/g, ' ').trim();
    const key = text.toLocaleLowerCase();
    if (!text || seen[key]) return false;
    seen[key] = true;
    return true;
  });
}

function brandRankJapaneseAliases_(aliases) {
  return (aliases || []).filter(function (value) {
    return /[\u3040-\u30ff\u3400-\u9fff]/.test(String(value || ''));
  });
}

function brandRankCategories_(entry, vendorProducts) {
  const reference = KEA_BRAND_QUERY_REFERENCES_[String(entry && entry.vendor || '')] || {};
  if (reference.verifiedProductCategories) {
    // A verified-product override must never fall back to title-derived guesses.
    const categories = [];
    (vendorProducts || []).forEach(function (product) {
      if (product.vendor !== entry.vendor || product.status !== 'ACTIVE' ||
          !product.publishedAt || !product.onlineStoreUrl) return;
      const verified = reference.verifiedProductCategories[product.handle];
      (verified && verified.categories || []).forEach(function (category) {
        if (categories.indexOf(category) < 0) categories.push(category);
      });
    });
    return categories;
  }
  const title = String(entry && entry.collection && entry.collection.seo &&
    entry.collection.seo.title || '');
  const pieces = title.split('｜').map(function (value) { return value.trim(); });
  const last = pieces.length > 1 ? pieces[pieces.length - 1] : '';
  if (!last || /Kea\.|正規取扱|通販/.test(last)) return [];
  const seen = {};
  return last.split(/[・、,/]/).map(function (value) {
    return value.trim();
  }).filter(function (value) {
    if (!value || seen[value]) return false;
    seen[value] = true;
    return true;
  });
}

function brandRankNormalizeQuery_(value) {
  return String(value || '').replace(/\s+/g, ' ').trim().toLocaleLowerCase();
}

function brandRankCurrentWindows_() {
  return [
    { key: 'last_7d', start: dateDaysAgo_(9), end: dateDaysAgo_(3) },
    { key: 'previous_7d', start: dateDaysAgo_(16), end: dateDaysAgo_(10) },
    { key: 'last_28d', start: dateDaysAgo_(30), end: dateDaysAgo_(3) },
    { key: 'previous_28d', start: dateDaysAgo_(58), end: dateDaysAgo_(31) },
    { key: 'last_3m', start: dateDaysAgo_(92), end: dateDaysAgo_(3) },
    { key: 'previous_3m', start: dateDaysAgo_(182), end: dateDaysAgo_(93) },
  ];
}

/** Existing Search Console OAuth, with query and landing page in one request. */
function brandRankSearchConsoleQueryPageRows_(config, startDate, endDate) {
  const rows = searchConsoleAnalytics_(
    config, startDate, endDate, ['query', 'page'], 25000,
  );
  return { rows: rows, complete: rows.length < 25000 };
}

function brandRankProductCatalog_(config) {
  let after = null;
  const products = [];
  do {
    const data = shopifyGraphql_(
      config,
      'query KeaBrandRankProducts($after: String) {' +
        ' products(first: 250, after: $after, query: "status:active", sortKey: UPDATED_AT, reverse: true) {' +
        '  nodes {' +
        '   title handle vendor status publishedAt onlineStoreUrl' +
        '   productCode: metafield(namespace: "custom", key: "product_code") { value }' +
        '  }' +
        '  pageInfo { hasNextPage endCursor }' +
        ' }' +
        '}',
      { after: after },
      'Shopify brand rank product catalog',
    );
    const connection = data.products || { nodes: [], pageInfo: {} };
    (connection.nodes || []).forEach(function (product) {
      if (product.status === 'ACTIVE' && product.publishedAt &&
          product.onlineStoreUrl && !brandSeoExcludedVendor_(product.vendor)) {
        products.push(product);
      }
    });
    after = connection.pageInfo && connection.pageInfo.hasNextPage
      ? connection.pageInfo.endCursor : null;
  } while (after);
  return products;
}

function brandRankTargetRows_(entries, products) {
  const rows = [];
  const seen = {};
  function add(row) {
    const query = String(row.query || '').replace(/\s+/g, ' ').trim();
    if (!query && !row.unavailable) return;
    const key = [row.brand, row.axis, brandRankNormalizeQuery_(query),
      row.productHandle || ''].join('|');
    if (seen[key]) return;
    seen[key] = true;
    row.query = query;
    rows.push(row);
  }
  const byVendor = {};
  (products || []).forEach(function (product) {
    const vendor = String(product.vendor || '');
    if (!byVendor[vendor]) byVendor[vendor] = [];
    byVendor[vendor].push(product);
  });
  (entries || []).forEach(function (entry) {
    const aliases = brandRankAliases_(entry);
    const categories = brandRankCategories_(entry, byVendor[entry.vendor] || []);
    aliases.forEach(function (alias) {
      add({ brand: entry.vendor, axis: 'ブランド名単体', query: alias,
        queryVariant: brandRankJapaneseAliases_([alias]).length ? '日本語' : '英字・表記',
        collectionUrl: entry.collectionUrl });
      add({ brand: entry.vendor, axis: 'ブランド名＋通販', query: alias + ' 通販',
        queryVariant: alias, collectionUrl: entry.collectionUrl });
      add({ brand: entry.vendor, axis: 'ブランド名＋正規取扱', query: alias + ' 正規取扱',
        queryVariant: alias, collectionUrl: entry.collectionUrl });
      categories.forEach(function (category) {
        add({ brand: entry.vendor, axis: 'ブランド名＋カテゴリー',
          query: alias + ' ' + category, queryVariant: alias, category: category,
          collectionUrl: entry.collectionUrl });
      });
    });
    (byVendor[entry.vendor] || []).forEach(function (product) {
      const productTitle = String(product.title || '').trim();
      const productCode = String(product.productCode && product.productCode.value || '').trim();
      if (productTitle) add({ brand: entry.vendor, axis: 'ブランド名＋商品名',
        query: entry.vendor + ' ' + productTitle, queryVariant: entry.vendor,
        productHandle: product.handle || '', productTitle: productTitle,
        collectionUrl: entry.collectionUrl });
      if (productCode) add({ brand: entry.vendor, axis: 'ブランド名＋商品コード／品番',
        query: entry.vendor + ' ' + productCode, queryVariant: entry.vendor,
        productHandle: product.handle || '', productTitle: productTitle,
        productCode: productCode, collectionUrl: entry.collectionUrl });
    });
    const reference = KEA_BRAND_QUERY_REFERENCES_[entry.vendor] || {};
    const companies = reference.companies || [];
    companies.forEach(function (company) {
      add({ brand: entry.vendor, axis: 'ブランド会社名・運営会社名',
        query: company, queryVariant: [reference.source, reference.note || ''].join(' ').trim(),
        collectionUrl: entry.collectionUrl });
    });
    if (!companies.length) add({ brand: entry.vendor, axis: 'ブランド会社名・運営会社名',
      query: '', queryVariant: '未登録（根拠確認待ち）',
      collectionUrl: entry.collectionUrl, unavailable: true });
  });
  return rows;
}

function brandRankMetric_(gscRows, query, collectionUrl) {
  const normalized = brandRankNormalizeQuery_(query);
  const perPage = {};
  (gscRows || []).forEach(function (row) {
    const keys = row.keys || [];
    if (brandRankNormalizeQuery_(keys[0]) !== normalized) return;
    const page = String(keys[1] || '');
    if (!page) return;
    if (!perPage[page]) {
      perPage[page] = { page: page, clicks: 0, impressions: 0, weightedPosition: 0 };
    }
    const target = perPage[page];
    const impressions = Number(row.impressions || 0);
    target.clicks += Number(row.clicks || 0);
    target.impressions += impressions;
    target.weightedPosition += Number(row.position || 0) * impressions;
  });
  const pages = Object.keys(perPage).map(function (key) {
    const row = perPage[key];
    row.ctr = row.impressions ? row.clicks / row.impressions : 0;
    row.position = row.impressions ? row.weightedPosition / row.impressions : 0;
    return row;
  }).sort(function (left, right) {
    return right.impressions - left.impressions || right.clicks - left.clicks ||
      left.position - right.position;
  });
  const total = pages.reduce(function (result, row) {
    result.clicks += row.clicks;
    result.impressions += row.impressions;
    result.weightedPosition += row.weightedPosition;
    return result;
  }, { clicks: 0, impressions: 0, weightedPosition: 0 });
  total.ctr = total.impressions ? total.clicks / total.impressions : 0;
  total.position = total.impressions ? total.weightedPosition / total.impressions : 0;
  const collection = perPage[String(collectionUrl || '')] ||
    { page: String(collectionUrl || ''), clicks: 0, impressions: 0, ctr: 0, position: 0 };
  return {
    clicks: total.clicks, impressions: total.impressions, ctr: total.ctr,
    position: total.position, selectedPage: pages.length ? pages[0].page : '',
    collection: collection,
  };
}

function brandRankEnsureSheet_(name, headers) {
  const spreadsheet = getDashboardSpreadsheet_();
  let sheet = spreadsheet.getSheetByName(name);
  if (!sheet) sheet = spreadsheet.insertSheet(name);
  const existing = sheet.getRange(1, 1, 1, Math.max(1, headers.length)).getValues()[0];
  if (existing.join('|') !== headers.join('|')) {
    // Add the inventory column without erasing the existing 24-column history.
    const summaryExtension = name === KEA_BRAND_RANK_SUMMARY_SHEET_ &&
      existing.slice(0, 24).join('|') === headers.slice(0, 24).join('|') &&
      !existing[24];
    if (!summaryExtension) sheet.clearContents();
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    sheet.getRange(1, 1, 1, headers.length)
      .setBackground('#111111').setFontColor('#ffffff').setFontWeight('bold');
    sheet.setFrozenRows(1);
  }
  return sheet;
}

/** Pure aggregation of the existing collection-ranking observations. */
function brandRankKpiFromRows_(rows) {
  const candidates = (rows || []).filter(function (row) {
    return row.window === 'last_28d' && row.checkedAt;
  });
  const latest = candidates.reduce(function (time, row) {
    return Math.max(time, new Date(row.checkedAt).getTime() || 0);
  }, 0);
  const current = candidates.filter(function (row) {
    return new Date(row.checkedAt).getTime() === latest;
  });
  const byBrand = {};
  current.forEach(function (row) { byBrand[row.brand] = row; });
  // Preserve the approved cohort even when stock/catalog availability changes.
  const brands = KEA_BRAND_RANK_FOCUS_BRANDS_.concat(KEA_BRAND_RANK_TARGET_BRANDS_.filter(function (brand) {
    return KEA_BRAND_RANK_FOCUS_BRANDS_.indexOf(brand) < 0;
  }));
  const items = brands.map(function (brand) {
    const row = byBrand[brand] || {};
    const impressions = Number(row.collectionImpressions || 0);
    const position = Number(row.collectionPosition || 0);
    const observed = impressions > 0 && isFinite(position) && position > 0;
    return {
      brand: brand, query: row.brandQuery || '', collectionUrl: row.collectionUrl || '',
      focus: KEA_BRAND_RANK_FOCUS_BRANDS_.indexOf(brand) >= 0,
      clicks: Number(row.collectionClicks || 0), impressions: impressions,
      ctr: Number(row.collectionCtr || 0), position: observed ? position : null,
      status: !observed ? 'unknown' : position <= 10 ? 'TOP10' : position <= 20 ? '11–20' : '21以下',
      lowSample: observed && impressions <= 2,
      inStockProductCount: row.inStockProductCount === '' || row.inStockProductCount == null
        ? null : Number(row.inStockProductCount),
    };
  });
  const count = function (status) {
    return items.filter(function (item) { return item.status === status; }).length;
  };
  const first = current[0] || {};
  const dateText = function (value) {
    return value instanceof Date ? dateKey_(value) : String(value || '');
  };
  return {
    available: !!current.length,
    checkedAt: first.checkedAt instanceof Date ? first.checkedAt.toISOString() : first.checkedAt || '',
    windowStart: dateText(first.windowStart), windowEnd: dateText(first.windowEnd),
    brandCount: items.length, top10Count: count('TOP10'),
    top10Rate: items.length ? count('TOP10') / items.length : null,
    nearTop10Count: count('11–20'), lowerRankCount: count('21以下'), unknownCount: count('unknown'),
    lowSampleTop10: items.filter(function (item) { return item.status === 'TOP10' && item.lowSample; }),
    gscRowsComplete: current.length > 0 && current.every(function (row) {
      return row.gscRowsComplete === true || row.gscRowsComplete === 'TRUE';
    }) && KEA_BRAND_RANK_TARGET_BRANDS_.every(function (brand) { return !!byBrand[brand]; }),
    definition: '英字・日本語等の単体表記のうち、対象ブランドコレクションの平均順位が最良の表記（同順位は表示数順）を採用。商品・旧URLの順位は成功に含めない。',
    caveat: 'GSC無観測はunknownで、TOP10外や表示ゼロとは断定しない。1〜2表示は暫定。平均順位は実際の全検索での固定順位ではない。各表記はBrandSEOQueriesを参照。',
    brands: items,
    focusBrands: items.filter(function (item) { return item.focus; }),
  };
}

/** Compare the same query and collection, never independently chosen aliases. */
function brandRankCompare_(current, previous, fresh, changedAt) {
  const metric = function (row) {
    const impressions = Number(row && row.collectionImpressions || 0);
    const position = Number(row && row.collectionPosition || 0);
    return { impressions: impressions, clicks: Number(row && row.collectionClicks || 0),
      ctr: Number(row && row.collectionCtr || 0),
      position: impressions > 0 && position > 0 && isFinite(position) ? position : null };
  };
  const a = metric(current), b = metric(previous);
  let status = '比較不可';
  if (current && previous && fresh &&
      (current.gscRowsComplete === true || current.gscRowsComplete === 'TRUE') &&
      (previous.gscRowsComplete === true || previous.gscRowsComplete === 'TRUE')) {
    status = a.position == null && b.position == null ? '両期間未観測' :
      a.position == null || b.position == null ? '片期間未観測' :
      Math.min(a.impressions, b.impressions) < 10 ? '少量・参考' :
      b.position - a.position >= 1 ? '改善傾向' :
      b.position - a.position <= -1 ? '悪化傾向' : '概ね横ばい';
  }
  const signed = function (n, digits) { return (n > 0 ? '+' : '') + n.toFixed(digits); };
  const rank = function (n) { return n == null ? '未観測' : n.toFixed(2); };
  const delta = a.position == null || b.position == null ? null : b.position - a.position;
  const dateText = function (value) { return value instanceof Date ? dateKey_(value) : String(value || '未取得'); };
  const start = current && dateText(current.windowStart);
  const postChange = /^\d{4}-\d{2}-\d{2}$/.test(start || '') && start > (changedAt || '2026-09-20');
  const text = !current || !previous ? '比較期間の取得待ち' :
    '順位 ' + rank(b.position) + '→' + rank(a.position) +
    (delta == null ? '' : '（改善幅 ' + signed(delta, 2) + '）') +
    ' / 表示 ' + b.impressions + '→' + a.impressions + '（' + signed(a.impressions - b.impressions, 0) + '）' +
    ' / クリック ' + b.clicks + '→' + a.clicks + '（' + signed(a.clicks - b.clicks, 0) + '）' +
    ' / CTR ' + (b.ctr * 100).toFixed(2) + '→' + (a.ctr * 100).toFixed(2) + '%（' + signed((a.ctr - b.ctr) * 100, 2) + 'pt）' +
    ' / ' + status + (postChange ? '・現期間は変更後' : '・変更前を含む参考比較') +
    '\n実績期間 ' + dateText(previous.windowStart) + '〜' + dateText(previous.windowEnd) +
    ' → ' + dateText(current.windowStart) + '〜' + dateText(current.windowEnd);
  return { current: a, previous: b, rankImprovement: delta, status: status,
    postChange: postChange, text: text };
}

function brandRankFocusTrends_(kpi, queryRows, fresh) {
  const matching = (queryRows || []).filter(function (row) {
    return row.axis === 'ブランド名単体' &&
      new Date(row.checkedAt).getTime() === new Date(kpi.checkedAt).getTime();
  });
  return (kpi.focusBrands || []).map(function (item) {
    const byWindow = {};
    matching.forEach(function (row) {
      if (row.brand === item.brand && row.collectionUrl === item.collectionUrl &&
          brandRankNormalizeQuery_(row.query) === brandRankNormalizeQuery_(item.query)) {
        byWindow[row.window] = row;
      }
    });
    const plan = (kpi.weeklyPlan || []).filter(function (row) { return row.brand === item.brand; })[0];
    const changedAt = plan && plan.focusStartedAt ? String(plan.focusStartedAt) : '';
    return { brand: item.brand, query: item.query, collectionUrl: item.collectionUrl,
      seven: brandRankCompare_(byWindow.last_7d, byWindow.previous_7d, fresh, changedAt),
      twentyEight: brandRankCompare_(byWindow.last_28d, byWindow.previous_28d, fresh, changedAt) };
  });
}

/** Read saved observations only; daily/dashboard never trigger another collector. */
function readBrandRankKpi_() {
  try {
    const sheet = getDashboardSpreadsheet_().getSheetByName(KEA_BRAND_RANK_SUMMARY_SHEET_);
    if (!sheet) return brandRankKpiFromRows_([]);
    const values = sheet.getDataRange().getValues();
    const headers = values.shift() || [];
    const kpi = brandRankKpiFromRows_(values.map(function (row) { return rowObject_(headers, row); }));
    if (!kpi.available) return kpi;
    const fresh = dateKey_(new Date(kpi.checkedAt)) === dateKey_(new Date());
    kpi.freshnessNote = fresh ? '' : '本日分未更新：前回の保存値です。新たな成果判定は保留。';
    kpi.observationNote = '毎朝取得するGSC確定値（原則3日前まで）。比較は同一検索語・同一ブランドページ。両期間10表示以上・順位差1以上を運用目安とし、有意差やSEO変更の因果効果を示すものではありません。';
    const querySheet = getDashboardSpreadsheet_().getSheetByName(KEA_BRAND_RANK_QUERY_SHEET_);
    const queryValues = querySheet ? querySheet.getDataRange().getValues() : [];
    const queryHeaders = queryValues.shift() || [];
    const plan = readBrandSeoWeeklyPlan_();
    if (plan.length === 16) {
      kpi.weeklyPlan = plan;
      kpi.brands.forEach(function (item) {
        item.focus = plan.some(function (row) { return row.brand === item.brand && row.focusState === '集中'; });
      });
      kpi.focusBrands = kpi.brands.filter(function (item) { return item.focus; });
    }
    kpi.focusTrends = brandRankFocusTrends_(kpi, queryValues.map(function (row) {
      return rowObject_(queryHeaders, row);
    }), fresh);
    return kpi;
  } catch (error) {
    return { available: false, reason: '保存済みブランド順位を取得できません: ' + error.message };
  }
}

function buildBrandRankKpiSummary_() {
  const kpi = readBrandRankKpi_();
  if (!kpi.available) return 'SEO主要KPI｜ブランド名単体TOP10率: 未取得' +
    (kpi.reason ? '（' + kpi.reason + '）' : '（既存日次監視の取得待ち）') + '\n\n';
  const lowSample = kpi.lowSampleTop10.map(function (item) {
    return item.brand + '「' + item.query + '」' + item.impressions + '表示';
  }).join(' / ');
  const focusSummary = kpi.focusBrands.map(function (item) {
    return item.brand + ': ' + (item.position == null ? '未観測' :
      item.position.toFixed(2) + '位' + (item.lowSample ? '（暫定）' : ''));
  }).join(' / ');
  return [
    'SEO主要KPI｜ブランド名単体でブランドページTOP10',
    '- 目標8/16：2026-11-19までに到達を狙い、2026-12-17までに安定。毎週月曜に集中／維持／再評価を判定。',
    '- ' + kpi.top10Count + '/' + kpi.brandCount + 'ブランド（' +
      (kpi.top10Rate * 100).toFixed(1) + '%、全対象が分母） / 11〜20位: ' +
      kpi.nearTop10Count + ' / 21位以下: ' + kpi.lowerRankCount + ' / unknown: ' + kpi.unknownCount,
    '- TOP10のうち少量で暫定: ' + (lowSample || 'なし'),
    '- 重点ブランド（優先対応）: ' + (focusSummary || '今回の取得対象なし'),
    (kpi.weeklyPlan || []).filter(function (row) { return row.focusState === '集中' || row.focusState === '再評価'; }).map(function (row) {
      return '- ' + row.brand + '（' + row.focusState + '）: ' + row.nextAction;
    }).join('\n'),
    '- 既存日次取得値: ' + kpi.windowStart + '〜' + kpi.windowEnd + ' / 最終取得 ' + kpi.checkedAt,
    '- ' + (kpi.freshnessNote || '本日分の保存値を参照'),
    '- ' + (kpi.observationNote || '比較は同一検索語・同一ブランドページ。'),
    (kpi.focusTrends || []).map(function (item) {
      return '- ' + item.brand + '「' + item.query + '」\n  7日: ' + item.seven.text +
        '\n  28日: ' + item.twentyEight.text;
    }).join('\n'),
    '- 定義: ' + kpi.definition,
    '- 注意: ' + kpi.caveat + (kpi.gscRowsComplete ? '' : ' GSC取得上限到達または完全性未確認。'),
    '- カテゴリー掛け合わせは補助指標。SEO変更の効果は再クロール後の期間で比較する。',
    '', '',
  ].join('\n');
}

function brandRankReplaceRows_(sheetName, headers, rows) {
  const sheet = brandRankEnsureSheet_(sheetName, headers);
  const lastRow = sheet.getLastRow();
  if (lastRow > 1) sheet.getRange(2, 1, lastRow - 1, headers.length).clearContent();
  if (sheet.getMaxRows() < rows.length + 1) sheet.insertRowsAfter(sheet.getMaxRows(), rows.length + 1 - sheet.getMaxRows());
  if (rows.length) sheet.getRange(2, 1, rows.length, headers.length).setValues(rows);
  sheet.autoResizeColumns(1, Math.min(headers.length, 10));
}

function brandRankAppendRows_(sheetName, headers, rows) {
  const sheet = brandRankEnsureSheet_(sheetName, headers);
  const needed = sheet.getLastRow() + rows.length;
  if (needed > sheet.getMaxRows()) sheet.insertRowsAfter(sheet.getMaxRows(), needed - sheet.getMaxRows());
  if (rows.length) sheet.getRange(sheet.getLastRow() + 1, 1, rows.length, headers.length).setValues(rows);
  const dates = sheet.getLastRow() > 1 ? sheet.getRange(2, 1, sheet.getLastRow() - 1, 1).getValues() : [];
  const excess = brandRankExpiredPrefix_(dates, new Date());
  if (excess) sheet.deleteRows(2, excess);
}

function brandRankExpiredPrefix_(dates, now) {
  const cutoff = now.getTime() - 120 * 24 * 60 * 60 * 1000;
  let count = 0;
  for (let i = 0; i < dates.length; i++) {
    const time = new Date(dates[i][0]).getTime();
    if (!isFinite(time) || time >= cutoff) break;
    count++;
  }
  return count;
}

function brandRankAcquireLease_() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(500)) return '';
  try {
    const properties = PropertiesService.getScriptProperties();
    const current = Number(String(properties.getProperty(KEA_BRAND_RANK_LEASE_KEY_) || '0').split('|')[0]);
    const now = Date.now();
    if (current > now) return '';
    const token = String(now) + '-' + Utilities.getUuid();
    properties.setProperty(KEA_BRAND_RANK_LEASE_KEY_, String(now + 10 * 60 * 1000) + '|' + token);
    return token;
  } finally {
    lock.releaseLock();
  }
}

function brandRankReleaseLease_(token) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(500)) return;
  try {
    const properties = PropertiesService.getScriptProperties();
    const stored = String(properties.getProperty(KEA_BRAND_RANK_LEASE_KEY_) || '');
    if (stored.indexOf('|' + token) >= 0) properties.deleteProperty(KEA_BRAND_RANK_LEASE_KEY_);
  } finally {
    lock.releaseLock();
  }
}

function brandRankOldEcChecks_() {
  return Object.keys(KEA_OLD_EC_REDIRECT_TARGETS || {}).map(function (url) {
    const http = inspectHttpUrl_(url);
    const expected = KEA_OLD_EC_REDIRECT_TARGETS[url];
    return { url: url, status: http.status, location: http.location, expected: expected,
      oneToOne: (http.status === 301 || http.status === 308) && http.location === expected };
  });
}

function brandRankEntryTech_(config, entry, oldEcByTarget) {
  const deep = brandSeoDeepResult_(config, entry, [], []);
  const title = String(entry.collection && entry.collection.seo && entry.collection.seo.title || '');
  const description = String(entry.collection && entry.collection.seo && entry.collection.seo.description || '');
  const body = String(entry.collection && entry.collection.descriptionHtml || '');
  const oldEc = oldEcByTarget[entry.collectionUrl] || {};
  return [
    isoTimestamp_(new Date()), entry.vendor, entry.collectionUrl, entry.productCount,
    deep.indexed, deep.verdict || '', deep.coverageState || '', deep.indexingState || '',
    deep.robotsTxtState || '', deep.lastCrawlTime || '', deep.googleCanonical || '',
    deep.shopifyCanonical || '', deep.canonicalMatches, deep.httpStatus || '',
    deep.finalHttpStatus || '', deep.redirectLocation || '', title, !!description,
    !!body, !!(entry.found && entry.found.hasExpectedVendorRule), oldEc.url || '',
    oldEc.status || '', oldEc.location || '', oldEc.expected || '',
    oldEc.oneToOne === undefined ? '' : oldEc.oneToOne,
  ];
}


/** Sparse brand-rank alerts. Missing GSC observations never mean a TOP10 exit. */
function brandRankEvaluateAlerts_(items) {
  const goal = 8, threshold = 5, minImpressions = 10, minGoalImpressions = 3;
  const pos = function (v) {
    if (v === null || v === undefined || v === '') return null;
    const n = Number(v); return isFinite(n) && n > 0 ? n : null;
  };
  const goalState = function (prefix) {
    let top = 0, solidTop = 0, provisionalTop = 0, unknown = Math.max(0, 16 - items.length);
    items.forEach(function (x) {
      const p = pos(x[prefix + '28Rank']), imp = Number(x[prefix + '28Impressions'] || 0);
      if (p === null || imp <= 0) unknown++;
      else if (p <= 10) {
        top++;
        if (imp >= minGoalImpressions) solidTop++;
        else provisionalTop++;
      }
    });
    const status = solidTop >= goal ? '達成' :
      top + unknown < goal ? '未達' : '判定保留';
    return { top: top, solidTop: solidTop, provisionalTop: provisionalTop,
      unknown: unknown, status: status };
  };
  const now = goalState('current'), prior = goalState('previous');
  const goalGap = now.top >= goal
    ? '目標8件達成（+' + (now.top - goal) + '件）'
    : '目標8件まであと' + (goal - now.top) + '件';
  const goalSummary = 'TOP10 ' + now.top + '/16ブランド（' + goalGap +
    (now.provisionalTop ? '・うち暫定' + now.provisionalTop + '件' : '') +
    '・未観測' + now.unknown + '件・目標判定:' + now.status + '）';
  const out = [];
  items.forEach(function (x) {
    const cur = pos(x.current7Rank), prev = pos(x.previous7Rank);
    if (cur === null || prev === null) return;
    const enter = prev > 10 && cur <= 10, drop = prev <= 10 && cur > 10;
    const delta = prev - cur;
    const major = !enter && !drop &&
      Number(x.current7Impressions || 0) >= minImpressions &&
      Number(x.previous7Impressions || 0) >= minImpressions && Math.abs(delta) >= threshold;
    if (!enter && !drop && !major) return;
    const type = enter ? 'TOP10入り' : drop ? 'TOP10脱落' : delta > 0 ? '平均掲載順位5位以上改善' : '平均掲載順位5位以上低下';
    const code = enter ? 'TOP10_ENTER' : drop ? 'TOP10_EXIT' : delta > 0 ? 'MAJOR_UP' : 'MAJOR_DOWN';
    const ci = Number(x.current7Impressions || 0), pi = Number(x.previous7Impressions || 0);
    const cc = Number(x.current7Ctr || 0), pc = Number(x.previous7Ctr || 0);
    const c28 = pos(x.current28Rank), p28 = pos(x.previous28Rank);
    const c28i = Number(x.current28Impressions || 0), p28i = Number(x.previous28Impressions || 0);
    const queryLabel = x.query ? '「' + x.query + '」' : '';
    const period7 = x.previous7Period && x.current7Period
      ? '7日比較（' + x.previous7Period + ' → ' + x.current7Period + '）' : '直近7日比較';
    const trend28 = (c28 !== null || p28 !== null)
      ? '28日傾向' + (x.previous28Period && x.current28Period ? '（' + x.previous28Period + ' → ' + x.current28Period + '）' : '') +
        ': 平均掲載順位 ' + (p28 === null ? '未観測' : p28.toFixed(2) + '位') + '→' +
        (c28 === null ? '未観測' : c28.toFixed(2) + '位') + '（表示 ' + p28i + '→' + c28i + '）'
      : '';
    const facts = [
      '単体クエリ' + queryLabel + '×' + (x.collectionUrl || '対象ブランドコレクション'),
      period7 + ' GSC平均掲載順位 ' + prev.toFixed(2) + '位→' + cur.toFixed(2) + '位（変化幅 ' +
        (delta > 0 ? '+' : '') + delta.toFixed(2) + '）',
      '7日表示 ' + pi + '→' + ci + '、CTR ' + (pc * 100).toFixed(2) + '%→' + (cc * 100).toFixed(2) + '%',
    ];
    if (trend28) facts.push(trend28);
    facts.push(goalSummary);
    if (x.currentStock != null && x.currentStock !== '') {
      facts.push('公開在庫あり商品数 ' + (x.previousStock != null && x.previousStock !== ''
        ? x.previousStock + '→' + x.currentStock : x.currentStock + '件'));
    }
    if (x.techSummary) facts.push(x.techSummary);
    else if (x.techIssues && x.techIssues.length) facts.push(x.techIssues.join('・'));
    if (ci < minImpressions || pi < minImpressions) facts.push('低サンプル（片期間10表示未満・暫定）');

    const hypotheses = [];
    const actions = [];
    const hasTechIssue = x.techIssues && x.techIssues.length > 0;
    const stockChanged = x.currentStock != null && x.previousStock != null &&
      x.currentStock !== '' && x.previousStock !== '' && Number(x.currentStock) !== Number(x.previousStock);
    const impDropped = pi > 0 && ci <= pi * 0.7;
    const impRose = pi > 0 && ci >= pi * 1.3;
    const ctrDropped = pc - cc >= 0.02;

    if (hasTechIssue) {
      hypotheses.push(x.techIssues.join(' / ') + 'による評価変動の可能性（仮説）');
      actions.push('BrandSEOTechnicalとGSC URL検査でインデックス登録・canonical・HTTPステータスを確認');
    }
    if (stockChanged) {
      hypotheses.push('公開在庫あり商品数の変化（' + x.previousStock + '→' + x.currentStock + '件）に伴う商品一覧・内部リンク変化の可能性（仮説・因果未確定）');
      actions.push('対象ブランドコレクション内の公開商品一覧と在庫切れ表示順を確認');
    }
    if (impDropped) {
      hypotheses.push('検索表示機会または指名検索需要の減少（表示 ' + pi + '→' + ci + '）による平均掲載順位変動の可能性（仮説）');
      actions.push('BrandSEOQueriesで単体表記揺れ別の表示回数推移とGoogle選択ランディングページを確認');
    } else if (impRose && (enter || delta > 0)) {
      hypotheses.push('再クロール反映または指名検索露出の増加（表示 ' + pi + '→' + ci + '）による順位改善の可能性（仮説）');
    }
    if (ctrDropped) {
      hypotheses.push('CTR低下（' + (pc * 100).toFixed(2) + '%→' + (cc * 100).toFixed(2) + '%）に伴うクリックシグナル変化の可能性（仮説）');
      actions.push('検索結果上のTitle・Meta Descriptionと対象クエリ' + queryLabel + 'の整合性を確認');
    }
    if (!hypotheses.length) {
      hypotheses.push((enter || delta > 0)
        ? '既存コレクションページの再クロール反映または検索評価改善の可能性（仮説）'
        : '検索結果上の競合・表示クエリ内訳の変動による平均掲載順位変化の可能性（仮説）');
    }
    if (!actions.length) {
      if (drop || delta < 0) {
        actions.push('BrandSEOQueriesで単体クエリ' + queryLabel + 'の着地URL分散（商品ページ競合・旧URL残存）と最終クロール日時を確認');
      } else {
        actions.push('現在のTitle・紹介本文・内部リンクを維持し、次回28日比較でTOP10定着を確認');
      }
    }

    out.push({
      key: 'brandRank|' + x.brand + '|' + code, level: '要確認',
      title: x.brand + queryLabel + ' ' + type + '（GSC平均掲載順位 ' + prev.toFixed(2) + '位→' + cur.toFixed(2) + '位）',
      cause: '考えられる要因（仮説）: ' + hypotheses.join(' / '),
      evidence: '確認できた事実: ' + facts.join(' / '),
      action: '次に確認するSEO項目: ' + actions.join(' / '),
    });
  });
  if (now.status !== '判定保留' && prior.status !== '判定保留' && now.status !== prior.status) {
    out.push({
      key: 'brandRank|GOAL|' + now.status, level: '要確認',
      title: 'ブランド名単体TOP10目標（8/16件）が' + now.status + 'へ変化',
      cause: '考えられる要因（仮説）: 28日比較でTOP10ブランド数が ' + prior.top + '→' + now.top +
        'ブランド（うち3表示以上の確定観測 ' + prior.solidTop + '→' + now.solidTop + '件）へ変化（未観測は圏外とせず除外）',
      evidence: '確認できた事実: 直近28日とその前28日の比較 / ' + goalSummary + ' / 前回未観測 ' + prior.unknown + '件→今回 ' + now.unknown + '件',
      action: '次に確認するSEO項目: BrandSEOBrandRankとBrandSEOQueriesで10位前後のブランド（11〜20位）の単体クエリ表示回数・着地URLを確認',
    });
  }
  return out;
}

function brandRankAlertTechIssues_(row) {
  if (!row) return [];
  const bad = function (v) { return v === false || String(v).toLowerCase() === 'false'; };
  const issues = [];
  if (bad(row.indexed)) issues.push('技術確認: Google未登録');
  if (bad(row.canonicalMatches)) issues.push('技術確認: canonical不一致');
  const http = Number(row.finalHttpStatus || row.httpStatus || 0);
  if (http && http !== 200) issues.push('技術確認: HTTP ' + http);
  if (bad(row.descriptionPresent)) issues.push('技術確認: description未設定');
  if (bad(row.bodyPresent)) issues.push('技術確認: コレクション本文なし');
  if (bad(row.collectionRuleOk)) issues.push('技術確認: コレクション条件');
  if (/block|disallow|denied/i.test(String(row.robotsTxtState || ''))) issues.push('技術確認: robots制限');
  return issues;
}

function brandRankAlertTechSummary_(row) {
  if (!row) return '';
  const issues = brandRankAlertTechIssues_(row);
  const http = Number(row.finalHttpStatus || row.httpStatus || 0);
  if (issues.length) return issues.join('・');
  return '技術状態 PASS（HTTP ' + (http || 200) + '・index登録済・canonical一致）';
}

function brandRankOperationalFinding_(level, reason, evidence) {
  return {
    level: level || '要確認',
    source: 'Brand SEO Monitor',
    key: 'source-failure|brand-rank-monitor',
    title: 'ブランド名単体SEO監視の取得未完了',
    cause: reason || '当日分のSearch Consoleブランド順位スナップショットが未確定です。',
    evidence: evidence || '未取得・データ欠落は圏外やTOP10脱落として扱わず、順位変動通知を保留します。',
    action: 'RunLogのrunBrandNameRankMonitor実行結果とGSC API応答を確認し、復旧後に比較を再開します。',
  };
}

/** Reads only the existing daily GSC/Shopify snapshots; no external calls or writes. */
function inspectBrandRankAlertSnapshot_() {
  try {
    const ss = getDashboardSpreadsheet_();
    const read = function (name) {
      const sh = ss.getSheetByName(name); if (!sh || sh.getLastRow() < 2) return [];
      const v = sh.getDataRange().getValues(), h = v.shift() || [];
      return v.map(function (r) { return rowObject_(h, r); });
    };
    const allSummary = read(KEA_BRAND_RANK_SUMMARY_SHEET_);
    const all28 = allSummary.filter(function (r) { return r.window === 'last_28d'; });
    const times = all28.map(function (r) { return new Date(r.checkedAt).getTime(); })
      .filter(function (t) { return isFinite(t) && t > 0; });
    if (!times.length) {
      return { status: 'baseline_only', findings: [], operationalFindings: [] };
    }
    const latest = Math.max.apply(null, times);
    const latestIso = new Date(latest).toISOString();
    const todayKey = dateKey_(new Date());
    if (dateKey_(new Date(latest)) !== todayKey) {
      return {
        status: 'unavailable', findings: [],
        operationalFindings: [brandRankOperationalFinding_(
          '要確認',
          '本日（' + todayKey + '）の06:00ブランド順位スナップショットが未保存です。',
          '最終成功取得 ' + latestIso + ' / 未取得を圏外やTOP10脱落とみなさず順位変動通知を保留',
        )],
      };
    }
    const current28 = {}, current7 = {};
    all28.filter(function (r) { return new Date(r.checkedAt).getTime() === latest; })
      .forEach(function (r) { current28[r.brand] = r; });
    allSummary.filter(function (r) { return r.window === 'last_7d' && new Date(r.checkedAt).getTime() === latest; })
      .forEach(function (r) { current7[r.brand] = r; });
    if (KEA_BRAND_RANK_TARGET_BRANDS_.some(function (b) {
      const r = current28[b]; return !r || !(r.gscRowsComplete === true || r.gscRowsComplete === 'TRUE');
    })) {
      return {
        status: 'unavailable', findings: [],
        operationalFindings: [brandRankOperationalFinding_(
          '要確認',
          'Search Consoleの取得行が不完全（上限到達または対象16ブランド欠落）のため順位比較を保留しました。',
          '取得時刻 ' + latestIso + ' / gscRowsComplete=false を圏外として扱わず除外',
        )],
      };
    }
    const priorTimes = times.filter(function (t) { return t < latest; });
    if (!priorTimes.length) {
      return { status: 'baseline_only', findings: [], operationalFindings: [] };
    }
    const priorAt = Math.max.apply(null, priorTimes), prior = {};
    all28.filter(function (r) { return new Date(r.checkedAt).getTime() === priorAt; })
      .forEach(function (r) { prior[r.brand] = r; });
    const queries = read(KEA_BRAND_RANK_QUERY_SHEET_), tech = read(KEA_BRAND_RANK_TECH_SHEET_), techBy = {};
    tech.forEach(function (r) { techBy[r.brand] = r; });
    const dateText = function (v) { return v instanceof Date ? dateKey_(v) : String(v || ''); };
    const metric = function (brand, q, url, window) {
      const r = queries.filter(function (x) {
        return new Date(x.checkedAt).getTime() === latest &&
          x.brand === brand && x.axis === 'ブランド名単体' && x.window === window &&
          x.collectionUrl === url && brandRankNormalizeQuery_(x.query) === brandRankNormalizeQuery_(q);
      })[0];
      if (!r || !(r.gscRowsComplete === true || r.gscRowsComplete === 'TRUE')) return null;
      const imp = Number(r.collectionImpressions || 0), p = Number(r.collectionPosition || 0);
      const start = dateText(r.windowStart), end = dateText(r.windowEnd);
      return {
        rank: imp > 0 && p > 0 ? p : null, impressions: imp, ctr: Number(r.collectionCtr || 0),
        period: start && end ? start + '〜' + end : '',
      };
    };
    const rows = KEA_BRAND_RANK_TARGET_BRANDS_.map(function (brand) {
      const r28 = current28[brand], r7 = current7[brand] || {};
      const url = String(r28.collectionUrl || '');
      const q28 = String(r28.brandQuery || '');
      const q7 = Number(r7.collectionImpressions || 0) >= 3 && r7.brandQuery ? String(r7.brandQuery) : q28;
      const a = metric(brand, q7, url, 'last_7d'), b = metric(brand, q7, url, 'previous_7d');
      const c = metric(brand, q28, url, 'last_28d'), d = metric(brand, q28, url, 'previous_28d');
      const c7 = metric(brand, q7, url, 'last_28d'), d7 = metric(brand, q7, url, 'previous_28d');
      if (!a || !b || !c || !d) return null;
      const old = prior[brand] || {};
      const trendCur = c7 && (c7.impressions > 0 || (d7 && d7.impressions > 0)) ? c7 : c;
      const trendPrev = d7 && (d7.impressions > 0 || (c7 && c7.impressions > 0)) ? d7 : d;
      return {
        brand: brand, query: q7, collectionUrl: url,
        current7Rank: a.rank, previous7Rank: b.rank,
        current7Impressions: a.impressions, previous7Impressions: b.impressions,
        current7Ctr: a.ctr, previous7Ctr: b.ctr,
        current7Period: a.period, previous7Period: b.period,
        current28Rank: trendCur.rank, current28Impressions: trendCur.impressions,
        previous28Rank: trendPrev.rank, previous28Impressions: trendPrev.impressions,
        current28Period: trendCur.period, previous28Period: trendPrev.period,
        currentStock: r28.inStockProductCount, previousStock: old.inStockProductCount,
        techIssues: brandRankAlertTechIssues_(techBy[brand]),
        techSummary: brandRankAlertTechSummary_(techBy[brand]),
      };
    });
    if (rows.some(function (r) { return !r; })) {
      return {
        status: 'unavailable', findings: [],
        operationalFindings: [brandRankOperationalFinding_(
          '要確認',
          'BrandSEOQueriesの単体クエリ比較行が揃っていないため、順位変動判定を保留しました。',
          '取得時刻 ' + latestIso + ' / 比較対象不足時は順位変動通知を出さず保留',
        )],
      };
    }
    return { status: 'ready', findings: brandRankEvaluateAlerts_(rows), operationalFindings: [] };
  } catch (e) {
    console.error('Brand rank alert evaluation skipped: ' + String(e.message || e));
    return {
      status: 'unavailable', findings: [],
      operationalFindings: [brandRankOperationalFinding_(
        '要確認',
        'ブランド順位スナップショット読取中にエラーが発生しました: ' + String(e.message || e),
        '取得障害を順位低下・TOP10脱落と区別して記録',
      )],
    };
  }
}

function buildBrandRankAlertFindings_() {
  return inspectBrandRankAlertSnapshot_().findings;
}

function brandRankRun_(manual) {
  const token = brandRankAcquireLease_();
  if (!token) return { status: 'skipped', reason: 'brand rank monitor already active' };
  try {
    const config = keaConfig_();
    const catalog = collectShopifyCatalog_(config);
    if (!catalog.available) throw new Error(catalog.reason || 'Shopify catalog unavailable');
    const activeVendors = brandSeoActiveVendorRows_(catalog.products);
    const vendorRows = KEA_BRAND_RANK_TARGET_BRANDS_.map(function (brand) {
      return activeVendors.filter(function (row) { return row.vendor === brand; })[0] ||
        { vendor: brand, productCount: 0, productHandles: [] };
    });
    const inStockByVendor = {};
    (catalog.products || []).forEach(function (product) {
      if (product.status === 'ACTIVE' && product.publishedAt && product.onlineStoreUrl &&
          Number(product.totalInventory) > 0) {
        inStockByVendor[product.vendor] = (inStockByVendor[product.vendor] || 0) + 1;
      }
    });
    const collections = collectBrandSeoCollections_(config);
    const entries = vendorRows.map(function (row) { return brandSeoConfiguration_(row, collections); });
    const products = brandRankProductCatalog_(config);
    const targets = brandRankTargetRows_(entries, products);
    const windows = brandRankCurrentWindows_();
    const gsc = {};
    windows.forEach(function (window) {
      gsc[window.key] = brandRankSearchConsoleQueryPageRows_(config, window.start, window.end);
    });
    const checkedAt = isoTimestamp_(new Date());
    const queryRows = [];
    const summaryRows = [];
    windows.forEach(function (window) {
      const data = gsc[window.key];
      targets.forEach(function (target) {
        const metric = target.unavailable
          ? { clicks: 0, impressions: 0, ctr: 0, position: 0, selectedPage: '', collection: {} }
          : brandRankMetric_(data.rows, target.query, target.collectionUrl);
        queryRows.push([
          checkedAt, window.key, dateKey_(window.start), dateKey_(window.end), target.brand,
          target.axis, target.query || '', target.queryVariant || '', target.category || '',
          target.productHandle || '', target.productTitle || '', target.productCode || '',
          metric.clicks, metric.impressions, metric.ctr, metric.impressions ? metric.position : '', metric.selectedPage || '',
          target.collectionUrl || '', metric.collection.clicks || 0,
          metric.collection.impressions || 0, metric.collection.ctr || 0,
          metric.collection.position || 0, data.complete, !target.unavailable,
        ]);
      });
      entries.forEach(function (entry) {
        const brandMetrics = targets.filter(function (target) {
          return target.brand === entry.vendor && target.axis === 'ブランド名単体';
        }).map(function (target) {
          return { target: target, metric: brandRankMetric_(data.rows, target.query, entry.collectionUrl) };
        }).sort(function (left, right) {
          const li = Number(left.metric.collection.impressions || 0);
          const ri = Number(right.metric.collection.impressions || 0);
          const lSolid = li >= 3 ? 1 : 0;
          const rSolid = ri >= 3 ? 1 : 0;
          const lp = Number(left.metric.collection.position || 0) || 9999;
          const rp = Number(right.metric.collection.position || 0) || 9999;
          return rSolid - lSolid || lp - rp || ri - li;
        });
        const best = brandMetrics[0] || { target: {}, metric: { collection: {} } };
        const collectionMetric = best.metric.collection || {};
        const aliases = brandRankAliases_(entry);
        const top10 = Number(collectionMetric.impressions || 0) > 0 &&
          Number(collectionMetric.position || 0) > 0 && Number(collectionMetric.position || 0) <= 10;
        summaryRows.push([
          checkedAt, window.key, dateKey_(window.start), dateKey_(window.end), entry.vendor,
          entry.vendor, brandRankJapaneseAliases_(aliases).join(' / '), aliases.join(' / '),
          entry.collectionUrl, entry.productCount, best.target.query || '',
          best.metric.clicks || 0, best.metric.impressions || 0, best.metric.ctr || 0,
          best.metric.position || 0, best.metric.selectedPage || '', entry.collectionUrl,
          collectionMetric.clicks || 0, collectionMetric.impressions || 0,
          collectionMetric.ctr || 0, collectionMetric.position || 0, top10,
          data.complete, (data.complete ? '' : 'Search Console rowLimit 25,000に到達。') +
            '取得行なしはunknown（匿名化・少量クエリ除外あり）。対象期間を確認し、SEO変更の効果は再クロール後の期間で比較する。',
          inStockByVendor[entry.vendor] || 0,
        ]);
      });
    });
    const oldEcByTarget = {};
    brandRankOldEcChecks_().forEach(function (row) { oldEcByTarget[row.expected] = row; });
    const techRows = entries.map(function (entry) {
      return brandRankEntryTech_(config, entry, oldEcByTarget);
    });
    brandRankReplaceRows_(KEA_BRAND_RANK_QUERY_SHEET_, KEA_BRAND_RANK_QUERY_HEADERS_, queryRows);
    brandRankReplaceRows_(KEA_BRAND_RANK_TECH_SHEET_, KEA_BRAND_RANK_TECH_HEADERS_, techRows);
    brandRankAppendRows_(KEA_BRAND_RANK_SUMMARY_SHEET_, KEA_BRAND_RANK_SUMMARY_HEADERS_, summaryRows);
    const current = summaryRows.filter(function (row) { return row[1] === 'last_28d'; });
    const top10Count = current.filter(function (row) { return row[21] === true; }).length;
    return {
      status: 'passed', manual: !!manual, checkedAt: checkedAt, brandCount: entries.length,
      top10Count: top10Count, targetCount: targets.length, productCount: products.length,
      gscRows: Object.keys(gsc).reduce(function (result, key) {
        result[key] = { rows: gsc[key].rows.length, complete: gsc[key].complete };
        return result;
      }, {}),
    };
  } finally {
    brandRankReleaseLease_(token);
  }
}

function runBrandNameRankMonitor() {
  return brandRankRunLogged_(false);
}

function runBrandNameRankMonitorNow() {
  return brandRankRunLogged_(true);
}

function brandRankRunLogged_(manual) {
  const startedAt = new Date();
  try {
    const result = brandRankRun_(manual);
    // Reuse the daily collector; retry a missed Monday on the next fresh run.
    if (result.status === 'passed') result.weeklyPlan = writeBrandSeoActionPlanNow();
    Logger.log(JSON.stringify(result));
    logRun_(startedAt, KEA_BRAND_RANK_TRIGGER_HANDLER_, result.status, JSON.stringify(result));
    return result;
  } catch (error) {
    logRun_(startedAt, KEA_BRAND_RANK_TRIGGER_HANDLER_, 'failed', String(error.message || error));
    notifyFailure_(KEA_BRAND_RANK_TRIGGER_HANDLER_, error);
    throw error;
  }
}

function ensureBrandNameRankMonitorTrigger() {
  ScriptApp.getProjectTriggers().filter(function (trigger) {
    return trigger.getHandlerFunction() === KEA_BRAND_RANK_TRIGGER_HANDLER_;
  }).forEach(function (trigger) { ScriptApp.deleteTrigger(trigger); });
  ScriptApp.newTrigger(KEA_BRAND_RANK_TRIGGER_HANDLER_)
    .timeBased().atHour(6).nearMinute(0).everyDays(1).inTimezone(KEA_DEFAULTS.TIME_ZONE).create();
  const result = { status: 'installed', handler: KEA_BRAND_RANK_TRIGGER_HANDLER_,
    schedule: 'daily around 06:00 Asia/Tokyo', count: ScriptApp.getProjectTriggers().filter(function (trigger) {
      return trigger.getHandlerFunction() === KEA_BRAND_RANK_TRIGGER_HANDLER_;
    }).length };
  Logger.log(JSON.stringify(result));
  return result;
}
