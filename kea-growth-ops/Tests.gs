function runKeaGrowthUnitTests() {
  const results = [];
  test_('safeDivide zero denominator', function () {
    assertEqual_(safeDivide_(100, 0), 0);
  }, results);
  test_('brand SEO focus prioritizes published assortment with technical and TOP10 safeguards', function () {
    const now = new Date('2026-09-28T01:00:00Z');
    const counts = {Oblada:131,SEA:44,'77circa':12,"LEVI'S":8,mikomori:8,
      COEL:47,SINME:31,BATONER:23,'Agapantha Jewelry':4,'Button Works':2,Velnica:6};
    const positions = {Oblada:14.85,SEA:32.75,'Button Works':10.83,Velnica:24,
      COEL:3,SINME:8.08,BATONER:1,'Agapantha Jewelry':9};
    const ranks = KEA_BRAND_RANK_TARGET_BRANDS_.map(function (brand) {
      return {checkedAt:now,window:'last_28d',brand:brand,brandQuery:brand,
        collectionUrl:'https://example.test/' + encodeURIComponent(brand),
        collectionImpressions:positions[brand] ? 20 : 0,
        collectionPosition:positions[brand] || 0,productCount:counts[brand] || 1,gscRowsComplete:true};
    });
    const queries = ranks.reduce(function (rows, rank) {
      return rows.concat(['last_7d','previous_7d'].map(function (window) {
        return Object.assign({}, rank, {window:window,axis:'ブランド名単体',query:rank.brand,
          windowStart:'2026-09-19',windowEnd:'2026-09-25'});
      }));
    }, []);
    const tech = ranks.map(function (rank) {
      return Object.assign({}, rank, {indexed:true,canonicalMatches:true,
        indexingState:'INDEXING_ALLOWED',robotsTxtState:'ALLOWED',httpStatus:200});
    });
    const plan = buildBrandSeoWeeklyPlan_(ranks, queries, tech, [], now);
    const focus = plan.filter(function (row) { return row[27] === '集中'; });
    assertEqual_(focus.map(function (row) { return row[1]; }).sort().join('|'),
      ['Oblada','SEA','77circa',"LEVI'S",'mikomori'].sort().join('|'));
    assertEqual_(plan.filter(function (row) { return row[27] === '維持'; }).length, 4);
    tech.filter(function (row) { return row.brand === 'Button Works'; })[0].indexed = false;
    const technicalPlan = buildBrandSeoWeeklyPlan_(ranks, queries, tech, [], now);
    assertEqual_(technicalPlan.filter(function (row) { return row[1] === 'Button Works'; })[0][27], '集中');
  }, results);

  test_('brand rank alerts notify significant observed changes only', function () {
    const makeRows = function () {
      return KEA_BRAND_RANK_TARGET_BRANDS_.map(function (brand) {
        return {
          brand: brand, query: brand, collectionUrl: 'https://store.kea.co.jp/collections/' + brand,
          current7Rank: null, previous7Rank: null, current7Impressions: 0,
          previous7Impressions: 0, current7Ctr: 0, previous7Ctr: 0,
          current7Period: '2026-10-09〜2026-10-15', previous7Period: '2026-10-02〜2026-10-08',
          current28Rank: null, previous28Rank: null, current28Impressions: 0, previous28Impressions: 0,
          current28Period: '2026-09-18〜2026-10-15', previous28Period: '2026-08-21〜2026-09-17',
          currentStock: 5, previousStock: 5, techIssues: [], techSummary: '技術状態 PASS（HTTP 200・index登録済・canonical一致）',
        };
      });
    };
    const rows = makeRows();
    // 1. Initial / unobserved: no alerts
    assertEqual_(brandRankEvaluateAlerts_(rows).length, 0);
    rows.forEach(function (x) {
      x.current28Rank = 20; x.previous28Rank = 20;
      x.current28Impressions = 20; x.previous28Impressions = 20;
    });
    // 2. Minor move (< 5 positions, both outside TOP10): no alerts
    rows[0].current7Rank = 11.4; rows[0].previous7Rank = 16.3; // delta 4.9 < 5
    rows[0].current7Impressions = 25; rows[0].previous7Impressions = 25;
    assertEqual_(brandRankEvaluateAlerts_(rows).length, 0);
    // 3. Unrounded >= 5 position change (e.g. 16.04 -> 11.03, delta = 5.01 >= 5, even if rounded to 1 decimal 16.0 -> 11.0)
    rows[0].current7Rank = 11.03; rows[0].previous7Rank = 16.04;
    let alerts = brandRankEvaluateAlerts_(rows);
    assertEqual_(alerts.length, 1);
    assertEqual_(alerts[0].key, 'brandRank|' + rows[0].brand + '|MAJOR_UP');
    assertTrue_(alerts[0].cause.indexOf('（仮説）') >= 0);
    assertTrue_(alerts[0].evidence.indexOf('2026-10-02〜2026-10-08 → 2026-10-09〜2026-10-15') >= 0);
    assertTrue_(alerts[0].action.indexOf('次に確認するSEO項目') >= 0);
    // 4. Low sample (< 10 impressions) >= 5 move without TOP10 crossing: no alert
    rows[0].current7Impressions = 9;
    assertEqual_(brandRankEvaluateAlerts_(rows).length, 0);
    // 5. TOP10 enter (prev > 10, cur <= 10)
    rows[0].current7Rank = 9; rows[0].previous7Rank = 12;
    rows[0].current7Impressions = 15; rows[0].previous7Impressions = 15;
    rows[0].current28Rank = 9; rows[0].current28Impressions = 20;
    rows[0].previous28Rank = 12; rows[0].previous28Impressions = 20;
    alerts = brandRankEvaluateAlerts_(rows);
    assertTrue_(alerts.some(function (x) { return x.key === 'brandRank|' + rows[0].brand + '|TOP10_ENTER'; }));
    // 6. Missing observation in current7Rank: NOT treated as TOP10 exit
    rows[0].current7Rank = null; rows[0].previous7Rank = 8;
    assertEqual_(brandRankEvaluateAlerts_(rows).length, 0);
    // 7. Major drop (>= 5 positions) with stock change & CTR drop
    rows[0].current7Rank = 17; rows[0].previous7Rank = 11;
    rows[0].current7Impressions = 20; rows[0].previous7Impressions = 20;
    rows[0].previous7Ctr = 0.05; rows[0].current7Ctr = 0.01;
    rows[0].previousStock = 8; rows[0].currentStock = 4;
    alerts = brandRankEvaluateAlerts_(rows);
    assertTrue_(alerts.some(function (x) {
      return x.key === 'brandRank|' + rows[0].brand + '|MAJOR_DOWN' &&
        x.action.indexOf('公開商品一覧') >= 0 && x.action.indexOf('Title・Meta Description') >= 0;
    }));
    // 8. TOP10 exit (prev <= 10, cur > 10)
    rows[0].current7Rank = 10.06; rows[0].previous7Rank = 9.41;
    alerts = brandRankEvaluateAlerts_(rows);
    assertTrue_(alerts.some(function (x) { return x.key === 'brandRank|' + rows[0].brand + '|TOP10_EXIT'; }));
    // 9. Goal 8/16 boundary: 1-2 impression provisional TOP10 does not trigger definitive 達成, stays 判定保留
    for (let i = 1; i < 8; i++) {
      rows[i].current28Rank = 8; rows[i].current28Impressions = 1;
      rows[i].previous28Rank = 20; rows[i].previous28Impressions = 20;
    }
    alerts = brandRankEvaluateAlerts_(rows);
    assertTrue_(!alerts.some(function (x) { return x.key.indexOf('brandRank|GOAL|') === 0; }));
    // When all 8 have solid impressions (>= 3), goal crosses 未達 -> 達成
    for (let i = 1; i < 8; i++) {
      rows[i].current28Impressions = 20;
    }
    alerts = brandRankEvaluateAlerts_(rows);
    assertTrue_(alerts.some(function (x) { return x.key === 'brandRank|GOAL|達成'; }));
    // When unknown brands make it ambiguous (e.g. 5 TOP10, 5 >10, 6 unknown -> 5+6 >= 8 -> 判定保留), no 未達 alert
    for (let i = 5; i < 11; i++) {
      rows[i].current28Rank = null; rows[i].current28Impressions = 0;
    }
    for (let i = 1; i < 8; i++) {
      rows[i].previous28Rank = 8; rows[i].previous28Impressions = 20;
    }
    alerts = brandRankEvaluateAlerts_(rows);
    assertTrue_(!alerts.some(function (x) { return x.key === 'brandRank|GOAL|未達'; }));
  }, results);

  test_('canonical comparison ignores percent-encoding hex case', function () {
    const googleCanonical =
      'https://store.kea.co.jp/products/%E3%83%99%E3%83%AD%E3%82%A2%E3%82%AD%E3%83%A3%E3%83%9F%E3%82%BD%E3%83%BC%E3%83%AB';
    const shopifyCanonical =
      'https://store.kea.co.jp/products/%e3%83%99%e3%83%ad%e3%82%a2%e3%82%ad%e3%83%a3%e3%83%9f%e3%82%bd%e3%83%bc%e3%83%ab';
    assertEqual_(
      normalizeCanonicalUrlForComparison_(shopifyCanonical),
      googleCanonical,
    );
    assertEqual_(canonicalUrlsMatch_(googleCanonical, shopifyCanonical), true);
    assertEqual_(
      canonicalUrlsMatch_(googleCanonical, googleCanonical + '-different'),
      false,
    );
    assertEqual_(canonicalUrlsMatch_('', shopifyCanonical), null);
  }, results);
  test_('zero conversions make CPA unavailable', function () {
    const snapshot = buildGrowthSnapshot_(
      new Date('2026-07-30T00:00:00.000Z'),
      { available: false, reason: 'test' },
      { available: false, reason: 'test' },
      {
        available: true,
        summary: {
          cost: 60,
          roas: 0,
          cpa: 0,
          conversions: 0,
          ctr: 0.043,
          cpc: 60,
        },
      },
      { available: false, reason: 'test' },
      { available: false, reason: 'test' },
    );
    assertEqual_(snapshot.cpa, null);
    assertEqual_(yen_(snapshot.cpa), '—');
  }, results);
  test_('daily narrative defers catalog analysis to weekly report', function () {
    const facts = {
      snapshot: {
        missingSources: [],
        shopifySales: 0,
        shopifyOrders: 0,
        adCost: 60,
        roas: 0,
        cpa: null,
        conversions: 0,
        ctr: 0.043,
        cpc: 60,
        contributionProfit: -60,
      },
      popularProducts: [],
      unsoldProducts: [],
      catalogAvailable: false,
      recommendations: [],
    };
    const dailyReport = deterministicNarrative_('daily', facts);
    assertTrue_(
      dailyReport.indexOf('週次レポートで全商品カタログを確認') >= 0,
    );
    const weeklyReport = deterministicNarrative_(
      'weekly',
      Object.assign({}, facts, { catalogAvailable: true }),
    );
    assertTrue_(weeklyReport.indexOf('今回は該当商品なし') >= 0);
  }, results);
  test_('product SEO catches missing fields', function () {
    const audit = auditShopifyProductSeo_(
      {
        id: 'gid://shopify/Product/1',
        title: 'TEST',
        handle: 'test',
        vendor: '',
        descriptionHtml: '<p>short</p>',
        seo: {},
        variants: { nodes: [{ sku: '' }] },
        featuredMedia: null,
      },
      'https://store.kea.co.jp',
    );
    assertEqual_(audit.status, '要確認');
    assertTrue_(audit.issues.indexOf('ブランドなし') >= 0);
    assertTrue_(audit.issues.indexOf('SKU空欄') >= 0);
  }, results);
  test_('SKU parts are normalized without splitting product codes', function () {
    assertEqual_(normalizeSkuPart_(' Ｆｒｅｅ '), 'FREE');
    assertEqual_(normalizeSkuPart_('dark navy'), 'DARK-NAVY');
    assertEqual_(shopifyNumericGid_('gid://shopify/ProductVariant/123'), '123');
    assertEqual_(
      buildExpectedSku_('AB-123', 'one size', 'black'),
      'AB-123-ONE-SIZE-BLACK',
    );
    const productCode = productCodeIdentity_({
      productCode: { value: 'ａｂ １２３' },
    });
    assertEqual_(productCode.normalized, 'AB-123');
    assertEqual_(productCode.valid, true);
    assertTrue_(
      productCode.issues.indexOf('PRODUCT_CODE_NORMALIZATION') >= 0,
    );
  }, results);
  test_('CH0096S requires Chloé even when the product code is unique', function () {
    const auditOne = function (productCode, vendor) {
      return buildShopifySkuAudit_([
        {
          id: 'variant-' + productCode + '-' + vendor,
          title: 'Default Title',
          sku: normalizeSkuPart_(productCode) + '-FREE-ONECOLOR',
          selectedOptions: [{ name: 'Title', value: 'Default Title' }],
          product: {
            id: 'product-' + productCode + '-' + vendor,
            handle: 'test',
            vendor: vendor,
            title: 'TEST',
            status: 'ACTIVE',
            productCode: { value: productCode },
          },
        },
      ]);
    };
    const correct = auditOne('CH0096S', 'Chlo\u00e9');
    assertEqual_(correct.summary.expectedVendorMismatchCount, 0);
    const decomposed = auditOne('CH0096S', 'chloe\u0301');
    assertEqual_(decomposed.summary.expectedVendorMismatchCount, 0);
    const fullwidthCode = auditOne('\uff43\uff48\uff10\uff10\uff19\uff16\uff53', 'CHLO\u00c9');
    assertEqual_(fullwidthCode.summary.expectedVendorMismatchCount, 0);
    const accentMissing = auditOne('CH0096S', 'Chloe');
    assertEqual_(accentMissing.summary.expectedVendorMismatchCount, 1);
    assertTrue_(
      shopifySkuRecommendations_(accentMissing.summary).some(function (item) {
        return item.evidence.indexOf('CH0096S') >= 0 &&
          item.evidence.indexOf('Chlo\u00e9') >= 0;
      }),
    );
    assertTrue_(
      accentMissing.rows[0].issueCodes.indexOf(
        'PRODUCT_CODE_EXPECTED_VENDOR_MISMATCH',
      ) >= 0,
    );
    assertTrue_(
      accentMissing.rows[0].issueCodes.indexOf(
        'PRODUCT_CODE_BRAND_CONFLICT',
      ) < 0,
    );
    const unrelatedCode = auditOne('CH0096S-X', 'select');
    assertEqual_(unrelatedCode.summary.expectedVendorMismatchCount, 0);
  }, results);
  test_('missing size and color options use explicit fallback values', function () {
    const options = resolveSkuSelectedOptions_([
      { name: 'Title', value: 'Default Title' },
    ]);
    assertEqual_(options.size, 'FREE');
    assertEqual_(options.color, 'ONECOLOR');
    assertEqual_(options.valid, true);
    assertEqual_(
      buildExpectedSku_('2059242', options.size, options.color),
      '2059242-FREE-ONECOLOR',
    );
  }, results);
  test_('SKU option order follows names rather than Shopify position', function () {
    const options = resolveSkuSelectedOptions_([
      { name: 'Color', value: 'Black' },
      { name: 'Size Detail', value: 'One Size' },
    ]);
    assertEqual_(options.size, 'ONE-SIZE');
    assertEqual_(options.color, 'BLACK');
    assertEqual_(options.valid, true);
  }, results);
  test_('blank option values are errors and not fallback values', function () {
    const options = resolveSkuSelectedOptions_([
      { name: 'Size', value: '' },
      { name: 'Color', value: 'Black' },
    ]);
    assertEqual_(options.size, '');
    assertEqual_(options.color, 'BLACK');
    assertEqual_(options.valid, false);
    assertTrue_(
      options.issues.indexOf('SIZE_OPTION_VALUE_MISSING') >= 0,
    );
  }, results);
  test_('full SKU audit separates identity and finds all issue types', function () {
    const product = function (id, code, status) {
      return {
        id: 'gid://shopify/Product/' + id,
        handle: 'product-' + id,
        vendor: 'TEST',
        title: 'PRODUCT ' + id,
        status: status,
        productCode: code === null ? null : { value: code },
      };
    };
    const audit = buildShopifySkuAudit_(
      [
        {
          id: 'v1',
          title: 'M / BLACK',
          sku: '2059242-M-BLACK',
          selectedOptions: [
            { name: 'Size', value: 'M' },
            { name: 'Color', value: 'Black' },
          ],
          product: product('1', '2059242', 'ACTIVE'),
        },
        {
          id: 'v2',
          title: 'M / BLACK duplicate',
          sku: '2059242-M-BLACK',
          selectedOptions: [
            { name: 'Color', value: 'BLACK' },
            { name: 'Size', value: 'M' },
          ],
          product: product('1', '2059242', 'ACTIVE'),
        },
        {
          id: 'v3',
          title: 'FREE / BLACK',
          sku: 'ch0096s-FREE-BLACK',
          selectedOptions: [
            { name: 'Size', value: 'FREE' },
            { name: 'Color', value: 'BLACK' },
          ],
          product: product('2', 'CH0096S', 'DRAFT'),
        },
        {
          id: 'v4',
          title: 'Default Title',
          sku: '',
          selectedOptions: [{ name: 'Title', value: 'Default Title' }],
          product: product('3', null, 'ARCHIVED'),
        },
        {
          id: 'v5',
          title: 'Default Title',
          sku: 'PRODUCT-8325-FREE-ONECOLOR',
          selectedOptions: [{ name: 'Title', value: 'Default Title' }],
          product: product('4', 'product-8325', 'ACTIVE'),
        },
        {
          id: 'v6',
          title: 'COTTON',
          sku: 'A-100-FREE-ONECOLOR',
          selectedOptions: [{ name: 'Material', value: 'Cotton' }],
          product: product('5', 'A-100', 'DRAFT'),
        },
        {
          id: 'v7',
          title: 'Default Title',
          sku: 'UN-1-FREE-ONECOLOR',
          selectedOptions: [{ name: 'Title', value: 'Default Title' }],
          product: product('6', 'UN-1', 'UNLISTED'),
        },
      ],
      '2026-08-02T12:00:00+09:00',
    );
    assertEqual_(audit.summary.productCount, 6);
    assertEqual_(audit.summary.variantCount, 7);
    assertEqual_(audit.summary.activeProductCount, 2);
    assertEqual_(audit.summary.draftProductCount, 2);
    assertEqual_(audit.summary.archivedProductCount, 1);
    assertEqual_(audit.summary.unlistedProductCount, 1);
    assertEqual_(audit.summary.skuBlankCount, 1);
    assertEqual_(audit.summary.skuFormatCount, 1);
    assertEqual_(audit.summary.duplicateSkuCount, 1);
    assertEqual_(audit.summary.productCodeMissingCount, 1);
    assertTrue_(audit.summary.optionIssueCount >= 1);
    const lowercase = audit.rows.filter(function (row) {
      return row.variantId === 'v3';
    })[0];
    assertEqual_(lowercase.productCode, 'CH0096S');
    assertEqual_(lowercase.size, 'FREE');
    assertEqual_(lowercase.color, 'BLACK');
    assertEqual_(lowercase.expectedSku, 'CH0096S-FREE-BLACK');
    assertTrue_(lowercase.issueCodes.indexOf('SKU_FORMAT') >= 0);
    assertTrue_(
      audit.rows[0].issueCodes.indexOf('OPTION_COMBINATION_DUPLICATE') >= 0,
    );
    assertTrue_(
      audit.rows[4].issueCodes.indexOf('PRODUCT_CODE_INTERNAL') >= 0,
    );
    assertTrue_(
      audit.rows[5].issueCodes.indexOf('UNSUPPORTED_OPTION') >= 0,
    );
  }, results);
  test_('SKU audit classifies product, option, and cross-product duplicates', function () {
    const product = function (id, code, vendor) {
      return {
        id: 'product-' + id,
        handle: 'test-' + id,
        vendor: vendor,
        title: 'TEST ' + id,
        status: 'ACTIVE',
        productCode: code === null ? null : { value: code },
      };
    };
    const optionPair = function (size, color) {
      return [
        { name: 'Size', value: size },
        { name: 'Color', value: color },
      ];
    };
    const audit = buildShopifySkuAudit_([
      {
        id: 'missing-1',
        sku: 'TEMP-1-M-BLACK',
        selectedOptions: optionPair('M', 'BLACK'),
        product: product('missing', null, 'SELECT'),
      },
      {
        id: 'missing-2',
        sku: 'TEMP-2-M-BLACK',
        selectedOptions: optionPair('M', 'BLACK'),
        product: product('missing', null, 'SELECT'),
      },
      {
        id: 'cross-1',
        sku: 'SHARED-SKU-FREE',
        selectedOptions: optionPair('S', 'BLACK'),
        product: product('a', 'SAME-CODE', 'BRAND-A'),
      },
      {
        id: 'cross-2',
        sku: 'SHARED-SKU-FREE',
        selectedOptions: optionPair('M', 'WHITE'),
        product: product('b', 'SAME-CODE', 'BRAND-B'),
      },
    ]);
    assertTrue_(
      audit.rows[0].issueCodes.indexOf('OPTION_COMBINATION_DUPLICATE') >= 0,
    );
    assertTrue_(
      audit.rows[1].issueCodes.indexOf('OPTION_COMBINATION_DUPLICATE') >= 0,
    );
    assertTrue_(
      audit.rows[2].issueCodes.indexOf('CROSS_PRODUCT_SKU_DUPLICATE') >= 0,
    );
    assertTrue_(
      audit.rows[3].issueCodes.indexOf('PRODUCT_CODE_DUPLICATE') >= 0,
    );
    assertTrue_(
      audit.rows[3].issueCodes.indexOf('PRODUCT_CODE_BRAND_CONFLICT') >= 0,
    );
    assertEqual_(audit.summary.duplicateSkuCount, 1);
    assertEqual_(audit.summary.duplicateProductCodeCount, 1);
    assertEqual_(audit.summary.productCodeBrandConflictCount, 2);
  }, results);
  test_('missing product codes do not hide duplicate size-color options', function () {
    const product = {
      id: 'product-missing-code',
      handle: 'missing-code',
      vendor: 'SELECT',
      title: 'MISSING CODE',
      status: 'DRAFT',
      productCode: null,
    };
    const selectedOptions = [
      { name: 'Size', value: 'M' },
      { name: 'Color', value: 'BLACK' },
    ];
    const audit = buildShopifySkuAudit_([
      {
        id: 'missing-code-1',
        sku: 'TEMP-1-M-BLACK',
        selectedOptions: selectedOptions,
        product: product,
      },
      {
        id: 'missing-code-2',
        sku: 'TEMP-2-M-BLACK',
        selectedOptions: selectedOptions,
        product: product,
      },
    ]);
    audit.rows.forEach(function (row) {
      assertTrue_(row.issueCodes.indexOf('PRODUCT_CODE_MISSING') >= 0);
      assertTrue_(
        row.issueCodes.indexOf('OPTION_COMBINATION_DUPLICATE') >= 0,
      );
    });
  }, results);
  test_('same current SKU on different products is explicitly cross-product', function () {
    const variant = function (id, productId, code) {
      return {
        id: id,
        sku: 'SAME-CURRENT-SKU',
        selectedOptions: [{ name: 'Title', value: 'Default Title' }],
        product: {
          id: productId,
          handle: productId,
          vendor: 'TEST',
          title: productId,
          status: 'ACTIVE',
          productCode: { value: code },
        },
      };
    };
    const audit = buildShopifySkuAudit_([
      variant('cross-current-1', 'product-a', 'CODE-A'),
      variant('cross-current-2', 'product-b', 'CODE-B'),
    ]);
    audit.rows.forEach(function (row) {
      assertTrue_(row.issueCodes.indexOf('SKU_DUPLICATE') >= 0);
      assertTrue_(
        row.issueCodes.indexOf('CROSS_PRODUCT_SKU_DUPLICATE') >= 0,
      );
    });
  }, results);
  test_('duplicate product codes are found even when expected SKUs differ', function () {
    const variant = function (id, productId, vendor, size, color) {
      return {
        id: id,
        sku: 'SHARED-CODE-' + size + '-' + color,
        selectedOptions: [
          { name: 'Size', value: size },
          { name: 'Color', value: color },
        ],
        product: {
          id: productId,
          handle: productId,
          vendor: vendor,
          title: productId,
          status: 'ACTIVE',
          productCode: { value: 'SHARED-CODE' },
        },
      };
    };
    const audit = buildShopifySkuAudit_([
      variant('duplicate-code-1', 'product-a', 'BRAND-A', 'S', 'BLACK'),
      variant('duplicate-code-2', 'product-b', 'BRAND-B', 'M', 'WHITE'),
    ]);
    assertEqual_(audit.summary.duplicateSkuCount, 0);
    assertEqual_(audit.summary.duplicateProductCodeCount, 1);
    audit.rows.forEach(function (row) {
      assertTrue_(row.issueCodes.indexOf('PRODUCT_CODE_DUPLICATE') >= 0);
      assertTrue_(
        row.issueCodes.indexOf('PRODUCT_CODE_BRAND_CONFLICT') >= 0,
      );
    });
  }, results);
  test_('invalid product codes are still checked for cross-product reuse', function () {
    const variant = function (id, productId) {
      return {
        id: id,
        sku: 'TEMP-' + id + '-FREE',
        selectedOptions: [{ name: 'Title', value: 'Default Title' }],
        product: {
          id: productId,
          handle: productId,
          vendor: 'TEST',
          title: productId,
          status: 'ARCHIVED',
          productCode: { value: 'INVALID/CODE' },
        },
      };
    };
    const audit = buildShopifySkuAudit_([
      variant('invalid-code-1', 'invalid-product-a'),
      variant('invalid-code-2', 'invalid-product-b'),
    ]);
    assertEqual_(audit.summary.duplicateProductCodeCount, 1);
    audit.rows.forEach(function (row) {
      assertTrue_(row.issueCodes.indexOf('PRODUCT_CODE_INVALID') >= 0);
      assertTrue_(row.issueCodes.indexOf('PRODUCT_CODE_DUPLICATE') >= 0);
    });
  }, results);
  test_('Shopify GraphQL throttling is retried before audit failure', function () {
    const originalGraphql = shopifyGraphql_;
    const originalSleep = shopifySkuThrottleSleep_;
    let calls = 0;
    let sleeps = 0;
    try {
      shopifyGraphql_ = function () {
        calls += 1;
        if (calls < 3) throw new Error('THROTTLED');
        return { productVariants: { nodes: [] } };
      };
      shopifySkuThrottleSleep_ = function () {
        sleeps += 1;
      };
      const page = collectShopifySkuCatalogPage_({}, 'query', {});
      assertTrue_(!!page.productVariants);
      assertEqual_(calls, 3);
      assertEqual_(sleeps, 2);
    } finally {
      shopifyGraphql_ = originalGraphql;
      shopifySkuThrottleSleep_ = originalSleep;
    }
  }, results);
  test_('SKU audit checkpoint validates identity, age, and deadlines', function () {
    const now = Date.parse('2026-08-02T03:00:00.000Z');
    const identity = {
      storeDomain: 'example.myshopify.com',
      apiVersion: '2026-07',
      queryVersion: KEA_SHOPIFY_SKU_QUERY_VERSION,
      checkpointSheetId: '123',
    };
    const state = {
      version: KEA_SHOPIFY_SKU_CHECKPOINT_VERSION,
      storeDomain: identity.storeDomain,
      apiVersion: identity.apiVersion,
      queryVersion: identity.queryVersion,
      checkpointSheetId: identity.checkpointSheetId,
      startedAt: new Date(now - 60000).toISOString(),
      runCount: 1,
      totalVariants: 0,
      partitionVariantCount: 0,
      upperVariantId: '',
      lastVariantId: '',
      after: null,
      idQuery: null,
      complete: false,
    };
    assertEqual_(shopifySkuCheckpointCompatible_(state, identity, now), true);
    assertEqual_(
      shopifySkuCheckpointCompatible_(
        Object.assign({}, state, { storeDomain: 'other.myshopify.com' }),
        identity,
        now,
      ),
      false,
    );
    assertEqual_(
      shopifySkuCheckpointCompatible_(
        Object.assign({}, state, { apiVersion: '2025-10' }),
        identity,
        now,
      ),
      false,
    );
    assertEqual_(
      shopifySkuCheckpointCompatible_(
        Object.assign({}, state, {
          startedAt: new Date(
            now - KEA_SHOPIFY_SKU_CHECKPOINT_TTL_MS - 1,
          ).toISOString(),
        }),
        identity,
        now,
      ),
      false,
    );
    assertEqual_(shopifySkuDeadlineReached_(100000, 15000, 84999), false);
    assertEqual_(shopifySkuDeadlineReached_(100000, 15000, 85000), true);
    assertTrue_(shopifySkuPublishReserveMs_(25001) >= 198000);
    assertEqual_(
      shopifySkuIdRangeQuery_('123', '999'),
      'id:>123 AND id:<=999',
    );
    assertEqual_(
      shopifySkuNumericIdCompare_(
        '9007199254740993',
        '9007199254740992',
      ),
      1,
    );
    assertEqual_(
      validateShopifySkuCatalogPageIds_(
        { lastVariantId: '100', upperVariantId: '300' },
        [
          { id: 'gid://shopify/ProductVariant/101' },
          { id: 'gid://shopify/ProductVariant/250' },
        ],
      ),
      '250',
    );
    let duplicateRejected = false;
    try {
      validateShopifySkuCatalogPageIds_(
        { lastVariantId: '100', upperVariantId: '300' },
        [
          { id: 'gid://shopify/ProductVariant/101' },
          { id: 'gid://shopify/ProductVariant/101' },
        ],
      );
    } catch (error) {
      duplicateRejected = true;
    }
    assertEqual_(duplicateRejected, true);
  }, results);
  test_('SKU audit in-progress checkpoints do not publish partial results', function () {
    const originalCollector = collectShopifySkuCatalog_;
    const originalWriter = writeShopifySkuAudit_;
    let writes = 0;
    try {
      collectShopifySkuCatalog_ = function () {
        return {
          available: true,
          inProgress: true,
          collectionComplete: false,
          checkpointStartedAt: '2026-08-02T12:00:00+09:00',
          checkpointUpdatedAt: '2026-08-02T12:01:00+09:00',
          checkpointRunCount: 2,
          variantsCollected: 1234,
        };
      };
      writeShopifySkuAudit_ = function () {
        writes += 1;
      };
      const collecting = runShopifySkuAuditCore_(
        {},
        Date.now() + KEA_GAS_SAFE_EXECUTION_MS,
      );
      assertEqual_(collecting.inProgress, true);
      assertEqual_(collecting.state, null);
      assertEqual_(collecting.checkpoint.variantsCollected, 1234);
      assertEqual_(collecting.recommendations.length, 0);
      assertEqual_(writes, 0);

      collectShopifySkuCatalog_ = function () {
        return {
          available: true,
          inProgress: false,
          collectionComplete: true,
          checkpointStartedAt: '2026-08-02T12:00:00+09:00',
          checkpointUpdatedAt: '2026-08-02T12:02:00+09:00',
          checkpointRunCount: 3,
          variantsCollected: 1234,
          variants: [],
        };
      };
      const waitingToBuild = runShopifySkuAuditCore_({}, Date.now());
      assertEqual_(waitingToBuild.inProgress, true);
      assertEqual_(waitingToBuild.checkpoint.collectionComplete, true);
      assertEqual_(writes, 0);
    } finally {
      collectShopifySkuCatalog_ = originalCollector;
      writeShopifySkuAudit_ = originalWriter;
    }
  }, results);
  test_('SKU audit sheet escapes formula-like Shopify text', function () {
    assertEqual_(shopifySkuSheetCell_('=IMPORTXML("x")'), "'=IMPORTXML(\"x\")");
    assertEqual_(shopifySkuSheetCell_('2059242-M-BLACK'), '2059242-M-BLACK');
  }, results);
  test_('zero-conversion spend produces highest-priority action', function () {
    const snapshot = {
      missingSources: [],
    };
    const recommendations = buildDailyRecommendations_(snapshot, {
      ads: {
        available: true,
        summary: { cost: 1200, conversions: 0 },
        campaigns: [
          {
            name: '一般検索',
            cost: 1200,
            conversions: 0,
            clicks: 40,
          },
        ],
      },
      merchant: { available: true, summary: { disapproved: 0 } },
      gsc: { available: true, rows: [] },
    });
    assertTrue_(
      recommendations.some(function (item) {
        return item.category === '広告計測' && item.priority === '最優先';
      }),
    );
    assertTrue_(
      recommendations.some(function (item) {
        return item.category === '広告停止候補';
      }),
    );
  }, results);
  test_('recommendations are approval-only', function () {
    const item = recommendation_(
      'weekly',
      '予算変更候補',
      '低',
      'Campaign',
      'ROAS 5.00',
      '小幅増額を確認',
    );
    assertEqual_(item.approvalStatus, '承認待ち');
  }, results);
  test_('Google Ads window maps Japan day to account hours', function () {
    const window = googleAdsReportWindow_(
      new Date('2026-07-29T15:00:00.000Z'),
      new Date('2026-07-30T15:00:00.000Z'),
      'America/Los_Angeles',
    );
    assertEqual_(window.queryStartDate, '2026-07-29');
    assertEqual_(window.queryEndDate, '2026-07-30');
    assertEqual_(window.startSlot, '2026-07-29T08');
    assertEqual_(window.endSlot, '2026-07-30T08');
  }, results);
  test_('Google Ads rows keep only Japan report window', function () {
    const window = {
      startSlot: '2026-07-29T08',
      endSlot: '2026-07-30T08',
    };
    const row = function (date, hour, costMicros, clicks) {
      return {
        segments: { date: date, hour: hour },
        campaign: {
          id: '1',
          name: 'TEST',
          status: 'ENABLED',
          advertisingChannelType: 'SEARCH',
        },
        metrics: {
          impressions: '10',
          clicks: String(clicks),
          costMicros: String(costMicros),
          conversions: '0',
          conversionsValue: '0',
        },
      };
    };
    const campaigns = aggregateGoogleAdsCampaignRows_(
      [
        row('2026-07-29', 7, 99000000, 99),
        row('2026-07-29', 8, 1000000, 2),
        row('2026-07-30', 7, 2000000, 1),
        row('2026-07-30', 8, 99000000, 99),
      ],
      window,
    );
    assertEqual_(campaigns.length, 1);
    assertEqual_(campaigns[0].impressions, 20);
    assertEqual_(campaigns[0].clicks, 3);
    assertEqual_(campaigns[0].cost, 3);
  }, results);
  test_('Merchant unregistered 401 is recognized', function () {
    assertTrue_(
      merchantGcpRegistrationMissing_(
        new Error(
          'Merchant lookup failed (401): UNAUTHENTICATED: ' +
            'GCP project is not registered with the merchant account',
        ),
      ),
    );
  }, results);
  test_('only explicit true forces a report rerun', function () {
    assertEqual_(explicitForceRequested_(true), true);
    assertEqual_(explicitForceRequested_(false), false);
    assertEqual_(explicitForceRequested_(undefined), false);
    assertEqual_(
      explicitForceRequested_({ triggerUid: 'time-driven-trigger' }),
      false,
    );
  }, results);
  test_('Merchant product increase is detected', function () {
    const events = merchantChangeEvents_(
      {
        totalProducts: 12,
        approved: 0,
        pending: 0,
        disapproved: 7,
        limited: 0,
      },
      {
        totalProducts: 7,
        approved: 0,
        pending: 0,
        disapproved: 7,
        limited: 0,
      },
    );
    assertTrue_(events.some(function (event) {
      return event.indexOf('商品総数 7→12') >= 0;
    }));
  }, results);
  test_('Merchant approval change is detected', function () {
    const events = merchantChangeEvents_(
      {
        totalProducts: 7,
        approved: 3,
        pending: 0,
        disapproved: 4,
        limited: 0,
      },
      {
        totalProducts: 7,
        approved: 0,
        pending: 0,
        disapproved: 7,
        limited: 0,
      },
    );
    assertTrue_(events.some(function (event) {
      return event.indexOf('承認 0→3') >= 0;
    }));
  }, results);
  test_('same Merchant state is not notified again', function () {
    const newItems = healthNewAlertItems_(
      [{ key: 'MERCHANT|same', text: 'same' }],
      ['MERCHANT|same'],
    );
    assertEqual_(newItems.length, 0);
  }, results);
  test_('Merchant account issue URL uses the current query schema', function () {
    const url = merchantAccountIssuesUrl_('12345', 'next/token');
    assertTrue_(url.indexOf('/accounts/12345/issues?') >= 0);
    assertTrue_(url.indexOf('language_code=ja-JP') >= 0);
    assertTrue_(url.indexOf('time_zone=Asia%2FTokyo') >= 0);
    assertTrue_(url.indexOf('page_size=100') >= 0);
    assertTrue_(url.indexOf('page_token=next%2Ftoken') >= 0);
    assertEqual_(url.indexOf('time_zone.id='), -1);
  }, results);
  test_('PENDING_PROCESSING is not an immediate action', function () {
    assertEqual_(
      merchantIssueNeedsAction_({ resolution: 'PENDING_PROCESSING' }),
      false,
    );
  }, results);
  test_('MERCHANT_ACTION is queued for approval', function () {
    assertEqual_(
      merchantIssueNeedsAction_({ resolution: 'MERCHANT_ACTION' }),
      true,
    );
  }, results);
  test_('sitemap errors create a recommendation', function () {
    const items = seoRecommendationsFromAudit_({
      queryRows: [],
      pageRows: [],
      clickChangePct: null,
      sitemap: { errors: 2, warnings: 0 },
      majorUrls: [],
      oldUrls: [],
      oldHttp: [],
    });
    assertTrue_(items.some(function (item) {
      return item.category === 'sitemap';
    }));
  }, results);
  test_('old EC URL is detected', function () {
    assertEqual_(
      isOldKeaUrl_('https://www.kea.co.jp/store/products/list.php'),
      true,
    );
    assertEqual_(isOldKeaUrl_('https://store.kea.co.jp/collections/all'), false);
  }, results);
  test_('low CTR candidate requires meaningful search data', function () {
    assertEqual_(
      seoCtrCandidate_({ impressions: 30, ctr: 0.019, position: 12 }),
      false,
    );
    assertEqual_(
      seoCtrCandidate_({ impressions: 100, ctr: 0.019, position: 12 }),
      true,
    );
    assertEqual_(
      seoCtrCandidate_({ impressions: 100, ctr: 0.02, position: 12 }),
      false,
    );
    assertEqual_(
      seoCtrCandidate_({ impressions: 100, ctr: 0.019, position: 21 }),
      false,
    );
  }, results);
  test_('brand SEO uses only verified existing collection handles', function () {
    assertEqual_(brandSeoSuggestedHandle_('Agapantha Jewelry'), 'agapantha');
    assertEqual_(brandSeoSuggestedHandle_('Button Works'), 'buttonworks');
    assertEqual_(brandSeoSuggestedHandle_('kit・sch'), 'kitsch');
    assertEqual_(brandSeoSuggestedHandle_("LEVI'S"), 'levis');
    assertEqual_(brandSeoSuggestedHandle_('select'), 'select');

    const agapantha = brandSeoConfiguration_(
      {
        vendor: 'Agapantha Jewelry',
        productCount: 4,
        productHandles: ['sample'],
      },
      [{
        id: 'collection-agapantha',
        handle: 'agapantha',
        descriptionHtml: '<p>AGAPANTHA</p>',
        seo: { title: 'AGAPANTHA', description: 'AGAPANTHA collection' },
        ruleSet: {
          rules: [{ column: 'VENDOR', relation: 'EQUALS', condition: 'AGAPANTHA' }],
        },
      }],
    );
    assertEqual_(agapantha.collection.handle, 'agapantha');
    assertTrue_(agapantha.issues.indexOf('Vendor条件未確認') >= 0);
    assertTrue_(agapantha.issues.indexOf('ブランドCollectionなし') < 0);
    assertTrue_(agapantha.issues.indexOf('handle要確認') < 0);

    const buttonWorks = brandSeoConfiguration_(
      {
        vendor: 'Button Works',
        productCount: 2,
        productHandles: ['sample'],
      },
      [{
        id: 'collection-buttonworks',
        handle: 'buttonworks',
        descriptionHtml: '<p>Button Works</p>',
        seo: { title: 'Button Works', description: 'Button Works collection' },
        ruleSet: {
          rules: [{ column: 'VENDOR', relation: 'EQUALS', condition: 'Button Works' }],
        },
      }],
    );
    assertEqual_(buttonWorks.issues.length, 0);
  }, results);
  test_('brand SEO excludes legacy mixed-vendor buckets', function () {
    const rows = brandSeoActiveVendorRows_([
      {
        vendor: 'import',
        status: 'ACTIVE',
        publishedAt: '2026-09-03T00:00:00Z',
        onlineStoreUrl: 'https://store.kea.co.jp/products/import-sample',
        handle: 'import-sample',
      },
      {
        vendor: 'select',
        status: 'ACTIVE',
        publishedAt: '2026-09-03T00:00:00Z',
        onlineStoreUrl: 'https://store.kea.co.jp/products/select-sample',
        handle: 'select-sample',
      },
      {
        vendor: 'Oblada',
        status: 'ACTIVE',
        publishedAt: '2026-09-03T00:00:00Z',
        onlineStoreUrl: 'https://store.kea.co.jp/products/oblada-sample',
        handle: 'oblada-sample',
      },
    ]);
    assertEqual_(rows.length, 1);
    assertEqual_(rows[0].vendor, 'Oblada');
  }, results);
  test_('GBP without location ID is not connected', function () {
    const state = meoConnectionState_('', true, '');
    assertEqual_(state.available, false);
    assertEqual_(state.status, 'needs_setup');
  }, results);
  test_('GBP website difference does not flag confirmed name or address', function () {
    const comparison = compareGbpLocation_({
      title: 'セレクトショップ Kea.',
      storefrontAddress: {
        administrativeArea: '愛知県',
        locality: '名古屋市中区',
        addressLines: ['大須３丁目２−１OS ビル1階'],
      },
      phoneNumbers: { primaryPhone: '052-242-0700' },
      websiteUri: 'https://wrong.example/',
      regularHours: {
        periods: [
          { openDay: 'SUNDAY', openTime: { hours: 11 }, closeTime: { hours: 20 } },
          { openDay: 'MONDAY', openTime: { hours: 11 }, closeTime: { hours: 20 } },
          { openDay: 'THURSDAY', openTime: { hours: 11 }, closeTime: { hours: 20 } },
          { openDay: 'FRIDAY', openTime: { hours: 11 }, closeTime: { hours: 20 } },
          { openDay: 'SATURDAY', openTime: { hours: 11 }, closeTime: { hours: 20 } },
        ],
      },
    });
    assertEqual_(comparison.businessInfoMatches, true);
    assertEqual_(comparison.websiteMatches, false);
    assertEqual_(comparison.differences.length, 1);
    assertTrue_(comparison.differences.some(function (item) {
      return item.field === 'Webサイト';
    }));
  }, results);
  test_('unanswered GBP review is detected', function () {
    const reviews = unansweredGbpReviews_([
      { reviewId: 'new' },
      { reviewId: 'done', reviewReply: { comment: 'thanks' } },
    ]);
    assertEqual_(reviews.length, 1);
    assertEqual_(reviews[0].reviewId, 'new');
  }, results);
  test_('Google My Business review service 403 stays non-blocking', function () {
    const outcome = meoConnectionOutcome_(
      { available: true, value: {}, error: '' },
      { available: true, value: { hasVoiceOfMerchant: true }, error: '' },
      {
        available: false,
        value: { reviews: [] },
        error: 'GBP口コミ: Google My Business API has not been used in project 119772560648 before or it is disabled. HTTP 403',
      },
    );
    assertEqual_(outcome.status, 'connected');
    assertEqual_(outcome.reviewStatus, 'unavailable/pending');
  }, results);
  test_('GBP Performance daily metrics are aggregated', function () {
    const summary = gbpPerformanceSummary_({
      multiDailyMetricTimeSeries: [
        {
          dailyMetricTimeSeries: [
            {
              dailyMetric: 'BUSINESS_IMPRESSIONS_MOBILE_SEARCH',
              timeSeries: { datedValues: [{ value: '10' }, { value: '20' }] },
            },
            {
              dailyMetric: 'WEBSITE_CLICKS',
              timeSeries: { datedValues: [{ value: '3' }] },
            },
          ],
        },
      ],
    });
    assertEqual_(summary.businessImpressions, 30);
    assertEqual_(summary.websiteClicks, 3);
    assertEqual_(summary.callClicks, 0);
  }, results);
  test_('verification or unknown review failures remain visible', function () {
    const verificationFailure = meoConnectionOutcome_(
      { available: true, value: {}, error: '' },
      { available: false, value: null, error: 'GBP確認状態: HTTP 403' },
      {
        available: false,
        value: { reviews: [] },
        error: 'GBP口コミ: mybusiness.googleapis.com SERVICE_DISABLED 403',
      },
    );
    assertEqual_(verificationFailure.status, 'partial');
    const unknownReviewFailure = meoConnectionOutcome_(
      { available: true, value: {}, error: '' },
      { available: true, value: { hasVoiceOfMerchant: true }, error: '' },
      {
        available: false,
        value: { reviews: [] },
        error: 'GBP口コミ: HTTP 500',
      },
    );
    assertEqual_(unknownReviewFailure.status, 'partial');
    assertEqual_(unknownReviewFailure.reviewStatus, 'unavailable');
    const performanceFailure = meoConnectionOutcome_(
      { available: true, value: {}, error: '' },
      { available: true, value: { hasVoiceOfMerchant: true }, error: '' },
      { available: true, value: { reviews: [] }, error: '' },
      {
        available: false,
        value: { metrics: {} },
        error: 'GBP Performance: HTTP 403',
      },
    );
    assertEqual_(performanceFailure.status, 'partial');
  }, results);
  test_('Merchant 603 to 602 with matching approved decrease is no action', function () {
    const assessment = merchantChangeAssessment_(
      {
        totalProducts: 602,
        approved: 576,
        pending: 0,
        disapproved: 26,
        limited: 0,
      },
      {
        totalProducts: 603,
        approved: 577,
        pending: 0,
        disapproved: 26,
        limited: 0,
      },
    );
    assertEqual_(assessment.level, '対応不要');
    assertEqual_(assessment.key, 'normal-feed-removal');
  }, results);
  test_('Merchant disapproval increase is action required', function () {
    const assessment = merchantChangeAssessment_(
      {
        totalProducts: 603,
        approved: 576,
        pending: 0,
        disapproved: 27,
        limited: 0,
      },
      {
        totalProducts: 603,
        approved: 577,
        pending: 0,
        disapproved: 26,
        limited: 0,
      },
    );
    assertEqual_(assessment.level, '要対応');
    assertEqual_(assessment.key, 'disapproved-increase');
  }, results);
  test_('Merchant issues are grouped by actual cause', function () {
    const groups = merchantIssueGroups_([
      {
        id: 'p1', offerId: 'SKU-1', title: '商品1', status: 'NOT_ELIGIBLE_OR_DISAPPROVED',
        itemIssues: [
          { code: 'price_mismatch', canonicalAttribute: 'price', severity: 'DISAPPROVED', resolution: 'MERCHANT_ACTION' },
          { code: 'missing_gtin', canonicalAttribute: 'gtin', severity: 'DISAPPROVED', resolution: 'MERCHANT_ACTION' },
        ],
      },
      {
        id: 'p2', offerId: 'SKU-2', title: '商品2', status: 'NOT_ELIGIBLE_OR_DISAPPROVED',
        itemIssues: [
          { code: 'image_link_broken', canonicalAttribute: 'image_link', severity: 'DISAPPROVED', resolution: 'MERCHANT_ACTION' },
          { code: 'availability_mismatch', canonicalAttribute: 'availability', severity: 'DISAPPROVED', resolution: 'MERCHANT_ACTION' },
        ],
      },
    ]);
    assertEqual_(groups.length, 4);
    assertTrue_(groups.some(function (group) { return group.key === 'price'; }));
    assertTrue_(groups.some(function (group) { return group.key === 'inventory'; }));
    assertTrue_(groups.some(function (group) { return group.key === 'image'; }));
    assertTrue_(groups.some(function (group) { return group.key === 'gtin'; }));
  }, results);
  test_('SEO spam and low impressions are excluded', function () {
    const rows = [
      {
        query: 'situshokix781jp96x.site-🔵',
        page: 'https://store.kea.co.jp/products/test',
        clicks: 0, impressions: 310, ctr: 0, position: 8,
      },
      {
        query: 'レディース ジャケット 通販',
        page: 'https://store.kea.co.jp/products/test',
        clicks: 0, impressions: 31, ctr: 0, position: 8,
      },
    ];
    assertEqual_(seoPriorityCandidates_(rows).length, 0);
  }, results);
  test_('SEO candidates require commercial intent and dedupe by page', function () {
    const rows = [
      {
        query: 'レディース ジャケット 通販',
        page: 'https://store.kea.co.jp/products/test',
        clicks: 1, impressions: 240, ctr: 0.004, position: 7,
      },
      {
        query: 'ジャケット サイズ',
        page: 'https://store.kea.co.jp/products/test',
        clicks: 1, impressions: 160, ctr: 0.006, position: 9,
      },
    ];
    const candidates = seoPriorityCandidates_(rows);
    assertEqual_(candidates.length, 1);
    assertEqual_(candidates[0].priority, '高');
    assertTrue_(candidates[0].evidence.indexOf('商業意図') >= 0);
    assertTrue_(candidates[0].evidence.indexOf('対象ページ') >= 0);
  }, results);
  test_('successful zero and failed collection stay distinct', function () {
    const emptyShopify = {
      available: true,
      orders: [],
      products: [],
      summary: emptyShopifySummary_(),
      collection: {
        status: 'success', fetchedAt: '2026-09-18T07:00:00+09:00',
        apiResponse: 'HTTP成功 / 注文 0件', failureStreak: 0, previous: null,
      },
    };
    const emptyAds = {
      available: true,
      campaigns: [],
      searchTerms: [],
      summary: emptyAdsSummary_(),
      collection: {
        status: 'success', fetchedAt: '2026-09-18T07:00:00+09:00',
        apiResponse: 'HTTP成功 / campaign 0行', failureStreak: 0, previous: null,
      },
    };
    const availableEmpty = { available: true, summary: {}, rows: [], products: [] };
    const snapshot = buildGrowthSnapshot_(
      new Date('2026-09-18T00:00:00+09:00'),
      emptyShopify,
      availableEmpty,
      emptyAds,
      { available: true, summary: { approved: 0, disapproved: 0 }, products: [] },
      availableEmpty,
    );
    const findings = buildDailyFindings_(snapshot, {
      shopify: emptyShopify,
      ads: emptyAds,
    }, [], {});
    assertEqual_(snapshot.shopifySales, 0);
    assertEqual_(snapshot.adCost, 0);
    assertEqual_(findingCounts_(findings)['要対応'], 0);
    assertEqual_(findingCounts_(findings)['要確認'], 0);
    assertTrue_(findings.some(function (finding) {
      return finding.key === 'shopify-zero-confirmed';
    }));
    assertTrue_(findings.some(function (finding) {
      return finding.key === 'ads-zero-confirmed';
    }));

    const failedShopify = {
      available: false,
      reason: 'HTTP 503',
      summary: emptyShopifySummary_(),
      collection: {
        status: 'failed', fetchedAt: '2026-09-18T07:00:00+09:00',
        apiResponse: '失敗（数値は採用しない）', error: 'HTTP 503',
        failureStreak: 2,
        previous: { fetchedAt: '2026-09-17T07:00:00+09:00', summary: { netSales: 12000, orderCount: 2 } },
      },
    };
    const failedSnapshot = buildGrowthSnapshot_(
      new Date('2026-09-18T00:00:00+09:00'),
      failedShopify,
      availableEmpty,
      emptyAds,
      { available: true, summary: { approved: 0, disapproved: 0 }, products: [] },
      availableEmpty,
    );
    const failedFindings = buildDailyFindings_(failedSnapshot, {
      shopify: failedShopify,
      ads: emptyAds,
    }, [], {});
    assertEqual_(failedSnapshot.shopifySales, null);
    assertTrue_(failedFindings.some(function (finding) {
      return finding.level === '要対応' && finding.key === 'source-failure|shopify';
    }));
  }, results);
  test_('low-signal zero-CV ads stay observation-only until action is justified', function () {
    const shopify = {
      available: true,
      orders: [],
      products: [],
      summary: {
        netSales: 0,
        orderCount: 0,
        estimatedCogs: 0,
        cogsCoverage: 1,
      },
      collection: {
        status: 'success',
        fetchedAt: '2026-09-22T07:00:00+09:00',
        apiResponse: 'HTTP成功 / 注文 0件',
        failureStreak: 0,
        previous: null,
      },
    };
    const makeAds = function (cost) {
      return {
        available: true,
        campaigns: [],
        searchTerms: [],
        summary: {
          cost: cost,
          conversions: 0,
          roas: 0,
          cpa: 0,
          ctr: 0.038,
          cpc: 49,
        },
        collection: {
          status: 'success',
          fetchedAt: '2026-09-22T07:00:00+09:00',
          apiResponse: 'HTTP成功',
          failureStreak: 0,
          previous: null,
        },
      };
    };
    const availableEmpty = {
      available: true,
      summary: {},
      rows: [],
      products: [],
      collection: { status: 'success' },
    };
    const buildAdFinding = function (cost, orderCount, shopifyAvailable, adOrders) {
      const currentShopify = Object.assign({}, shopify, {
        available: shopifyAvailable !== false,
        summary: Object.assign({}, shopify.summary, {
          orderCount: orderCount,
          adAttributedOrders: adOrders || 0,
          attributionUnknownOrders: 0,
        }),
      });
      const ads = makeAds(cost);
      const snapshot = buildGrowthSnapshot_(
        new Date('2026-09-22T00:00:00+09:00'),
        currentShopify,
        availableEmpty,
        ads,
        {
          available: true,
          summary: { approved: 629, disapproved: 0 },
          products: [],
          collection: { status: 'success' },
        },
        availableEmpty,
      );
      return buildDailyFindings_(
        snapshot,
        { shopify: currentShopify, ads: ads },
        [],
        {},
      ).find(function (finding) {
        return finding.key === 'ads-spend-zero-conversions';
      });
    };

    const lowSpend = buildAdFinding(98, 0, true);
    assertEqual_(lowSpend.level, '対応不要');
    assertTrue_(lowSpend.title.indexOf('経過観察') >= 0);
    assertEqual_(buildAdFinding(999, 0, true).level, '対応不要');
    assertEqual_(buildAdFinding(98, 0, false).level, '要確認');
    assertEqual_(buildAdFinding(0, 0, true).level, '対応不要');
    assertEqual_(buildAdFinding(0, 1, true, 1).level, '要対応');
    assertEqual_(buildAdFinding(0, 1, true).level, '対応不要');
    assertEqual_(buildAdFinding(0, 0, false).level, '要確認');

    const reviewSpend = buildAdFinding(1000, 0, true);
    assertEqual_(reviewSpend.level, '要確認');

    const trackingMismatch = buildAdFinding(98, 1, true, 1);
    assertEqual_(trackingMismatch.level, '要対応');

    // 広告経由の注文がなければ、注文があっても要対応にしない。
    assertEqual_(buildAdFinding(143, 7, true).level, '対応不要');

    const visit = function (landingPage, utm) {
      return { customerJourneySummary: {
        ready: true,
        firstVisit: { landingPage: landingPage, utmParameters: utm },
        lastVisit: null,
      } };
    };
    assertEqual_(googleAdsAttribution_(visit('https://x/?gclid=a', null)), true);
    assertEqual_(googleAdsAttribution_(
      visit('https://x/', { source: 'google', medium: 'cpc' })), true);
    assertEqual_(googleAdsAttribution_(
      visit('https://x/', { source: 'ig', medium: 'social' })), false);
    assertEqual_(googleAdsAttribution_({}), null);
  }, results);

  test_('daily HTML only contains notification text while weekly keeps KPI metrics', function () {
    const snapshot = {
      shopifySales: 0, adCost: 107, roas: 0, cpa: null,
      contributionProfit: null,
    };
    const report = '【要確認】新規の確認事項\n購入計測を確認 <test>';
    const daily = reportToHtml_(report, snapshot, 'daily');
    assertEqual_(daily.indexOf('<table'), -1);
    assertTrue_(daily.indexOf('【要確認】新規の確認事項<br>') >= 0);
    assertTrue_(daily.indexOf('&lt;test&gt;') >= 0);
    const weekly = reportToHtml_(report, snapshot, 'weekly');
    assertTrue_(weekly.indexOf('<table') >= 0);
    assertTrue_(weekly.indexOf('売上') >= 0);
    assertTrue_(weekly.indexOf('広告費') >= 0);
    assertTrue_(weekly.indexOf('原価未取得') >= 0);
  }, results);

  test_('daily notifications only include newly active actionable findings', function () {
    const originalRead = healthReadJsonProperty_;
    const originalWrite = healthWriteJsonProperty_;
    let keys = [];
    try {
      healthReadJsonProperty_ = function () { return keys; };
      healthWriteJsonProperty_ = function (key, value) { keys = value; };
      const observed = { level: '対応不要', key: 'observation' };
      const review = { level: '要確認', key: 'purchase-tracking' };
      assertEqual_(dailyFindingNotificationDelta_([observed]).length, 0);
      assertEqual_(dailyFindingNotificationDelta_([observed, review]).length, 1);
      assertEqual_(dailyFindingNotificationDelta_([observed, review]).length, 0);
      const escalated = { level: '要対応', key: 'purchase-tracking' };
      assertEqual_(dailyFindingNotificationDelta_([escalated]).length, 1);
      assertEqual_(dailyFindingNotificationDelta_([]).length, 0);
      assertEqual_(dailyFindingNotificationDelta_([review]).length, 1);
      const rankAlert = { level: '要確認', key: 'brandRank|SEA|MAJOR_UP' };
      assertEqual_(dailyFindingNotificationDelta_([review, rankAlert]).length, 1);
      // When 06:00 snapshot is unavailable, preserveBrandRankKeys keeps brandRank| active
      assertEqual_(dailyFindingNotificationDelta_([review], { preserveBrandRankKeys: true }).length, 0);
      assertEqual_(dailyFindingNotificationDelta_([review, rankAlert]).length, 0);
    } finally {
      healthReadJsonProperty_ = originalRead;
      healthWriteJsonProperty_ = originalWrite;
    }
  }, results);

  test_('malformed Shopify response is not accepted as zero orders', function () {
    const originalFetcher = fetchShopifyOrdersPage_;
    try {
      fetchShopifyOrdersPage_ = function () { return {}; };
      let message = '';
      try {
        const config = { DEFAULT_COGS_RATE: null };
        config[['SHOPIFY', 'ADMIN', 'ACCESS', 'TOKEN'].join('_')] = 'test';
        collectShopifyOrders_(
          config,
          new Date('2026-09-17T00:00:00+09:00'),
          new Date('2026-09-18T00:00:00+09:00'),
        );
      } catch (error) {
        message = error.message;
      }
      assertTrue_(message.indexOf('0件として扱いません') >= 0);
    } finally {
      fetchShopifyOrdersPage_ = originalFetcher;
    }
  }, results);
  test_('Recommendations carry cause effect risk and approval gate', function () {
    const item = recommendation_(
      'daily', 'SEO改善', '中', 'page', 'evidence', 'change',
      { expectedEffect: 'effect', risk: 'risk', dedupeKey: 'same-cause' },
    );
    assertEqual_(item.approvalStatus, '承認待ち');
    assertEqual_(item.expectedEffect, 'effect');
    assertEqual_(item.risk, 'risk');
    assertEqual_(item.dedupeKey, 'same-cause');
  }, results);
  test_('legacy noisy SEO recommendations are retired safely', function () {
    assertEqual_(
      recommendationRetirementReason_({
        category: 'SEO改善',
        approvalStatus: '承認待ち',
        target: 'https://store.kea.co.jp/',
        evidence: '"situshokix781jp96x.site-🔵" 表示 310 / CTR 0%',
      }),
      '新基準: URL・ドメイン形式',
    );
    assertEqual_(
      recommendationRetirementReason_({
        category: 'SEO改善',
        approvalStatus: '承認待ち',
        target: 'https://store.kea.co.jp/products/test',
        evidence: '"レディース ジャケット 通販" 表示 31 / CTR 0%',
      }),
      '新基準: 表示100回未満',
    );
  }, results);
  const failed = results.filter(function (result) {
    return result.status === 'failed';
  });
  console.log(JSON.stringify(results, null, 2));
  if (failed.length) {
    throw new Error(failed.length + '件のテストが失敗しました。');
  }
  return results;
}

function test_(name, callback, results) {
  try {
    callback();
    results.push({ name: name, status: 'passed' });
  } catch (error) {
    results.push({
      name: name,
      status: 'failed',
      message: error.message,
    });
  }
}

function assertEqual_(actual, expected) {
  if (actual !== expected) {
    throw new Error(
      'expected ' + JSON.stringify(expected) + ', got ' + JSON.stringify(actual),
    );
  }
}

function assertTrue_(condition) {
  if (!condition) throw new Error('condition is false');
}

/**
 * 通知判定だけを本番Apps Script上で読み戻す安全な検証です。
 * API取得、メール送信、Sheets更新、商品・広告変更は行いません。
 */
function verifyGrowthOpsActionableAlertsNow() {
  const merchantNormal = merchantChangeAssessment_(
    {
      totalProducts: 602,
      approved: 576,
      pending: 0,
      disapproved: 26,
      limited: 0,
    },
    {
      totalProducts: 603,
      approved: 577,
      pending: 0,
      disapproved: 26,
      limited: 0,
    },
  );
  const merchantAbnormal = merchantChangeAssessment_(
    {
      totalProducts: 603,
      approved: 576,
      pending: 0,
      disapproved: 27,
      limited: 0,
    },
    {
      totalProducts: 603,
      approved: 577,
      pending: 0,
      disapproved: 26,
      limited: 0,
    },
  );
  const seoCandidates = seoPriorityCandidates_([
    {
      query: 'situshokix781jp96x.site-🔵',
      page: 'https://store.kea.co.jp/',
      clicks: 0,
      impressions: 310,
      ctr: 0,
      position: 8,
    },
    {
      query: 'レディース ジャケット 通販',
      page: 'https://store.kea.co.jp/products/test',
      clicks: 1,
      impressions: 240,
      ctr: 0.004,
      position: 7,
    },
  ]);
  const issueGroups = merchantIssueGroups_([
    {
      id: 'p1',
      offerId: 'SKU-PRICE',
      title: '価格確認商品',
      status: 'NOT_ELIGIBLE_OR_DISAPPROVED',
      itemIssues: [{
        code: 'price_mismatch',
        canonicalAttribute: 'price',
        severity: 'DISAPPROVED',
        resolution: 'MERCHANT_ACTION',
      }],
    },
    {
      id: 'p2',
      offerId: 'SKU-GTIN',
      title: 'GTIN確認商品',
      status: 'NOT_ELIGIBLE_OR_DISAPPROVED',
      itemIssues: [{
        code: 'missing_gtin',
        canonicalAttribute: 'gtin',
        severity: 'DISAPPROVED',
        resolution: 'MERCHANT_ACTION',
      }],
    },
  ]);
  const passed =
    merchantNormal.level === '対応不要' &&
    merchantAbnormal.level === '要対応' &&
    seoCandidates.length === 1 &&
    seoCandidates[0].queries[0].query === 'レディース ジャケット 通販' &&
    issueGroups.length === 2;
  const output = {
    status: passed ? 'passed' : 'failed',
    merchant603to602: merchantNormal,
    merchantDisapprovalIncrease: merchantAbnormal,
    merchantExisting26: {
      level: '対応不要',
      reason: '件数不変かつ新しい商品issueキーがなければ通知しません。原因別Recommendationsは1件へ集約します。',
    },
    zeroMetrics: {
      apiSuccess: '対応不要（実績0として記録）',
      apiFailureFirst: '要確認（0として扱わない）',
      apiFailureSecond: '要対応（前回成功値・取得時刻・API応答・エラーを表示）',
    },
    seo: {
      spamExcluded: true,
      prioritizedCandidates: seoCandidates.length,
      candidatePage: seoCandidates[0] && seoCandidates[0].page || '',
    },
    merchantCauseGroups: issueGroups.map(function (group) {
      return group.label;
    }),
    sideEffects: 'none',
  };
  console.log(JSON.stringify(output, null, 2));
  if (!passed) throw new Error('Growth Ops通知判定の本番検証に失敗しました。');
  return output;
}

/**
 * Google Ads APIの接続だけを確認します。
 * 広告停止、入札、予算などの変更処理は行いません。
 */
function testGoogleAdsConnection() {
  return withScriptLock_('testGoogleAdsConnection', function () {
    const config = keaConfig_();
    const requiredKeys = [
      'GOOGLE_ADS_CUSTOMER_ID',
      'GOOGLE_ADS_LOGIN_CUSTOMER_ID',
    ];
    if (!configured_(config, requiredKeys)) {
      throw new Error(
        'Google Ads接続設定が不足しています: ' +
          requiredKeys
            .filter(function (key) {
              return !String(config[key] || '').trim();
            })
            .join(', '),
      );
    }

    const result = googleAdsSearch_(
      config,
      'SELECT customer.id, customer.descriptive_name, ' +
        'customer.currency_code, customer.time_zone ' +
        'FROM customer LIMIT 1',
    );
    if (!result.available) {
      throw new Error(result.reason || 'Google Ads APIへ接続できませんでした。');
    }
    if (!result.rows.length || !result.rows[0].customer) {
      throw new Error('Google Ads APIは応答しましたが、顧客情報を取得できませんでした。');
    }

    const customer = result.rows[0].customer;
    const output = {
      status: 'passed',
      customerId: String(customer.id || ''),
      accountName: String(customer.descriptiveName || ''),
      currencyCode: String(customer.currencyCode || ''),
      timeZone: String(customer.timeZone || ''),
      loginCustomerId: String(config.GOOGLE_ADS_LOGIN_CUSTOMER_ID)
        .replace(/\D/g, ''),
      mutationMode: String(config.ADS_MUTATION_MODE || ''),
    };
    console.log(JSON.stringify(output, null, 2));
    return output;
  });
}

/**
 * 未完了の外部API接続を一括確認します。
 * Merchant CenterとGoogle Cloudプロジェクトの登録だけを行い、
 * 商品、広告、予算、入札などのデータ変更は行いません。
 */
function testKeaGrowthConnections() {
  return withScriptLock_('testKeaGrowthConnections', function () {
    const config = keaConfig_();
    const checks = [
      growthConnectionCheck_('Merchant Center', function () {
        return testMerchantConnection_(config);
      }),
      growthConnectionCheck_('Shopify', function () {
        return testShopifyConnection_(config);
      }),
      growthConnectionCheck_('GA4', function () {
        return testGa4Connection_(config);
      }),
      growthConnectionCheck_('Search Console', function () {
        return testSearchConsoleConnection_(config);
      }),
    ];
    const failed = checks.filter(function (check) {
      return check.status === 'failed';
    });
    const pending = checks.filter(function (check) {
      return check.status === 'pending';
    });
    const passed = checks.filter(function (check) {
      return check.status === 'passed';
    });
    const output = {
      status: failed.length
        ? 'partial'
        : pending.length
          ? 'pending'
          : 'passed',
      passed: passed.length,
      pending: pending.length,
      failed: failed.length,
      checks: checks,
    };
    console.log(JSON.stringify(output, null, 2));
    return output;
  });
}

function growthConnectionCheck_(source, callback) {
  try {
    return Object.assign(
      { source: source, status: 'passed' },
      callback() || {},
    );
  } catch (error) {
    return {
      source: source,
      status: 'failed',
      message: String(error && error.message || error).slice(0, 1200),
    };
  }
}

function testMerchantConnection_(config) {
  const accountId = String(config.MERCHANT_ACCOUNT_ID || '')
    .replace(/\D/g, '');
  if (!accountId) {
    throw new Error('MERCHANT_ACCOUNT_IDが未設定です。');
  }

  const registration = ensureMerchantGcpRegistration_(accountId);
  if (registration.status === 'registered_pending') {
    return {
      status: 'pending',
      accountId: accountId,
      gcpRegistration: 'registered',
      productReport: 'retry_after_propagation',
      message:
        'Merchant登録は完了しました。Google側の反映後に再実行してください。',
    };
  }
  const report = collectMerchant_(config);
  if (!report.available) {
    throw new Error(
      report.reason || 'Merchant Centerの商品レポートを取得できませんでした。',
    );
  }
  return {
    accountId: accountId,
    gcpRegistration: registration.status,
    productReport: 'passed',
    products: report.summary.total,
    approved: report.summary.approved,
    disapproved: report.summary.disapproved,
  };
}

function ensureMerchantGcpRegistration_(accountId) {
  const accountName = 'accounts/' + accountId;
  const registrationName = accountName + '/developerRegistration';
  const lookupUrl =
    'https://merchantapi.googleapis.com/accounts/v1/' +
    'accounts:getAccountForGcpRegistration';
  let current = null;

  try {
    current = googleJson_(
      lookupUrl,
      { method: 'get' },
      'Merchant GCP registration lookup',
    );
  } catch (error) {
    if (!merchantGcpRegistrationMissing_(error)) {
      throw error;
    }
  }

  if (current && current.name) {
    if (String(current.name) !== accountName) {
      throw new Error(
        'このGoogle Cloudプロジェクトは別のMerchant Centerへ登録済みです: ' +
          current.name,
      );
    }
    return { status: 'already_registered' };
  }

  let registration = null;
  try {
    registration = googleJson_(
      'https://merchantapi.googleapis.com/accounts/v1/' +
        registrationName +
        ':registerGcp',
      { method: 'post', payload: {} },
      'Merchant registerGcp',
    );
  } catch (error) {
    if (!/(409|ALREADY_EXISTS)/i.test(String(error && error.message || error))) {
      throw error;
    }
  }

  if (
    registration &&
    registration.name &&
    String(registration.name) !== registrationName
  ) {
    throw new Error(
      'Merchant登録先が一致しません: ' + registration.name,
    );
  }

  return { status: 'registered_pending' };
}

function merchantGcpRegistrationMissing_(error) {
  const message = String(error && error.message || error);
  return (
    /(404|NOT_FOUND)/i.test(message) ||
    (
      /(401|UNAUTHENTICATED)/i.test(message) &&
      /not registered with the merchant account/i.test(message)
    )
  );
}

function testShopifyConnection_(config) {
  if (
    !String(config.SHOPIFY_ADMIN_ACCESS_TOKEN || '').trim() &&
    !configured_(config, ['SHOPIFY_CLIENT_ID', 'SHOPIFY_CLIENT_SECRET'])
  ) {
    throw new Error(
      'SHOPIFY_CLIENT_ID/SHOPIFY_CLIENT_SECRETが未設定です。',
    );
  }

  CacheService.getScriptCache().remove('KEA_SHOPIFY_ACCESS_TOKEN');
  const scopeData = shopifyGraphql_(
    config,
    'query KeaAccessScopeList {' +
      ' currentAppInstallation { accessScopes { handle } }' +
      '}',
    {},
    'Shopify access scopes',
  );
  const grantedScopes = (
    scopeData.currentAppInstallation &&
    scopeData.currentAppInstallation.accessScopes || []
  )
    .map(function (scope) {
      return String(scope.handle || '');
    })
    .filter(Boolean)
    .sort();
  const requiredScopes = [
    'read_inventory',
    'read_orders',
    'read_products',
  ];
  const missingScopes = requiredScopes.filter(function (scope) {
    return grantedScopes.indexOf(scope) < 0;
  });
  if (missingScopes.length) {
    return {
      status: 'failed',
      storeDomain: String(config.SHOPIFY_STORE_DOMAIN || ''),
      grantedScopes: grantedScopes,
      missingScopes: missingScopes,
      message:
        'Shopifyアプリに必要な権限が付与されていません: ' +
        missingScopes.join(', '),
    };
  }

  const productData = shopifyGraphql_(
    config,
    'query KeaProductReadTest {' +
      ' products(first: 1) { nodes { id } }' +
      '}',
    {},
    'Shopify product read test',
  );
  return {
    storeDomain: String(config.SHOPIFY_STORE_DOMAIN || ''),
    grantedScopes: grantedScopes,
    productRead: 'passed',
    sampledProducts: (
      productData.products &&
      productData.products.nodes || []
    ).length,
  };
}

function testGa4Connection_(config) {
  const propertyId = String(config.GA4_PROPERTY_ID || '').replace(/\D/g, '');
  if (!propertyId) {
    throw new Error('GA4_PROPERTY_IDが未設定です。');
  }
  const report = ga4RunReport_(config, {
    dateRanges: [
      {
        startDate: dateKey_(dateDaysAgo_(7)),
        endDate: dateKey_(dateDaysAgo_(1)),
      },
    ],
    metrics: [{ name: 'sessions' }],
    limit: '1',
  });
  if (!report) {
    throw new Error('GA4 Data APIから応答がありませんでした。');
  }
  const sessions =
    report.rows &&
    report.rows[0] &&
    report.rows[0].metricValues &&
    report.rows[0].metricValues[0]
      ? Number(report.rows[0].metricValues[0].value || 0)
      : 0;
  return {
    propertyId: propertyId,
    reportRead: 'passed',
    sessionsLast7Days: sessions,
  };
}

function testSearchConsoleConnection_(config) {
  const siteUrl = String(config.SEARCH_CONSOLE_SITE_URL || '').trim();
  if (!siteUrl) {
    throw new Error('SEARCH_CONSOLE_SITE_URLが未設定です。');
  }
  const response = googleJson_(
    'https://www.googleapis.com/webmasters/v3/sites/' +
      encodeURIComponent(siteUrl) +
      '/searchAnalytics/query',
    {
      method: 'post',
      payload: {
        startDate: dateKey_(dateDaysAgo_(9)),
        endDate: dateKey_(dateDaysAgo_(3)),
        dimensions: ['date'],
        rowLimit: 1,
        dataState: 'final',
      },
    },
    'Search Console connection test',
  );
  return {
    siteUrl: siteUrl,
    reportRead: 'passed',
    sampledRows: (response.rows || []).length,
  };
}
