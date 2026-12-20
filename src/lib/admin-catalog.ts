import { parseRateInput, rowFullKey, type AdminRow } from './admin'
import { INKJET_COST_KEYS } from './admin-costs'
import { BOARD_THICKNESS } from './pricing/board'
import { BC_DEFAULT_RATES } from './pricing/business-card'
import {
  FABRIC_ROWS, INKJET_DEFAULT_RATES, MAGNETIC_UV_TIERS, PRINT_INKS, PRINT_MATERIALS, resolveInkjetConfig, WS_MATERIALS,
} from './pricing/inkjet'

export type AdminCategoryId = 'inkjet' | 'sticker' | 'board' | 'signboard' | 'essentials' | 'quote'

export interface AdminCatalogItem {
  id: string
  /** Calculator column written to Google Sheet ('inkjet', 'banner', 'sticker', etc.). */
  calculator: AdminCategoryId | 'banner'
  /** Admin workspace tab that owns this item (defaults to calculator). */
  tab?: AdminCategoryId
  key: string
  sheetLabel: string
  title: { en: string; ms: string }
  desc: { en: string; ms: string }
  unit: string
  integer?: boolean
  step?: string
  /** Built-in active default when the Sheet cell is empty. */
  defaultRate?: number
  /** Excluded from headline filled/total progress badge (e.g. legacy banner.* or BC fallback). */
  fallbackOnly?: boolean
}

export interface AdminDraftRow extends AdminRow {
  rateText: string
  /** True when this row came from the Google Sheet (exists on server). */
  inSheet: boolean
  /** True when the user explicitly added a custom row not in the built-in catalog. */
  isCustomNew?: boolean
}

export const BOARD_MATRIX_MATERIALS = [
  { key: 'acrylic', name: 'Acrylic' },
  { key: 'high_impact', name: 'High Impact' },
  { key: 'pvc', name: 'PVC Board' },
  { key: 'acp', name: 'ACP' },
] as const

export const BOARD_MATRIX_THICKNESS = BOARD_THICKNESS

const STATIC_CATALOG: AdminCatalogItem[] = [
  // Inkjet Printing — Base Print Type Rates (Tarpaulin 340gsm Retail RM/sqft)
  {
    id: 'inkjet.rate.solvent720.lo', calculator: 'inkjet', key: 'rate.solvent720.lo', sheetLabel: 'Inkjet Solvent 720 (<11 sqft, RM/sqft)',
    title: { en: 'Solvent 720 (< 11 sqft)', ms: 'Solvent 720 (< 11 kps)' }, desc: { en: 'Base Retail rate on Tarpaulin 340gsm', ms: 'Kadar asas Retail (Tarpaulin 340gsm)' },
    unit: 'RM/sqft', defaultRate: INKJET_DEFAULT_RATES['inkjet.rate.solvent720.lo'],
  },
  {
    id: 'inkjet.rate.solvent720.hi', calculator: 'inkjet', key: 'rate.solvent720.hi', sheetLabel: 'Inkjet Solvent 720 (11+ sqft, RM/sqft)',
    title: { en: 'Solvent 720 (11+ sqft)', ms: 'Solvent 720 (11+ kps)' }, desc: { en: 'Base Retail rate on Tarpaulin 340gsm', ms: 'Kadar asas Retail (Tarpaulin 340gsm)' },
    unit: 'RM/sqft', defaultRate: INKJET_DEFAULT_RATES['inkjet.rate.solvent720.hi'],
  },
  {
    id: 'inkjet.rate.solvent1200.lo', calculator: 'inkjet', key: 'rate.solvent1200.lo', sheetLabel: 'Inkjet Solvent 1200 (<11 sqft, RM/sqft)',
    title: { en: 'Solvent 1200 (< 11 sqft)', ms: 'Solvent 1200 (< 11 kps)' }, desc: { en: 'Base Retail rate on Tarpaulin 340gsm', ms: 'Kadar asas Retail (Tarpaulin 340gsm)' },
    unit: 'RM/sqft', defaultRate: INKJET_DEFAULT_RATES['inkjet.rate.solvent1200.lo'],
  },
  {
    id: 'inkjet.rate.solvent1200.hi', calculator: 'inkjet', key: 'rate.solvent1200.hi', sheetLabel: 'Inkjet Solvent 1200 (11+ sqft, RM/sqft)',
    title: { en: 'Solvent 1200 (11+ sqft)', ms: 'Solvent 1200 (11+ kps)' }, desc: { en: 'Base Retail rate on Tarpaulin 340gsm', ms: 'Kadar asas Retail (Tarpaulin 340gsm)' },
    unit: 'RM/sqft', defaultRate: INKJET_DEFAULT_RATES['inkjet.rate.solvent1200.hi'],
  },
  {
    id: 'inkjet.rate.uv1200.lo', calculator: 'inkjet', key: 'rate.uv1200.lo', sheetLabel: 'Inkjet UV 1200 (<11 sqft, RM/sqft)',
    title: { en: 'UV 1200 (< 11 sqft)', ms: 'UV 1200 (< 11 kps)' }, desc: { en: 'Base Retail rate on Tarpaulin 340gsm', ms: 'Kadar asas Retail (Tarpaulin 340gsm)' },
    unit: 'RM/sqft', defaultRate: INKJET_DEFAULT_RATES['inkjet.rate.uv1200.lo'],
  },
  {
    id: 'inkjet.rate.uv1200.hi', calculator: 'inkjet', key: 'rate.uv1200.hi', sheetLabel: 'Inkjet UV 1200 (11+ sqft, RM/sqft)',
    title: { en: 'UV 1200 (11+ sqft)', ms: 'UV 1200 (11+ kps)' }, desc: { en: 'Base Retail rate on Tarpaulin 340gsm', ms: 'Kadar asas Retail (Tarpaulin 340gsm)' },
    unit: 'RM/sqft', defaultRate: INKJET_DEFAULT_RATES['inkjet.rate.uv1200.hi'],
  },
  {
    id: 'inkjet.rate.epson1440.lo', calculator: 'inkjet', key: 'rate.epson1440.lo', sheetLabel: 'Inkjet Epson 1440 (<11 sqft, RM/sqft)',
    title: { en: 'Epson 1440 (< 11 sqft)', ms: 'Epson 1440 (< 11 kps)' }, desc: { en: 'Base Retail rate on Tarpaulin 340gsm', ms: 'Kadar asas Retail (Tarpaulin 340gsm)' },
    unit: 'RM/sqft', defaultRate: INKJET_DEFAULT_RATES['inkjet.rate.epson1440.lo'],
  },
  {
    id: 'inkjet.rate.epson1440.hi', calculator: 'inkjet', key: 'rate.epson1440.hi', sheetLabel: 'Inkjet Epson 1440 (11+ sqft, RM/sqft)',
    title: { en: 'Epson 1440 (11+ sqft)', ms: 'Epson 1440 (11+ kps)' }, desc: { en: 'Base Retail rate on Tarpaulin 340gsm', ms: 'Kadar asas Retail (Tarpaulin 340gsm)' },
    unit: 'RM/sqft', defaultRate: INKJET_DEFAULT_RATES['inkjet.rate.epson1440.hi'],
  },
  {
    id: 'inkjet.rate.canvas', calculator: 'inkjet', key: 'rate.canvas', sheetLabel: 'Inkjet Canvas 400micron UV (RM/sqft)',
    title: { en: 'Canvas 400micron (UV)', ms: 'Canvas 400micron (UV)' }, desc: { en: 'Flat Retail poster canvas rate', ms: 'Kadar rata Retail untuk poster kanvas' },
    unit: 'RM/sqft', defaultRate: INKJET_DEFAULT_RATES['inkjet.rate.canvas'],
  },

  // Inkjet Printing — Material Add-ons (+RM/sqft above Tarpaulin 340gsm)
  {
    id: 'inkjet.mat.tarp380', calculator: 'inkjet', key: 'mat.tarp380', sheetLabel: 'Inkjet add-on: Tarpaulin 380gsm (+RM/sqft)',
    title: { en: 'Tarpaulin 380gsm', ms: 'Tarpaulin 380gsm' }, desc: { en: 'Added on top of 340gsm base', ms: 'Ditambah atas asas 340gsm' },
    unit: '+RM/sqft', defaultRate: INKJET_DEFAULT_RATES['inkjet.mat.tarp380'],
  },
  {
    id: 'inkjet.mat.tarp440', calculator: 'inkjet', key: 'mat.tarp440', sheetLabel: 'Inkjet add-on: Tarpaulin 440gsm (+RM/sqft)',
    title: { en: 'Tarpaulin 440gsm', ms: 'Tarpaulin 440gsm' }, desc: { en: 'Added on top of 340gsm base', ms: 'Ditambah atas asas 340gsm' },
    unit: '+RM/sqft', defaultRate: INKJET_DEFAULT_RATES['inkjet.mat.tarp440'],
  },
  {
    id: 'inkjet.mat.tarp510', calculator: 'inkjet', key: 'mat.tarp510', sheetLabel: 'Inkjet add-on: Tarpaulin 510gsm (+RM/sqft)',
    title: { en: 'Tarpaulin 510gsm', ms: 'Tarpaulin 510gsm' }, desc: { en: 'Added on top of 340gsm base', ms: 'Ditambah atas asas 340gsm' },
    unit: '+RM/sqft', defaultRate: INKJET_DEFAULT_RATES['inkjet.mat.tarp510'],
  },
  {
    id: 'inkjet.mat.blackback440', calculator: 'inkjet', key: 'mat.blackback440', sheetLabel: 'Inkjet add-on: Black Back 440gsm (+RM/sqft)',
    title: { en: 'Black Back 440gsm', ms: 'Black Back 440gsm' }, desc: { en: 'Opaque black-back tarpaulin', ms: 'Tarpaulin belakang hitam' },
    unit: '+RM/sqft', defaultRate: INKJET_DEFAULT_RATES['inkjet.mat.blackback440'],
  },
  {
    id: 'inkjet.mat.mesh380', calculator: 'inkjet', key: 'mat.mesh380', sheetLabel: 'Inkjet add-on: Mesh Vinyl 380gsm (+RM/sqft)',
    title: { en: 'Mesh Vinyl 380gsm', ms: 'Mesh Vinyl 380gsm' }, desc: { en: 'Wind-through perforated banner', ms: 'Banner berlubang tahan angin' },
    unit: '+RM/sqft', defaultRate: INKJET_DEFAULT_RATES['inkjet.mat.mesh380'],
  },
  {
    id: 'inkjet.mat.syn180', calculator: 'inkjet', key: 'mat.syn180', sheetLabel: 'Inkjet add-on: Synthetic Paper 180micron (+RM/sqft)',
    title: { en: 'Synthetic 180micron', ms: 'Synthetic 180micron' }, desc: { en: 'UV / Epson indoor poster & bunting', ms: 'Poster & bunting UV / Epson' },
    unit: '+RM/sqft', defaultRate: INKJET_DEFAULT_RATES['inkjet.mat.syn180'],
  },
  {
    id: 'inkjet.mat.syn210', calculator: 'inkjet', key: 'mat.syn210', sheetLabel: 'Inkjet add-on: Synthetic Paper 210micron (+RM/sqft)',
    title: { en: 'Synthetic 210micron', ms: 'Synthetic 210micron' }, desc: { en: 'Thick UV / Epson synthetic paper', ms: 'Kertas sintetik tebal UV / Epson' },
    unit: '+RM/sqft', defaultRate: INKJET_DEFAULT_RATES['inkjet.mat.syn210'],
  },

  // Inkjet Printing — Agent Discount & LO/PO Surcharge
  {
    id: 'inkjet.agent_disc.lo', calculator: 'inkjet', key: 'agent_disc.lo', sheetLabel: 'Inkjet Agent discount (<11 sqft, RM/sqft off)',
    title: { en: 'Agent Discount (< 11 sqft)', ms: 'Diskaun Ejen (< 11 kps)' }, desc: { en: 'Subtracted from Retail sqft rate', ms: 'Ditolak daripada kadar Retail' },
    unit: 'RM/sqft', defaultRate: INKJET_DEFAULT_RATES['inkjet.agent_disc.lo'],
  },
  {
    id: 'inkjet.agent_disc.hi', calculator: 'inkjet', key: 'agent_disc.hi', sheetLabel: 'Inkjet Agent discount (11+ sqft, RM/sqft off)',
    title: { en: 'Agent Discount (11+ sqft)', ms: 'Diskaun Ejen (11+ kps)' }, desc: { en: 'Subtracted from Retail sqft rate', ms: 'Ditolak daripada kadar Retail' },
    unit: 'RM/sqft', defaultRate: INKJET_DEFAULT_RATES['inkjet.agent_disc.hi'],
  },
  {
    id: 'inkjet.lopo_pct', calculator: 'inkjet', key: 'lopo_pct', sheetLabel: 'Inkjet LO/PO credit surcharge (%)',
    title: { en: 'LO / PO Surcharge', ms: 'Surcaj Kredit LO / PO' }, desc: { en: 'Added for Retail credit terms', ms: 'Ditambah untuk bayaran LO / PO Retail' },
    unit: '%', integer: true, defaultRate: INKJET_DEFAULT_RATES['inkjet.lopo_pct'],
  },

  // Inkjet Printing — Finishing & Tripod Stand
  {
    id: 'inkjet.finish.eyelet', calculator: 'inkjet', key: 'finish.eyelet', sheetLabel: 'Inkjet extra eyelet charge (RM/pc)',
    title: { en: 'Paid Eyelet', ms: 'Eyelet Tambahan' }, desc: { en: 'Per eyelet beyond free allowance', ms: 'Setiap eyelet melebihi had percuma' },
    unit: 'RM/pc', defaultRate: INKJET_DEFAULT_RATES['inkjet.finish.eyelet'],
  },
  {
    id: 'inkjet.finish.string_ft', calculator: 'inkjet', key: 'finish.string_ft', sheetLabel: 'Inkjet 4mm string charge (RM/ft)',
    title: { en: 'String (4mm)', ms: 'Tali (4mm)' }, desc: { en: 'Per foot of string length', ms: 'Setiap kaki panjang tali' },
    unit: 'RM/ft', step: '0.005', defaultRate: INKJET_DEFAULT_RATES['inkjet.finish.string_ft'],
  },
  {
    id: 'inkjet.finish.nail_wire', calculator: 'inkjet', key: 'finish.nail_wire', sheetLabel: 'Inkjet nail / wire charge (RM/pc)',
    title: { en: 'Nail / Wire', ms: 'Paku / Dawai' }, desc: { en: 'Per nail or wire on wood bunting', ms: 'Setiap paku atau dawai bunting' },
    unit: 'RM/pc', defaultRate: INKJET_DEFAULT_RATES['inkjet.finish.nail_wire'],
  },
  {
    id: 'inkjet.finish.wood_ft.retail', calculator: 'inkjet', key: 'finish.wood_ft.retail', sheetLabel: 'Inkjet wood rod Retail (RM/ft, min 2ft)',
    title: { en: 'Wood Rod (Retail)', ms: 'Kayu Bunting (Retail)' }, desc: { en: 'Per foot (min 2ft per stick)', ms: 'Setiap kaki (min 2 kaki sebatang)' },
    unit: 'RM/ft', defaultRate: INKJET_DEFAULT_RATES['inkjet.finish.wood_ft.retail'],
  },
  {
    id: 'inkjet.finish.wood_ft.agent', calculator: 'inkjet', key: 'finish.wood_ft.agent', sheetLabel: 'Inkjet wood rod Agent (RM/ft, min 2ft)',
    title: { en: 'Wood Rod (Agent)', ms: 'Kayu Bunting (Ejen)' }, desc: { en: 'Per foot (min 2ft per stick)', ms: 'Setiap kaki (min 2 kaki sebatang)' },
    unit: 'RM/ft', defaultRate: INKJET_DEFAULT_RATES['inkjet.finish.wood_ft.agent'],
  },
  {
    id: 'inkjet.finish.pipe.retail', calculator: 'inkjet', key: 'finish.pipe.retail', sheetLabel: 'Inkjet PVC pipe Retail (RM/ft, min 2ft)',
    title: { en: 'PVC Pipe (Retail)', ms: 'Paip PVC (Retail)' }, desc: { en: 'Per foot (min 2ft per pipe)', ms: 'Setiap kaki (min 2 kaki sebatang)' },
    unit: 'RM/ft', defaultRate: INKJET_DEFAULT_RATES['inkjet.finish.pipe.retail'],
  },
  {
    id: 'inkjet.finish.pipe.agent', calculator: 'inkjet', key: 'finish.pipe.agent', sheetLabel: 'Inkjet PVC pipe Agent (RM/ft, min 2ft)',
    title: { en: 'PVC Pipe (Agent)', ms: 'Paip PVC (Ejen)' }, desc: { en: 'Per foot (min 2ft per pipe)', ms: 'Setiap kaki (min 2 kaki sebatang)' },
    unit: 'RM/ft', defaultRate: INKJET_DEFAULT_RATES['inkjet.finish.pipe.agent'],
  },
  {
    id: 'inkjet.finish.pipe_cap.retail', calculator: 'inkjet', key: 'finish.pipe_cap.retail', sheetLabel: 'Inkjet PVC pipe caps Retail (RM per pipe, 2 caps)',
    title: { en: 'PVC Pipe Caps (Retail)', ms: 'Penutup Paip PVC (Retail)' }, desc: { en: 'Per pipe (2 caps)', ms: 'Setiap batang paip (2 penutup)' },
    unit: 'RM/pipe', defaultRate: INKJET_DEFAULT_RATES['inkjet.finish.pipe_cap.retail'],
  },
  {
    id: 'inkjet.finish.pipe_cap.agent', calculator: 'inkjet', key: 'finish.pipe_cap.agent', sheetLabel: 'Inkjet PVC pipe caps Agent (RM per pipe, 2 caps)',
    title: { en: 'PVC Pipe Caps (Agent)', ms: 'Penutup Paip PVC (Ejen)' }, desc: { en: 'Per pipe (2 caps)', ms: 'Setiap batang paip (2 penutup)' },
    unit: 'RM/pipe', defaultRate: INKJET_DEFAULT_RATES['inkjet.finish.pipe_cap.agent'],
  },
  {
    id: 'inkjet.finish.blank_std', calculator: 'inkjet', key: 'finish.blank_std', sheetLabel: 'Inkjet blank/pocket/fold Retail Tarp 380–510 (RM/sqft)',
    title: { en: 'White Space / Pocket (380–510)', ms: 'Ruang Putih / Poket (380–510)' }, desc: { en: 'Retail blank border (Agent −0.10)', ms: 'Sempadan kosong Retail (Ejen −0.10)' },
    unit: 'RM/sqft', defaultRate: INKJET_DEFAULT_RATES['inkjet.finish.blank_std'],
  },
  {
    id: 'inkjet.finish.blank_light', calculator: 'inkjet', key: 'finish.blank_light', sheetLabel: 'Inkjet blank/pocket/fold Retail 340 & Synthetic (RM/sqft)',
    title: { en: 'White Space / Pocket (340 / Syn)', ms: 'Ruang Putih / Poket (340 / Syn)' }, desc: { en: 'Retail blank border (Agent −0.10)', ms: 'Sempadan kosong Retail (Ejen −0.10)' },
    unit: 'RM/sqft', defaultRate: INKJET_DEFAULT_RATES['inkjet.finish.blank_light'],
  },
  {
    id: 'inkjet.tripod.retail', calculator: 'inkjet', key: 'tripod.retail', sheetLabel: 'Inkjet Tripod Stand Retail 1–3 pcs (RM/pc)',
    title: { en: 'Tripod Stand (Retail 1–3)', ms: 'Tripod Stand (Retail 1–3)' }, desc: { en: 'Standard Retail tripod stand', ms: 'Kadar biasa Retail' },
    unit: 'RM/pc', defaultRate: INKJET_DEFAULT_RATES['inkjet.tripod.retail'],
  },
  {
    id: 'inkjet.tripod.retail_bulk', calculator: 'inkjet', key: 'tripod.retail_bulk', sheetLabel: 'Inkjet Tripod Stand Retail 4+ pcs (RM/pc)',
    title: { en: 'Tripod Stand (Retail 4+)', ms: 'Tripod Stand (Retail 4+)' }, desc: { en: 'Retail bulk rate (> 3 pcs)', ms: 'Kadar borong Retail (> 3 unit)' },
    unit: 'RM/pc', defaultRate: INKJET_DEFAULT_RATES['inkjet.tripod.retail_bulk'],
  },
  {
    id: 'inkjet.tripod.agent', calculator: 'inkjet', key: 'tripod.agent', sheetLabel: 'Inkjet Tripod Stand Agent (RM/pc)',
    title: { en: 'Tripod Stand (Agent)', ms: 'Tripod Stand (Ejen)' }, desc: { en: 'Flat Agent tripod rate', ms: 'Kadar rata Ejen' },
    unit: 'RM/pc', defaultRate: INKJET_DEFAULT_RATES['inkjet.tripod.agent'],
  },

  // Inkjet Printing — Design Fees
  {
    id: 'inkjet.design.w1', calculator: 'inkjet', key: 'design.w1', sheetLabel: 'Inkjet Design W1: Wording 1C (RM)',
    title: { en: 'W1 — Wording 1C', ms: 'W1 — Tulisan 1C' }, desc: { en: 'Wording only, 1C (Black)', ms: 'Tulisan sahaja, 1 warna hitam' },
    unit: 'RM', defaultRate: INKJET_DEFAULT_RATES['inkjet.design.w1'],
  },
  {
    id: 'inkjet.design.w4', calculator: 'inkjet', key: 'design.w4', sheetLabel: 'Inkjet Design W4: Wording 4C (RM)',
    title: { en: 'W4 — Wording 4C', ms: 'W4 — Tulisan 4C' }, desc: { en: 'Wording only, 4C (CMYK)', ms: 'Tulisan sahaja, warna penuh CMYK' },
    unit: 'RM', defaultRate: INKJET_DEFAULT_RATES['inkjet.design.w4'],
  },
  {
    id: 'inkjet.design.ws', calculator: 'inkjet', key: 'design.ws', sheetLabel: 'Inkjet Design WS: Wording + Shape (RM)',
    title: { en: 'WS — Wording + Shape', ms: 'WS — Tulisan + Bentuk' }, desc: { en: 'Wording, shaping & resizing', ms: 'Tulisan, bentuk & ubah saiz' },
    unit: 'RM', defaultRate: INKJET_DEFAULT_RATES['inkjet.design.ws'],
  },
  {
    id: 'inkjet.design.wl', calculator: 'inkjet', key: 'design.wl', sheetLabel: 'Inkjet Design WL: Wording + Logo (RM)',
    title: { en: 'WL — Wording + Logo', ms: 'WL — Tulisan + Logo' }, desc: { en: 'Wording, shape & logo insert', ms: 'Tulisan, bentuk & masukkan logo' },
    unit: 'RM', defaultRate: INKJET_DEFAULT_RATES['inkjet.design.wl'],
  },
  {
    id: 'inkjet.design.fd', calculator: 'inkjet', key: 'design.fd', sheetLabel: 'Inkjet Design FD: Full Design (RM)',
    title: { en: 'FD — Full Design', ms: 'FD — Rekaan Penuh' }, desc: { en: 'Full layout from scratch', ms: 'Rekaan penuh dari mula' },
    unit: 'RM', defaultRate: INKJET_DEFAULT_RATES['inkjet.design.fd'],
  },
  {
    id: 'inkjet.design.dx', calculator: 'inkjet', key: 'design.dx', sheetLabel: 'Inkjet Design DX: Die-Cut Files & Process (RM)',
    title: { en: 'DX — Label Die-Cut File', ms: 'DX — Fail Die-Cut Label' }, desc: { en: 'Adding die cut files and process (Label Sticker)', ms: 'Menambah fail & proses die-cut (Stiker Label)' },
    unit: 'RM', defaultRate: INKJET_DEFAULT_RATES['inkjet.design.dx'],
  },

  // Inkjet Printing v2 — Fabric, Magnetic Sheet & Sticker High-Level Levers
  {
    id: 'inkjet.fabric.cut', calculator: 'inkjet', key: 'fabric.cut', sheetLabel: 'Inkjet Fabric Cut To Size (RM/sqft)',
    title: { en: 'Fabric — Cut To Size', ms: 'Kain — Potong Ikut Saiz' }, desc: { en: 'Pongee / Polymesh / Trafela (Retail & Agent)', ms: 'Pongee / Polymesh / Trafela (Retail & Ejen)' },
    unit: 'RM/sqft', defaultRate: INKJET_DEFAULT_RATES['inkjet.fabric.cut'],
  },
  {
    id: 'inkjet.fabric.sewn', calculator: 'inkjet', key: 'fabric.sewn', sheetLabel: 'Inkjet Fabric Stitching / Pocket (RM/sqft)',
    title: { en: 'Fabric — Stitching / Pocket / Tails', ms: 'Kain — Jahitan / Poket / Tali' }, desc: { en: 'All Round Stitching & Left Pocket + Tails', ms: 'Jahitan keliling & Poket Kiri + Tali' },
    unit: 'RM/sqft', defaultRate: INKJET_DEFAULT_RATES['inkjet.fabric.sewn'],
  },
  {
    id: 'inkjet.magnetic.cost', calculator: 'inkjet', key: 'magnetic.cost', sheetLabel: 'Inkjet Magnetic Sheet 0.8mm Base Cost (RM/sqft)',
    title: { en: 'Magnetic 0.8mm Base Cost', ms: 'Kos Asas Magnet 0.8mm' }, desc: { en: 'Multiplied by Retail / Agent factor, rounded to 5 sen', ms: 'Didarab faktor Retail / Ejen, dibundar 5 sen' },
    unit: 'RM/sqft', defaultRate: INKJET_DEFAULT_RATES['inkjet.magnetic.cost'],
  },
  {
    id: 'inkjet.magnetic.retail_mult', calculator: 'inkjet', key: 'magnetic.retail_mult', sheetLabel: 'Inkjet Magnetic Retail Multiplier (x)',
    title: { en: 'Magnetic Retail Multiplier', ms: 'Gandaan Retail Magnet' }, desc: { en: 'Default 2.2x → RM 4.60 / sqft', ms: 'Lalai 2.2x → RM 4.60 / kps' },
    unit: '×', step: '0.05', defaultRate: INKJET_DEFAULT_RATES['inkjet.magnetic.retail_mult'],
  },
  {
    id: 'inkjet.magnetic.agent_mult', calculator: 'inkjet', key: 'magnetic.agent_mult', sheetLabel: 'Inkjet Magnetic Agent Multiplier (x)',
    title: { en: 'Magnetic Agent Multiplier', ms: 'Gandaan Ejen Magnet' }, desc: { en: 'Default 1.9x → RM 4.00 / sqft', ms: 'Lalai 1.9x → RM 4.00 / kps' },
    unit: '×', step: '0.05', defaultRate: INKJET_DEFAULT_RATES['inkjet.magnetic.agent_mult'],
  },
  {
    id: 'inkjet.sticker.mk_retail_mult', calculator: 'inkjet', key: 'sticker.mk_retail_mult', sheetLabel: 'Inkjet Sticker Mirrorkote Retail Multiplier (x)',
    title: { en: 'Mirrorkote Retail Markup', ms: 'Gandaan Retail Mirrorkote' }, desc: { en: 'Standard Mirrorkote 13×19″ sheet multiplier', ms: 'Gandaan helaian Standard Mirrorkote 13×19″' },
    unit: '×', step: '0.05', defaultRate: INKJET_DEFAULT_RATES['inkjet.sticker.mk_retail_mult'],
  },
  {
    id: 'inkjet.sticker.uv_retail_mult', calculator: 'inkjet', key: 'sticker.uv_retail_mult', sheetLabel: 'Inkjet Label / Digital UV Retail Multiplier (x)',
    title: { en: 'Label / Digital UV Retail Markup', ms: 'Gandaan Retail Label / UV Digital' }, desc: { en: 'Digital UV & Inkjet Label Retail multiplier', ms: 'Gandaan Retail UV Digital & Label Inkjet' },
    unit: '×', step: '0.05', defaultRate: INKJET_DEFAULT_RATES['inkjet.sticker.uv_retail_mult'],
  },
  {
    id: 'inkjet.sticker.sheet_retail_mult', calculator: 'inkjet', tab: 'sticker', key: 'sticker.sheet_retail_mult', sheetLabel: 'Inkjet Sticker Sheet Retail Multiplier (x)',
    title: { en: 'Sticker Retail Markup', ms: 'Gandaan Retail Sticker' },
    desc: { en: 'Sticker page + Inkjet Wall, Window, Floor, Vehicle, Roadtax. Default 2.30x supplier cost, rounded to 5 sen', ms: 'Page Sticker + Inkjet Wall, Window, Lantai, Kenderaan, Roadtax. Lalai 2.30x kos pembekal, dibundar 5 sen' },
    unit: '×', step: '0.01', defaultRate: INKJET_DEFAULT_RATES['inkjet.sticker.sheet_retail_mult'],
  },

  // Legacy Banner keys (kept as fallbackOnly so existing Sheet rows & defaults.json stay intact)
  {
    id: 'banner.tarpaulin', calculator: 'banner', tab: 'inkjet', key: 'tarpaulin', sheetLabel: 'Tarpaulin (RM/sqft)',
    title: { en: 'Legacy Tarpaulin', ms: 'Tarpaulin (Lama)' }, desc: { en: 'Legacy banner.tarpaulin row', ms: 'Baris banner.tarpaulin lama' }, unit: 'RM/sqft', fallbackOnly: true,
  },
  {
    id: 'banner.bunting', calculator: 'banner', tab: 'inkjet', key: 'bunting', sheetLabel: 'Bunting (RM/sqft)',
    title: { en: 'Legacy Bunting', ms: 'Bunting (Lama)' }, desc: { en: 'Legacy banner.bunting row', ms: 'Baris banner.bunting lama' }, unit: 'RM/sqft', fallbackOnly: true,
  },
  {
    id: 'banner.mesh', calculator: 'banner', tab: 'inkjet', key: 'mesh', sheetLabel: 'Mesh Banner (RM/sqft)',
    title: { en: 'Legacy Mesh', ms: 'Mesh (Lama)' }, desc: { en: 'Legacy banner.mesh row', ms: 'Baris banner.mesh lama' }, unit: 'RM/sqft', fallbackOnly: true,
  },
  {
    id: 'banner.finish.eyelet', calculator: 'banner', tab: 'inkjet', key: 'finish.eyelet', sheetLabel: 'Eyelet charge per piece (RM)',
    title: { en: 'Legacy Eyelet', ms: 'Eyelet (Lama)' }, desc: { en: 'Legacy banner.finish.eyelet row', ms: 'Baris banner.finish.eyelet lama' }, unit: 'RM/pc', fallbackOnly: true,
  },
  {
    id: 'banner.finish.rope', calculator: 'banner', tab: 'inkjet', key: 'finish.rope', sheetLabel: 'Rope charge per piece (RM)',
    title: { en: 'Legacy Rope', ms: 'Tali (Lama)' }, desc: { en: 'Legacy banner.finish.rope row', ms: 'Baris banner.finish.rope lama' }, unit: 'RM/pc', fallbackOnly: true,
  },
  {
    id: 'banner.finish.pole_pocket', calculator: 'banner', tab: 'inkjet', key: 'finish.pole_pocket', sheetLabel: 'Pole pocket charge per piece (RM)',
    title: { en: 'Legacy Pole Pocket', ms: 'Poket Kayu (Lama)' }, desc: { en: 'Legacy banner.finish.pole_pocket row', ms: 'Baris banner.finish.pole_pocket lama' }, unit: 'RM/pc', fallbackOnly: true,
  },
  {
    id: 'banner.minimum', calculator: 'banner', tab: 'inkjet', key: 'minimum', sheetLabel: 'Minimum charge per piece (RM)',
    title: { en: 'Legacy Banner Min', ms: 'Min Banner (Lama)' }, desc: { en: 'Legacy banner.minimum row', ms: 'Baris banner.minimum lama' }, unit: 'RM', fallbackOnly: true,
  },

  // Legacy 50" roll Sticker keys: the old roll calculator is gone (Sticker page uses sticker-cost.ts).
  // Kept as fallbackOnly so the Google Sheet rows keep their ids.
  {
    id: 'sticker.white', calculator: 'sticker', key: 'white', sheetLabel: 'White sticker (RM/sqft)',
    title: { en: 'Legacy White Sticker', ms: 'White Sticker (Lama)' }, desc: { en: 'Standard print run', ms: 'Cetakan biasa' }, unit: 'RM/sqft', fallbackOnly: true,
  },
  {
    id: 'sticker.transparent', calculator: 'sticker', key: 'transparent', sheetLabel: 'Transparent sticker (RM/sqft)',
    title: { en: 'Legacy Transparent', ms: 'Transparent (Lama)' }, desc: { en: 'Clear adhesive film', ms: 'Pelekat lutsinar' }, unit: 'RM/sqft', fallbackOnly: true,
  },
  {
    id: 'sticker.mirror', calculator: 'sticker', key: 'mirror', sheetLabel: 'Mirrorkote sticker (RM/sqft)',
    title: { en: 'Legacy Mirrorkote', ms: 'Mirrorkote (Lama)' }, desc: { en: 'Gloss paper label', ms: 'Pelekat kertas berkilat' }, unit: 'RM/sqft', fallbackOnly: true,
  },
  {
    id: 'sticker.vinyl', calculator: 'sticker', key: 'vinyl', sheetLabel: 'Vinyl sticker (RM/sqft)',
    title: { en: 'Legacy Vinyl Sticker', ms: 'Vinyl Sticker (Lama)' }, desc: { en: 'Waterproof outdoor vinyl', ms: 'Vinyl kalis air' }, unit: 'RM/sqft', fallbackOnly: true,
  },
  {
    id: 'sticker.white_short', calculator: 'sticker', key: 'white_short', sheetLabel: 'White sticker short run (RM/sqft)',
    title: { en: 'Legacy White Sticker (Short Run)', ms: 'White Sticker (Larian Pendek) (Lama)' }, desc: { en: 'Used when roll length <= short-run limit', ms: 'Digunakan bila panjang gulungan <= had' }, unit: 'RM/sqft', fallbackOnly: true,
  },
  {
    id: 'sticker.short_run_max_in', calculator: 'sticker', key: 'short_run_max_in', sheetLabel: 'Short run max length (inch)',
    title: { en: 'Legacy Short Run Max Length', ms: 'Had Larian Pendek (Lama)' }, desc: { en: 'Cutoff roll length in inches', ms: 'Panjang gulungan dalam inci' }, unit: 'inch', integer: true, fallbackOnly: true,
  },
  {
    id: 'sticker.minimum', calculator: 'sticker', key: 'minimum', sheetLabel: 'Minimum charge (RM)',
    title: { en: 'Legacy Min Order Charge', ms: 'Caj Minimum Tempahan (Lama)' }, desc: { en: 'Minimum RM per sticker job', ms: 'Minimum RM setiap tempahan' }, unit: 'RM', fallbackOnly: true,
  },

  // Board UV add-on (Board 4×9 thickness matrix generated below)
  {
    id: 'board.uv', calculator: 'board', key: 'uv', sheetLabel: 'UV printed sticker on board (RM/sqft)',
    title: { en: 'UV Printed Sticker on Board', ms: 'UV Printed Sticker atas Board' },
    desc: { en: 'Added on top of the board rate below whenever UV finish is chosen.', ms: 'Ditambah atas kadar board di bawah bila kemasan UV dipilih.' },
    unit: 'RM/sqft',
  },

  // Signboard
  {
    id: 'signboard.base.acp', calculator: 'signboard', key: 'base.acp', sheetLabel: 'ACP Board (RM/sqft)',
    title: { en: 'ACP Board', ms: 'ACP Board' }, desc: { en: 'Aluminium Composite Panel', ms: 'Aluminium Composite Panel' }, unit: 'RM/sqft',
  },
  {
    id: 'signboard.base.metal', calculator: 'signboard', key: 'base.metal', sheetLabel: 'Metal Sheet (RM/sqft)',
    title: { en: 'Metal Sheet', ms: 'Metal Sheet' }, desc: { en: 'Painted / galvanized metal', ms: 'Kepingan logam / besi' }, unit: 'RM/sqft',
  },
  {
    id: 'signboard.base.acrylic', calculator: 'signboard', key: 'base.acrylic', sheetLabel: 'Acrylic Board (RM/sqft)',
    title: { en: 'Acrylic Board', ms: 'Acrylic Board' }, desc: { en: 'Rigid acrylic panel', ms: 'Papan akrilik' }, unit: 'RM/sqft',
  },
  {
    id: 'signboard.base.pvc', calculator: 'signboard', key: 'base.pvc', sheetLabel: 'PVC Foam Board (RM/sqft)',
    title: { en: 'PVC Foam Board', ms: 'PVC Foam Board' }, desc: { en: 'Lightweight indoor/outdoor PVC', ms: 'Papan PVC ringan' }, unit: 'RM/sqft',
  },
  {
    id: 'signboard.base.tarpaulin', calculator: 'signboard', key: 'base.tarpaulin', sheetLabel: 'Tarpaulin (RM/sqft)',
    title: { en: 'Tarpaulin', ms: 'Tarpaulin' }, desc: { en: 'Tensioned tarpaulin frame', ms: 'Bingkai tarpaulin' }, unit: 'RM/sqft',
  },
  {
    id: 'signboard.base.polycarbonate', calculator: 'signboard', key: 'base.polycarbonate', sheetLabel: 'Polycarbonate (RM/sqft)',
    title: { en: 'Polycarbonate', ms: 'Polycarbonate' }, desc: { en: 'Translucent polycarbonate sheet', ms: 'Papan polikarbonat' }, unit: 'RM/sqft',
  },
  {
    id: 'signboard.base.poly_lightbox', calculator: 'signboard', key: 'base.poly_lightbox', sheetLabel: 'Polycarbonate Lightbox 6mm (RM/sqft)',
    title: { en: 'Polycarbonate Lightbox 6mm', ms: 'Polycarbonate Lightbox 6mm' }, desc: { en: 'For Lightboard Plain / Colored Vinyl', ms: 'Untuk Lightboard Plain / Vinyl' }, unit: 'RM/sqft',
  },
  {
    id: 'signboard.lightbox_uv_package', calculator: 'signboard', key: 'lightbox_uv_package', sheetLabel: 'Lightboard UV 1200dpi package (RM/sqft)',
    title: { en: 'Lightboard UV 1200dpi Package', ms: 'Pakej Lightboard UV 1200dpi' }, desc: { en: 'All-in rate (frame & LED included)', ms: 'Pakej lengkap (bingkai & lampu)' }, unit: 'RM/sqft',
  },
  {
    id: 'signboard.minimum', calculator: 'signboard', key: 'minimum', sheetLabel: 'Minimum charge per unit (RM)',
    title: { en: 'Minimum Charge / Unit', ms: 'Caj Minimum / Unit' }, desc: { en: 'Floor price per signboard', ms: 'Harga lantai setiap papan tanda' }, unit: 'RM',
  },

  // Business Essentials
  {
    id: 'essentials.arch_file', calculator: 'essentials', key: 'arch_file', sheetLabel: 'Arch File (RM/pc)',
    title: { en: 'Arch File', ms: 'Arch File' }, desc: { en: 'Hardcover lever arch file', ms: 'Fail keras pejabat' }, unit: 'RM/pc',
  },
  {
    id: 'essentials.bill_book', calculator: 'essentials', key: 'bill_book', sheetLabel: 'Bill Book (RM/book)',
    title: { en: 'Bill Book', ms: 'Bill Book' }, desc: { en: 'NCR receipt / invoice book', ms: 'Buku bil / resit NCR' }, unit: 'RM/book',
  },
  {
    id: 'essentials.envelope', calculator: 'essentials', key: 'envelope', sheetLabel: 'Envelope (RM/pc)',
    title: { en: 'Envelope', ms: 'Sampul Surat (Envelope)' }, desc: { en: 'Custom printed envelope', ms: 'Sampul surat bercetak' }, unit: 'RM/pc',
  },
  {
    id: 'essentials.folder', calculator: 'essentials', key: 'folder', sheetLabel: 'Folder (RM/pc)',
    title: { en: 'Folder', ms: 'Folder' }, desc: { en: 'Presentation pocket folder', ms: 'Folder poket pembentangan' }, unit: 'RM/pc',
  },
  {
    id: 'essentials.hardcover_menu', calculator: 'essentials', key: 'hardcover_menu', sheetLabel: 'Hard Cover Menu (RM/pc)',
    title: { en: 'Hard Cover Menu', ms: 'Hard Cover Menu' }, desc: { en: 'Restaurant hardcover menu', ms: 'Menu kulit keras restoran' }, unit: 'RM/pc',
  },
  {
    id: 'essentials.minimum', calculator: 'essentials', key: 'minimum', sheetLabel: 'Business Essentials minimum charge (RM)',
    title: { en: 'Minimum Charge', ms: 'Caj Minimum' }, desc: { en: 'Applies to Essentials orders', ms: 'Untuk tempahan Essentials' }, unit: 'RM',
  },
  {
    id: 'essentials.bc_markup_pct', calculator: 'essentials', key: 'bc_markup_pct', sheetLabel: 'Business Card markup over WM supplier cost (%)',
    title: { en: 'Business Card Markup', ms: 'Markup Business Card' },
    desc: { en: 'Percentage added on top of supplier WM cost', ms: 'Peratus untung atas kos pembekal WM' },
    unit: '%', defaultRate: BC_DEFAULT_RATES['essentials.bc_markup_pct'],
  },
  {
    id: 'essentials.bc_min_markup', calculator: 'essentials', key: 'bc_min_markup', sheetLabel: 'Business Card minimum profit floor (RM)',
    title: { en: 'Min Profit Floor', ms: 'Untung Minimum' },
    desc: { en: 'Minimum RM added on small WM orders', ms: 'Minimum RM ditambah pada tempahan kecil' },
    unit: 'RM', defaultRate: BC_DEFAULT_RATES['essentials.bc_min_markup'],
  },
  {
    id: 'essentials.bc_design_1', calculator: 'essentials', key: 'bc_design_1', sheetLabel: 'Business Card design fee — 1 side (RM)',
    title: { en: 'Design Fee (1 Side)', ms: 'Caj Rekaan (1 Muka)' },
    desc: { en: 'One-sided business card artwork', ms: 'Rekaan kad perniagaan 1 muka' },
    unit: 'RM', defaultRate: BC_DEFAULT_RATES['essentials.bc_design_1'],
  },
  {
    id: 'essentials.bc_design_2', calculator: 'essentials', key: 'bc_design_2', sheetLabel: 'Business Card design fee — 2 sides (RM)',
    title: { en: 'Design Fee (2 Sides)', ms: 'Caj Rekaan (2 Muka)' },
    desc: { en: 'Double-sided business card artwork', ms: 'Rekaan kad perniagaan 2 muka' },
    unit: 'RM', defaultRate: BC_DEFAULT_RATES['essentials.bc_design_2'],
  },
  {
    id: 'essentials.business_card', calculator: 'essentials', key: 'business_card', sheetLabel: 'Business Card (RM/box)',
    title: { en: 'Business Card (Fallback)', ms: 'Business Card (Sandaran)' },
    desc: { en: 'Legacy fallback row; v95 uses markup settings above.', ms: 'Baris sandaran lama; v95 guna tetapan markup di atas.' },
    unit: 'RM/box', fallbackOnly: true,
  },

  // Quote
  {
    id: 'quote.validity_days', calculator: 'quote', key: 'validity_days', sheetLabel: 'Quotation validity (days)',
    title: { en: 'Quotation Validity', ms: 'Tempoh Sah Sebut Harga' }, desc: { en: 'Shown on WhatsApp & PDF quotes', ms: 'Dipaparkan dalam WhatsApp & PDF' }, unit: 'days', integer: true,
  },
]

const BOARD_MATRIX_CATALOG: AdminCatalogItem[] = BOARD_MATRIX_MATERIALS.flatMap((m) =>
  BOARD_MATRIX_THICKNESS.map((mm) => ({
    id: `board.${m.key}.${mm}`,
    calculator: 'board' as const,
    key: `${m.key}.${mm}`,
    sheetLabel: `${m.name} ${mm}mm (RM/sqft)`,
    title: { en: `${m.name} ${mm}mm`, ms: `${m.name} ${mm}mm` },
    desc: { en: 'Board rate per sqft', ms: 'Kadar papan per sqft' },
    unit: 'RM/sqft',
  })),
)

// Per-row Inkjet prices (client Admin layout). Defaults = what the old formula gives, so prices don't move.
const ROW_DEFAULTS = resolveInkjetConfig().rows
const RA = { retail: { en: 'Retail', ms: 'Retail' }, agent: { en: 'Agent', ms: 'Ejen' } } as const
function rowItem(id: string): AdminCatalogItem {
  const p = id.split('.') // inkjet.<group>.<a>.<b>[.<c>]
  const who = RA[p[p.length - 1] as 'retail' | 'agent']
  const nameOf = (list: readonly { code: string; name: string }[], code: string) => list.find((x) => x.code === code)?.name ?? code
  let en = id, ms = id, unit = 'RM/sqft'
  if (p[1] === 'print') {
    const tier = p[4] === 'lo' ? ['Below 11 sqft', 'Bawah 11 kps'] : ['11 sqft and above', '11 kps dan ke atas']
    const head = `${nameOf(PRINT_MATERIALS, p[3])} · ${nameOf(PRINT_INKS, p[2])}`
    en = `${head} · ${tier[0]} · ${who.en}`
    ms = `${head} · ${tier[1]} · ${who.ms}`
  } else if (id.endsWith('billboard_factor')) {
    en = 'Billboard White Space Factor'; ms = 'Faktor Ruang Putih Billboard'; unit = 'x'
  } else if (p[1] === 'ws') {
    const m = p[2] === 'default' ? 'Default' : nameOf(WS_MATERIALS, p[2])
    en = `White Space · ${m} · ${who.en}`
    ms = `Ruang Putih · ${m} · ${who.ms}`
  } else if (p[1] === 'fabric') {
    const f = nameOf(FABRIC_ROWS, p[2])
    en = `${f} · ${p[3] === 'cut' ? 'Cut To Size' : 'Other finishing'}`
    ms = `${f} · ${p[3] === 'cut' ? 'Potong Ikut Saiz' : 'Kemasan lain'}`
  } else if (p[1] === 'magnetic') {
    const tier = nameOf(MAGNETIC_UV_TIERS, p[3])
    en = `Magnetic UV Add-on · ${tier} · ${who.en}`
    ms = `Tambahan UV Magnet · ${tier} · ${who.ms}`
  }
  return {
    id, calculator: 'inkjet', key: id.slice('inkjet.'.length), sheetLabel: en,
    title: { en, ms }, desc: { en: '', ms: '' }, unit, defaultRate: ROW_DEFAULTS[id],
  }
}
const INKJET_ROW_CATALOG = Object.keys(ROW_DEFAULTS).map(rowItem)
function ADMIN_ROW_TITLE(base: string): { en: string; ms: string } {
  const it = [...STATIC_CATALOG, ...INKJET_ROW_CATALOG].find((i) => i.id === base || i.id === `${base}.retail`)
  const strip = (t: string) => t.replace(/ · (Retail|Ejen)$| \((Retail|Ejen)\)$/, '')
  return it ? { en: strip(it.title.en), ms: strip(it.title.ms) } : { en: base, ms: base }
}
const COST_LABEL = { supplier: ['Supplier cost', 'Kos pembekal'], material: ['Material cost', 'Kos bahan'], ink: ['Ink / labour', 'Dakwat / upah'], transport: ['Transport cost', 'Kos pengangkutan'] } as const
// Staff-only costs (Total cost / Margin % in Admin); fallbackOnly keeps them out of the filled/total badges.
const INKJET_COST_CATALOG: AdminCatalogItem[] = [...INKJET_COST_KEYS].map(([id, d]) => {
  const field = id.slice(id.lastIndexOf('.') + 1) as keyof typeof COST_LABEL
  const of = ADMIN_ROW_TITLE(id.slice(0, id.indexOf('.cost.')))
  const [en, ms] = COST_LABEL[field]
  return {
    id, calculator: 'inkjet', key: id.slice('inkjet.'.length), sheetLabel: `${en} · ${of.en}`,
    title: { en: `${en} · ${of.en}`, ms: `${ms} · ${of.ms}` }, desc: { en: 'Staff only, for margin', ms: 'Staf sahaja, untuk margin' },
    unit: 'RM', step: '0.0001', defaultRate: d, fallbackOnly: true,
  }
})
// Old formula keys: per-row prices fall back to them, so they still work, but the Admin shows them as legacy.
const LEGACY_INKJET = /^inkjet\.(rate\.|mat\.|agent_disc\.|finish\.blank_|fabric\.(cut|sewn)$)/

export const ADMIN_CATALOG: readonly AdminCatalogItem[] = [
  ...STATIC_CATALOG.map((item) => (LEGACY_INKJET.test(item.id) ? { ...item, fallbackOnly: true } : item)),
  ...INKJET_ROW_CATALOG,
  ...INKJET_COST_CATALOG,
  ...BOARD_MATRIX_CATALOG,
]

export const ADMIN_CATALOG_BY_ID: ReadonlyMap<string, AdminCatalogItem> = new Map(
  ADMIN_CATALOG.map((item) => [item.id, item]),
)

export function catalogItemsFor(category: AdminCategoryId, includeFallback = false): AdminCatalogItem[] {
  return ADMIN_CATALOG.filter(
    (item) => (item.tab ?? item.calculator) === category && (includeFallback || !item.fallbackOnly),
  )
}

/**
 * Merges live Google Sheet rows with the known calculator catalog so every product is ready to edit,
 * while preserving any unknown/extra rows from the Sheet untouched.
 */
export function buildAdminDraft(sheetRows: AdminRow[]): AdminDraftRow[] {
  const byId = new Map<string, AdminRow>()
  for (const row of sheetRows) {
    const id = rowFullKey(row)
    if (id) byId.set(id, row)
  }

  const out: AdminDraftRow[] = []
  const seen = new Set<string>()

  for (const item of ADMIN_CATALOG) {
    seen.add(item.id)
    const existing = byId.get(item.id)
    if (existing) {
      out.push({
        ...existing,
        rateText: existing.rate === null ? '' : String(existing.rate),
        inSheet: true,
      })
    } else {
      out.push({
        calculator: item.calculator,
        key: item.key,
        label: item.sheetLabel,
        rate: null,
        rateText: '',
        note: '',
        inSheet: false,
      })
    }
  }

  // Keep any extra/custom Sheet rows not in our built-in catalog so nothing is ever lost.
  for (const row of sheetRows) {
    const id = rowFullKey(row)
    if (!id || seen.has(id)) continue
    seen.add(id)
    out.push({
      ...row,
      rateText: row.rate === null ? '' : String(row.rate),
      inSheet: true,
    })
  }

  return out
}

/**
 * Returns only rows that genuinely need to be written to Google Sheet:
 * - Existing Sheet rows whose rate, label, or note changed
 * - Catalog slots not yet in Sheet ONLY if the user typed a rate or note
 * - Explicitly added custom rows
 */
export function diffAdminDraft(originalRows: AdminRow[], draftRows: AdminDraftRow[]): AdminRow[] {
  const origById = new Map(originalRows.map((r) => [rowFullKey(r), r]))
  const changed: AdminRow[] = []

  for (const row of draftRows) {
    const id = rowFullKey(row)
    if (!id) continue
    const prev = origById.get(id)
    const clean: AdminRow = {
      calculator: row.calculator,
      key: row.key,
      label: row.label,
      rate: row.rate,
      note: row.note,
    }
    if (!prev) {
      if (row.isCustomNew || row.rate !== null || row.note.trim() !== '') {
        changed.push(clean)
      }
      continue
    }
    if (prev.rate !== row.rate || prev.label !== row.label || prev.note !== row.note) {
      changed.push(clean)
    }
  }

  return changed
}

/** Returns IDs of draft rows whose rateText is non-empty and invalid (negative or NaN). */
export function findInvalidDraftIds(draftRows: AdminDraftRow[]): Set<string> {
  const invalid = new Set<string>()
  for (const row of draftRows) {
    if (!parseRateInput(row.rateText).valid) {
      invalid.add(rowFullKey(row))
    }
  }
  return invalid
}
