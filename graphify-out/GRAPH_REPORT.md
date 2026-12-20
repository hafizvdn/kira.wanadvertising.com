# Graph Report - .  (2026-12-20)

## Corpus Check
- Large corpus: 227 files · ~945,246 words. Semantic extraction will be expensive (many Claude tokens). Consider running on a subfolder.

## Summary
- 1077 nodes · 2645 edges · 54 communities (50 shown, 4 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 23 edges (avg confidence: 0.76)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- Community 0
- Community 1
- Community 2
- Community 3
- Community 4
- Community 5
- Community 6
- Community 7
- Community 8
- Community 9
- Community 10
- Community 11
- Community 12
- Community 13
- Community 14
- Community 15
- Community 16
- Community 17
- Community 18
- Community 19
- Community 20
- Community 21
- Community 22
- Community 23
- Community 24
- Community 25
- Community 26
- Community 27
- Community 28
- Community 29
- Community 30
- Community 31
- Community 32
- Community 33
- Community 34
- Community 35
- Community 36
- Community 37
- Community 38
- Community 39
- Community 40
- Community 41
- Community 42
- Community 43
- Community 44
- Community 45
- Community 46
- Community 47
- Community 48
- Community 49
- Community 50
- Community 51

## God Nodes (most connected - your core abstractions)
1. `useI18n()` - 45 edges
2. `deriveInkjet()` - 44 edges
3. `react` - 40 edges
4. `AdminPage()` - 27 edges
5. `BusinessCardCalculator()` - 22 edges
6. `money()` - 21 edges
7. `compilerOptions` - 19 edges
8. `usePrices()` - 18 edges
9. `InkjetCalculator()` - 18 edges
10. `DesignEditor()` - 17 edges

## Surprising Connections (you probably didn't know these)
- `drawFrontCallouts()` --indirect_call--> `t()`  [INFERRED]
  src/components/signboard/render.ts → tests/order-total.test.ts
- `drawSideProfile()` --indirect_call--> `t()`  [INFERRED]
  src/components/signboard/render.ts → tests/order-total.test.ts
- `useRate()` --indirect_call--> `t()`  [INFERRED]
  src/lib/price-context.tsx → tests/order-total.test.ts
- `ThemeProvider()` --indirect_call--> `t()`  [INFERRED]
  src/lib/theme-context.tsx → tests/order-total.test.ts
- `buildQuotePdf()` --references--> `jspdf`  [EXTRACTED]
  src/lib/quote-pdf.ts → package.json

## Import Cycles
- None detected.

## Communities (54 total, 4 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.06
Nodes (80): BOARD_SWATCHES, DesignEditor(), DesignEditorProps, DragState, fmt(), snapAngle(), TEXT_SWATCHES, applyRealSize() (+72 more)

### Community 1 - "Community 1"
Cohesion: 0.05
Nodes (46): whiteSpacePanel(), ALL_PRINT_TYPES, BACKDROP_FINISHING_LIST, BANNER_FINISHING_LIST, BANNER_MATERIALS, BANNER_PRINT_TYPES, BD_PRINT_TYPES, BILLBOARD_FINISHING_LIST (+38 more)

### Community 2 - "Community 2"
Cohesion: 0.04
Nodes (45): BC_LEGACY_SURFACES, BC_SIDE_LABELS, BC_STAMPING_MODES, BC_STANDARD_LAMINATIONS, BC_STANDARD_PAPERS, BC_STANDARD_SIZES, bcDraftEntry, BcFoilColour (+37 more)

### Community 3 - "Community 3"
Cohesion: 0.05
Nodes (42): calcStickerRatePerSqft(), CLEAR_MATERIALS, CLEAR_NOTES, clientOption(), DEFAULT_STICKER_MARKUPS, ECOB, EPSB, FLOOR_MATERIALS (+34 more)

### Community 4 - "Community 4"
Cohesion: 0.08
Nodes (30): Badge(), badgeVariants, Switch(), Tabs(), TabsContent(), TabsList(), tabsListVariants, TabsTrigger() (+22 more)

### Community 5 - "Community 5"
Cohesion: 0.11
Nodes (18): ChoiceField(), DimensionFields(), Dims, Field(), NumberPreset, RateField(), SizePreset, UNIT_STEP (+10 more)

### Community 6 - "Community 6"
Cohesion: 0.10
Nodes (29): AdminRow, ADMIN_CATALOG, AdminCatalogItem, AdminDraftRow, BOARD_MATRIX_CATALOG, BOARD_MATRIX_MATERIALS, BOARD_MATRIX_THICKNESS, buildAdminDraft() (+21 more)

### Community 7 - "Community 7"
Cohesion: 0.08
Nodes (25): AT4, CAP, EYELET, InkjetTile, inkName(), matName(), MULT, NAIL (+17 more)

### Community 8 - "Community 8"
Cohesion: 0.15
Nodes (23): Table(), TableBody(), TableCell(), TableFooter(), TableHead(), TableHeader(), TableRow(), addDays() (+15 more)

### Community 9 - "Community 9"
Cohesion: 0.10
Nodes (25): BANNER_FINISHES, BANNER_MATERIALS, BannerFinish, BannerInput, BannerMaterial, BannerResult, calcBanner(), BOARD_CUTS (+17 more)

### Community 10 - "Community 10"
Cohesion: 0.19
Nodes (24): fmtTime(), LoginHistory(), Props, AdminAuth, adminDeleteRow(), adminList(), adminLogin(), adminLogins() (+16 more)

### Community 11 - "Community 11"
Cohesion: 0.12
Nodes (24): BusinessCardCalculator(), fmtNum(), SelectOpt, senToRm(), toSen(), BC_BEST_SELLERS, BC_CATEGORIES, BC_LOCKED_CATEGORIES (+16 more)

### Community 12 - "Community 12"
Cohesion: 0.17
Nodes (20): ThemeToggle(), Toaster(), applyTheme(), ThemeContext, ThemeCtx, ThemeProvider(), useTheme(), isMalaysiaNight() (+12 more)

### Community 13 - "Community 13"
Cohesion: 0.08
Nodes (20): ADD, CLB, CLEAR_INK, COARSE_MULT, Costs, FloorCap, FROSTED_PLAIN, O4 (+12 more)

### Community 14 - "Community 14"
Cohesion: 0.08
Nodes (24): DOM, src, vite/client, compilerOptions, allowArbitraryExtensions, allowImportingTsExtensions, erasableSyntaxOnly, jsx (+16 more)

### Community 15 - "Community 15"
Cohesion: 0.13
Nodes (9): react, Section(), Card(), CardContent(), CardTitle(), Drawer(), DrawerContent(), DrawerHeader() (+1 more)

### Community 16 - "Community 16"
Cohesion: 0.13
Nodes (22): buildInkjetSpecLine(), copyPreviewImage(), loadImage(), MONTHS, PHONES, renderPreviewPngBlob(), svgToImage(), InkjetCategoryIcon() (+14 more)

### Community 17 - "Community 17"
Cohesion: 0.16
Nodes (21): AdminResponse, Ctx, PriceContext, PricesProvider(), Rate, AUTH_CODES, cacheEntry, cachePrices() (+13 more)

### Community 18 - "Community 18"
Cohesion: 0.12
Nodes (17): asObject(), localEntry, clearInkjetDraft(), defaultInkjetState(), deleteInkjetSavedPrice(), draftEntry(), getInkjetCategoryByName(), INKJET_UNITS (+9 more)

### Community 19 - "Community 19"
Cohesion: 0.16
Nodes (19): CalcLayout(), PreviewCard(), Stats(), TotalCard(), useRate(), finishesFor(), piecesPerBoard(), calcSignboard() (+11 more)

### Community 20 - "Community 20"
Cohesion: 0.17
Nodes (19): EssentialProductPreview(), Props, BilingualText, calcEssentials(), defaultOptionsFor(), ESSENTIAL_PRODUCTS, EssentialField, EssentialInput (+11 more)

### Community 21 - "Community 21"
Cohesion: 0.14
Nodes (20): CostField, costKey(), defaultsFor(), INKJET_COST_KEYS, MAGNET, marginOf(), marginTone(), r4() (+12 more)

### Community 22 - "Community 22"
Cohesion: 0.09
Nodes (21): aliases, components, hooks, lib, ui, utils, iconLibrary, menuAccent (+13 more)

### Community 23 - "Community 23"
Cohesion: 0.17
Nodes (19): clamp(), clampPos(), NOTE_THEMES, StickyNote(), SyncStatus, THEME_ORDER, asTheme(), CloudNote (+11 more)

### Community 24 - "Community 24"
Cohesion: 0.10
Nodes (21): oxlint, devDependencies, oxlint, tailwindcss, @tailwindcss/vite, @types/node, @types/react, @types/react-dom (+13 more)

### Community 25 - "Community 25"
Cohesion: 0.10
Nodes (19): node, vite.config.ts, compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection (+11 more)

### Community 26 - "Community 26"
Cohesion: 0.19
Nodes (15): App(), clearCachedPrices(), staffLogin(), clearStaff(), currentDevice(), deviceLabel(), loadStaffCred(), loadStaffName() (+7 more)

### Community 27 - "Community 27"
Cohesion: 0.11
Nodes (19): class-variance-authority, cn, dependencies, class-variance-authority, cn, radix-ui, react, react-dom (+11 more)

### Community 28 - "Community 28"
Cohesion: 0.12
Nodes (19): allRoundPocketIn(), combinedPocketIn(), deriveInkjet(), fmtIn(), fmtRM(), roundCanvasIn(), billedRollWidthIn(), calcSheetCapacity() (+11 more)

### Community 29 - "Community 29"
Cohesion: 0.12
Nodes (17): Cat, CATS, GFIN, MAT_PT, MATERIALS, OPTM, OPTUV, PCN (+9 more)

### Community 30 - "Community 30"
Cohesion: 0.19
Nodes (13): calcLoaders, pages, PageSkeleton(), CALC_ROUTES, DocWithViewTransition, isCalcRoute(), LocationState, parseHash() (+5 more)

### Community 31 - "Community 31"
Cohesion: 0.20
Nodes (12): num(), NumberField(), usePrice(), usePrices(), materialNote(), rm(), EMPTY, Form (+4 more)

### Community 32 - "Community 32"
Cohesion: 0.22
Nodes (11): AppBreadcrumb(), Crumb, Breadcrumb(), BreadcrumbItem(), BreadcrumbLink(), BreadcrumbList(), BreadcrumbPage(), BreadcrumbSeparator() (+3 more)

### Community 33 - "Community 33"
Cohesion: 0.29
Nodes (10): AppHeader(), LangToggle(), PriceStatus(), CalcNav(), CALCULATORS, useI18n(), inkjetRateOf(), go() (+2 more)

### Community 34 - "Community 34"
Cohesion: 0.21
Nodes (13): getFinishingOptions(), getMaterialOptions(), getPrintTypeOptions(), isBackdropOrBillboard(), isBannerFamily(), isZigzag(), pickPipeLength(), pickWoodLength() (+5 more)

### Community 35 - "Community 35"
Cohesion: 0.27
Nodes (11): GuideDiagramSvg(), GuideSvgProps, InkjetArtworkGuide(), smallKnife(), CardHeader(), allRoundWhiteSpaceIn(), EyeletLayout, GuideMode (+3 more)

### Community 36 - "Community 36"
Cohesion: 0.27
Nodes (8): orderTotal, OrderTotalInput, rm(), Json, makeScript(), SRC, base, t()

### Community 37 - "Community 37"
Cohesion: 0.22
Nodes (10): APPS, deriveSticker(), fmt(), FINS, roundUp(), uvMinimum(), ArtworkGuide(), base (+2 more)

### Community 38 - "Community 38"
Cohesion: 0.25
Nodes (10): agentRate(), optK(), plainRate(), plotCutRate(), printedRate(), r2(), r5(), STICKER_FROM_RATE (+2 more)

### Community 39 - "Community 39"
Cohesion: 0.40
Nodes (7): QuoteActions(), Button(), buttonVariants, QuoteLine, quoteText(), saveQuote(), whatsappUrl()

### Community 40 - "Community 40"
Cohesion: 0.29
Nodes (9): BusinessCardV73Preview(), fmtMm(), HotStampingGuideDialog(), PreviewProps, BC_CORNER_NAMES, BC_CORNER_PATTERNS, BC_FOIL_COLOURS, BcDerived (+1 more)

### Community 41 - "Community 41"
Cohesion: 0.24
Nodes (10): addBcMarkup(), bcSheetNum(), cardBaseWmCosts(), costBehindPrice(), findBcPrice(), finishSurcharge(), hotStampingSurcharge(), NON_STANDARD_CATEGORY_NAMES (+2 more)

### Community 42 - "Community 42"
Cohesion: 0.22
Nodes (8): plugins, rules, react/only-export-components, react/rules-of-hooks, $schema, oxc, typescript, warn

### Community 43 - "Community 43"
Cohesion: 0.22
Nodes (6): name, private, type, version, commit, [major, minor, patch]

### Community 44 - "Community 44"
Cohesion: 0.44
Nodes (7): Ctx, I18nCtx, I18nProvider(), Copy, Lang, loadLang(), saveLang()

### Community 45 - "Community 45"
Cohesion: 0.25
Nodes (8): BC_CORNER_CHOICES, BC_DESIGN_FEES_SEN, BC_EMBOSS_PAPERS, BC_SPOT_QUANTITIES, deriveBcSpec(), finishPriceDetails(), formatCornerLabel(), orientedSize()

### Community 46 - "Community 46"
Cohesion: 0.33
Nodes (6): scripts, build, dev, lint, preview, test

### Community 47 - "Community 47"
Cohesion: 0.40
Nodes (4): compilerOptions, paths, files, references

## Knowledge Gaps
- **332 isolated node(s):** `$schema`, `typescript`, `oxc`, `react/rules-of-hooks`, `warn` (+327 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **4 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `Community 15` to `Community 0`, `Community 4`, `Community 5`, `Community 8`, `Community 10`, `Community 11`, `Community 12`, `Community 16`, `Community 17`, `Community 19`, `Community 20`, `Community 23`, `Community 26`, `Community 30`, `Community 31`, `Community 32`, `Community 33`, `Community 35`, `Community 39`, `Community 42`, `Community 44`?**
  _High betweenness centrality (0.113) - this node is a cross-community bridge._
- **Why does `buildQuotePdf()` connect `Community 8` to `Community 50`?**
  _High betweenness centrality (0.095) - this node is a cross-community bridge._
- **Why does `jspdf` connect `Community 50` to `Community 8`, `Community 27`?**
  _High betweenness centrality (0.094) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `BusinessCardCalculator()` (e.g. with `loadBcDraftState()` and `loadBcSavedPrices()`) actually correct?**
  _`BusinessCardCalculator()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `$schema`, `typescript`, `oxc` to the rest of the system?**
  _332 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Community 0` be split into smaller, more focused modules?**
  _Cohesion score 0.056687565308254965 - nodes in this community are weakly interconnected._
- **Should `Community 1` be split into smaller, more focused modules?**
  _Cohesion score 0.0545790934320074 - nodes in this community are weakly interconnected._