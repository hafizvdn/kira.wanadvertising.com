import type { ReactNode, RefObject } from 'react'
import {
  isBannerFamily, isEyeletFinish, type InkjetCategorySlug, type InkjetDerived, type InkjetSpecState,
} from '@/lib/pricing/inkjet'
import { buildInkjetSpecLine } from './copy-preview'

interface PreviewProps {
  state: InkjetSpecState
  d: InkjetDerived
  expanded?: boolean
  svgRef?: RefObject<SVGSVGElement | null>
}

function trimKnife(kx: number, ky: number, deg: number, key: string) {
  return (
    <g key={key} transform={`translate(${kx} ${ky}) rotate(${deg})`}>
      <path d="M0 0L9 -3L9 3Z" fill="#e2e8f0" stroke="#64748b" strokeWidth="0.7" />
      <rect x="9" y="-2.6" width="7" height="5.2" rx="1.4" fill="#334155" />
    </g>
  )
}

function wireCurl(cx: number, yy: number, dir: number, len: number, key: string) {
  return (
    <g key={key}>
      <path
        d={`M${cx} ${yy} C${cx + 7} ${yy + dir * len * 0.35} ${cx - 7} ${yy + dir * len * 0.65} ${cx - 4} ${yy + dir * len}`}
        fill="none" stroke="#64748b" strokeWidth="1.3"
      />
      <path
        d={`M${cx} ${yy} C${cx - 7} ${yy + dir * len * 0.35} ${cx + 7} ${yy + dir * len * 0.65} ${cx + 4} ${yy + dir * len}`}
        fill="none" stroke="#64748b" strokeWidth="1.3"
      />
    </g>
  )
}

function waveString(x0: number, y0: number, dx: number, lp: number, key: string) {
  const amp = Math.min(5, lp * 0.06)
  const seg = Math.max(2, Math.round(lp / 22))
  let path = `M${x0} ${y0}`
  for (let k = 1; k <= seg; k++) {
    const t = k / seg
    const tm = (k - 0.5) / seg
    path += ` Q${x0 + dx * lp * tm} ${y0 + amp * (k % 2 ? 1 : -1)} ${x0 + dx * lp * t} ${y0}`
  }
  return <path key={key} d={path} fill="none" stroke="#15803d" strokeWidth="1.8" strokeLinecap="round" />
}

export function InkjetPreviewSvg({ state, d, expanded, svgRef }: PreviewProps) {
  if (!d.sizeValid || !d.unitObj) {
    return (
      <div className="flex h-56 flex-col items-center justify-center rounded-xl border border-dashed border-border/80 bg-muted/20 px-6 text-center">
        <p className="text-xs font-medium text-muted-foreground">
          Enter unit, width, and height to see the live to-scale preview.
        </p>
      </div>
    )
  }

  const u = d.unitObj.inchesPerUnit
  const fmtU = (val: number) => `${+val.toFixed(2)} ${d.unitObj?.abbr ?? ''}`
  const f = d.effectiveFinishing
  const isFabric = state.category === 'Fabric'
  const isMagnetic = state.category === 'Magnetic Sheet'
  const isSheet = d.sticker.isSheetMode
  const minBoard = !isSheet ? d.minOrderBoard : null

  const W = 540
  const H = expanded ? 390 : isSheet ? 340 : 290
  const padL = d.wsTopIn > 0 ? 102 : 70
  const padT = f.includes('Wire') ? 48 : 34
  const hideMan = isSheet || Boolean(minBoard)
  const gap = hideMan ? 0 : 36
  const lab = hideMan ? 24 : 48
  const MAN = hideMan ? 0 : 60
  const MW = hideMan ? 0 : 18

  const trip = state.category === 'Bunting' && d.tripodQty > 0
  const lift = trip ? 18 : 0
  const wI = minBoard
    ? minBoard.bwIn
    : isSheet
      ? d.sheetGeom.sheetWMm / 25.4
      : d.widthIn + 2 * d.wsSideIn
  const hI = minBoard
    ? minBoard.bhIn
    : isSheet
      ? d.sheetGeom.sheetHMm / 25.4
      : d.heightIn + 2 * d.wsTopIn
  const tall = Math.max(hI + lift, MAN || 1)
  const sc = Math.min((W - padL - gap - lab - 12) / (wI + MW), (H - padT - 38) / tall)

  const bw = Math.max(10, wI * sc)
  const bh = Math.max(10, hI * sc)
  const grp = bw + gap + MW * sc
  const x = padL + (W - padL - lab - 12 - grp) / 2
  const gy = padT + (H - padT - 38 + tall * sc) / 2
  const y = gy - bh - lift * sc
  const mx = x + bw + gap
  const mh = MAN * sc
  const mw = MW * sc

  const wsPx = d.wsTopIn * sc
  const wsSidePx = d.wsSideIn * sc
  const isWood = f.startsWith('Wood')
  const isPvc = f.startsWith('PVC Pipe')
  const isCut = f === 'Cut To Size' && !isSheet && !minBoard
  const shape = f.includes('Swallowtail') ? 'sw' : f.includes('Pointed') ? 'pt' : ''
  const sd = shape ? Math.min(bh * 0.22, bw * 0.5) : 0

  const labelTxt = state.category.toUpperCase()
  const innerH = bh - 2 * wsPx
  const fontSize = Math.max(7, Math.min(18, innerH * 0.2, (bw - 2 * wsSidePx - 10) / (labelTxt.length * 0.68)))

  // Sticker surface textures & folded peel corner
  const isStickerSurface = state.category === 'Sticker' && !isSheet && !minBoard && Boolean(d.effectiveMaterial)
  const matName = d.effectiveMaterial
  const isOwvTex = /One Way/i.test(matName)
  const isFoilTex = matName.startsWith('Coarse')
  const isClearTex = /Clear|Transparent/i.test(matName)
  const isBlackBack = /Black Back/i.test(matName)
  const isGreyBack = /Grey Back/i.test(matName)
  const foldSz = isStickerSurface ? Math.max(12, Math.min(32, Math.min(bw, bh) * 0.16)) : 0
  const stickerFill = isOwvTex
    ? 'url(#inkjet-owv-dots)'
    : isFoilTex
      ? 'url(#inkjet-foil-grad)'
      : isClearTex
        ? 'url(#inkjet-clear-grad)'
        : isMagnetic && d.effectivePrintType !== 'UV Ink 1200 Dpi'
          ? '#64748b'
          : '#ffffff'

  // Build product shape points if Swallowtail / Pointed / Sticker peeled corner
  const polyPoints = shape === 'sw'
    ? `${x},${y} ${x + bw},${y} ${x + bw},${y + bh} ${x + bw / 2},${y + bh - sd} ${x},${y + bh}`
    : shape === 'pt'
      ? `${x},${y} ${x + bw},${y} ${x + bw},${y + bh - sd} ${x + bw / 2},${y + bh} ${x},${y + bh - sd}`
      : isStickerSurface
        ? `${x},${y} ${x + bw},${y} ${x + bw},${y + bh - foldSz} ${x + bw - foldSz},${y + bh} ${x},${y + bh}`
        : ''

  // Sheet Layout SVG cells
  let sheetCellsNode: ReactNode = null
  if (isSheet) {
    const { sheetWMm, sheetHMm, marginMm, usableWMm, usableHMm, gapMm } = d.sheetGeom
    const cc = d.sheetCapacity
    const shown = d.qtyValid ? Math.min(d.qtyNum, cc.cap) : cc.cap
    const ox = marginMm + (usableWMm - (cc.cols * cc.effWMm + Math.max(0, cc.cols - 1) * gapMm)) / 2
    const oy = marginMm + (usableHMm - (cc.rows * cc.effHMm + Math.max(0, cc.rows - 1) * gapMm)) / 2
    const sx = bw / sheetWMm
    const sy = bh / sheetHMm
    const cellRects: ReactNode[] = []
    if (!d.sticker.isMixedShape && cc.cap > 0 && cc.cap <= 2500) {
      let n = 0
      for (let j = 0; j < cc.rows; j++) {
        for (let i = 0; i < cc.cols; i++) {
          const rx = x + (ox + i * (cc.effWMm + gapMm)) * sx
          const ry = y + (oy + j * (cc.effHMm + gapMm)) * sy
          const rw = cc.effWMm * sx
          const rh = cc.effHMm * sy
          const active = n++ < shown
          cellRects.push(
            <rect
              key={`c-${j}-${i}`}
              x={rx} y={ry} width={rw} height={rh}
              fill={active ? '#facc15' : '#fef3c7'}
              stroke={active ? '#b45309' : '#e5d9a8'}
              strokeWidth="0.6"
            />,
          )
        }
      }
    }
    const subTag = d.sticker.isFstd
      ? (d.sticker.isVehicleDieCut
          ? (d.sticker.isRoadtax
              ? (d.sticker.sub === 'Kiss-Cut Singles' ? ' · kiss-cut singles' : ' · cut to size')
              : d.sticker.isTransferTape ? ' · die-cut + transfer tape' : ' · die-cut pages')
          : d.sticker.sub === 'Kiss-Cut Singles' ? ' · individual pieces' : ' · cut to size')
      : ''
    const badgeTop = d.sticker.isMixedShape ? `${d.qtyValid ? d.qtyNum : 0} sheets A4` : `${shown} pcs`
    const badgeSub = d.sticker.isMixedShape ? 'mixed shapes' : `capacity ${cc.cap}${subTag}`
    const badgeW = Math.min(bw - 8, Math.max(118, Math.max(badgeTop.length, badgeSub.length) * 6.4 + 24))
    sheetCellsNode = (
      <g>
        <rect
          x={x + marginMm * sx} y={y + marginMm * sy}
          width={usableWMm * sx} height={usableHMm * sy}
          fill="none" stroke="#d6a43a" strokeWidth="1" strokeDasharray="4 3"
        />
        {cellRects}
        <g transform={`translate(${x + bw / 2} ${y + bh / 2})`}>
          <rect
            x={-badgeW / 2} y={-20} width={badgeW} height={40} rx="10"
            fill="#ffffff" stroke="#facc15" strokeWidth="2"
          />
          <text y="-3" textAnchor="middle" fill="#18181b" fontSize="11.5" fontWeight="700">{badgeTop}</text>
          <text y="11" textAnchor="middle" fill="#52525b" fontSize="9.5" fontWeight="500">{badgeSub}</text>
        </g>
      </g>
    )
  }

  // Minimum-Order Board tiles
  let minBoardNode: ReactNode = null
  if (minBoard) {
    const sx = bw / minBoard.bwIn
    const sy = bh / minBoard.bhIn
    const uvp = !(isMagnetic && d.effectivePrintType !== 'UV Ink 1200 Dpi')
    const tiles: ReactNode[] = []
    for (let n = 0; n < minBoard.shown; n++) {
      const i = n % minBoard.cols
      const j = Math.floor(n / minBoard.cols)
      const tx = x + (i * d.chargedWidthIn + (d.chargedWidthIn - d.widthIn) / 2) * sx
      const ty = y + (j * d.chargedHeightIn + (d.chargedHeightIn - d.heightIn) / 2) * sy
      tiles.push(
        <rect
          key={`mb-${n}`}
          x={tx} y={ty} width={d.widthIn * sx} height={d.heightIn * sy}
          fill={uvp ? '#ffffff' : '#6b7280'}
          stroke={uvp ? '#b45309' : '#374151'}
          strokeWidth="0.9"
        />,
      )
    }
    minBoardNode = (
      <g>
        <rect x={x} y={y} width={bw} height={bh} fill="#cbd0d6" stroke="#6b7280" strokeWidth="1.2" />
        {tiles}
      </g>
    )
  }

  // Eyelets
  const eyeletDots: ReactNode[] = []
  if (!isSheet && !minBoard && isEyeletFinish(f)) {
    const ecn = d.eyeletLayout
    const es = Math.max(2.5, Math.min(8, sc * 0.75, bw / 5, bh / 5))
    const r = es / 2
    const ix = Math.min(Math.max(r + 2, Math.min(bw / 4, sc)), bw / 2 - r)
    const iy = Math.min(Math.max(r + 2, Math.min(bh / 4, sc)), bh / 2 - r)
    const addRow = (n: number, ey: number, prefix: string) => {
      const cap = Math.min(n, 40)
      for (let k = 0; k < cap; k++) {
        const ex = cap === 1 ? x + bw / 2 : x + ix + ((bw - 2 * ix) * k) / (cap - 1)
        eyeletDots.push(
          <circle key={`${prefix}-${k}`} cx={ex} cy={ey} r={r} fill="#e2e8f0" stroke="#64748b" strokeWidth={Math.max(0.8, r * 0.35)} />,
        )
      }
    }
    const addCol = (n: number, ex: number, prefix: string) => {
      const cap = Math.min(n, 40)
      for (let k = 0; k < cap; k++) {
        const ey = y + iy + ((bh - 2 * iy) * (k + 1)) / (cap + 1)
        eyeletDots.push(
          <circle key={`${prefix}-${k}`} cx={ex} cy={ey} r={r} fill="#e2e8f0" stroke="#64748b" strokeWidth={Math.max(0.8, r * 0.35)} />,
        )
      }
    }
    addRow(ecn.t, y + iy, 'et')
    addRow(ecn.b, y + bh - iy, 'eb')
    addCol(ecn.l, x + ix, 'el')
    addCol(ecn.r, x + bw - ix, 'er')
  }

  // Rod coordinates
  const rodTh = Math.max(5, Math.min(12, 1.1 * sc))
  const rodEx = Math.max(6, Math.min(16, 1.4 * sc))
  const rodColor = isPvc ? '#9ca3af' : '#a16207'
  const rodEnd = isPvc ? '#d1d5db' : '#d6a46a'

  // String visuals
  const stringNodes: ReactNode[] = []
  if (!isSheet && !minBoard && f.includes('String')) {
    const nIn = d.stringWithFold ? Math.min(d.stringCount, 2) : 0
    const nOut = Math.min(Math.max(0, d.stringCount - nIn), 6)
    const lp = Math.min(bw * 1.15, d.stringLengthFt * 12 * sc)
    const y0 = y + bh + 11
    if (d.stringWithFold) {
      const fi = Math.max(3, Math.min(bw / 6, bh / 6, sc))
      const tp = Math.min(55, Math.max(10, d.stringOutsideFt * 12 * sc))
      for (let k = 0; k < nIn; k++) {
        const yy = k ? y + bh - fi : y + fi
        stringNodes.push(
          <line key={`sf-${k}`} x1={x} y1={yy} x2={x + bw} y2={yy} stroke="#16a34a" strokeWidth="2.4" strokeLinecap="round" />,
          waveString(x, yy, -1, tp, `sfl-${k}`),
          waveString(x + bw, yy, 1, tp, `sfr-${k}`),
        )
      }
    }
    for (let k = 0; k < nOut; k++) {
      stringNodes.push(waveString(x + bw / 2 - lp / 2, y0 + k * 4.5, 1, lp, `so-${k}`))
    }
    stringNodes.push(
      <text key="stxt" x={x + bw / 2} y={y0 + nOut * 4.5 + 11} fontSize="9.5" fontWeight="700" fill="#15803d" textAnchor="middle">
        {`${d.stringCount} × ${+d.stringLengthFt.toFixed(1)} ft${d.stringWithFold ? ' total' : ' string'}`}
      </text>,
    )
  }

  // Contextual preview caption (sheet / panel / min board / plot cut)
  let previewCaption = ''
  if (minBoard) {
    previewCaption = `Minimum order ${minBoard.pminSqft} sqft: shown on a ${+(Math.min(minBoard.bhIn, minBoard.bwIn) / 12).toFixed(2)}ft × ${+(Math.max(minBoard.bhIn, minBoard.bwIn) / 12).toFixed(2)}ft board${
      minBoard.shown < d.qtyNum ? ` (${minBoard.shown} of ${d.qtyNum} pcs shown).` : '.'
    }`
  } else if (d.panelSplit) {
    previewCaption = `${d.panelSplit.count} panels, ${fmtU(d.panelSplit.panelWIn / u)} × ${fmtU(d.panelSplit.panelHIn / u)} each. Red dashed line: join.`
  } else if (d.plotCutValid && !isSheet) {
    previewCaption = `Dashed red box: plot cut area ${+d.plotCutWNum.toFixed(2)} × ${+d.plotCutHNum.toFixed(2)} ${d.unitObj.abbr}, centred on the sticker.`
  } else if (d.sticker.isSlMode) {
    previewCaption = `Dashed line: safe zone ${fmtU(d.sheetGeom.usableWMm / 25.4 / u)} × ${fmtU(d.sheetGeom.usableHMm / 25.4 / u)} · Gap ${fmtU(d.sheetGeom.gapMm / 25.4 / u)} (Die Cut)`
  }

  const dimTopLabel = minBoard
    ? fmtU(minBoard.bwIn / u)
    : isSheet
      ? fmtU(d.sheetGeom.sheetWMm / 25.4 / u)
      : fmtU(d.widthNum)
  const dimLeftLabel = minBoard
    ? fmtU(minBoard.bhIn / u)
    : isSheet
      ? fmtU(d.sheetGeom.sheetHMm / 25.4 / u)
      : d.wsTopIn > 0
        ? `${fmtU(d.heightNum)} print`
        : fmtU(d.heightNum)

  return (
    <div className="space-y-2">
      <svg
        ref={svgRef}
        viewBox={`0 0 ${W} ${H}`}
        className={expanded ? 'mx-auto block h-auto max-h-[65vh] w-full' : 'mx-auto block h-auto max-h-[340px] w-full'}
        role="img"
        aria-label={`${state.category} to-scale preview`}
      >
        <defs>
          <pattern id="inkjet-ws-hatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="8" height="8" fill="#ffffff" />
            <line x1="0" y1="0" x2="0" y2="8" stroke="#e2e8f0" strokeWidth="3.5" />
          </pattern>
          <pattern id="inkjet-owv-dots" width="7" height="7" patternUnits="userSpaceOnUse">
            <rect width="7" height="7" fill="#e4e4e0" />
            <circle cx="3.5" cy="3.5" r="1.6" fill="#fafaf7" />
          </pattern>
          <linearGradient id="inkjet-foil-grad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#c4c9ce" />
            <stop offset="25%" stopColor="#f4f6f7" />
            <stop offset="50%" stopColor="#a9afb5" />
            <stop offset="75%" stopColor="#eef0f2" />
            <stop offset="100%" stopColor="#b4bac0" />
          </linearGradient>
          <linearGradient id="inkjet-clear-grad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#e8f1f8" />
            <stop offset="40%" stopColor="#f9fcfe" />
            <stop offset="70%" stopColor="#dbe8f2" />
            <stop offset="100%" stopColor="#f5fafd" />
          </linearGradient>
          <linearGradient id="inkjet-fold-grad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={isBlackBack ? '#2e2e2e' : isGreyBack ? '#9aa09a' : '#f3f3f0'} />
            <stop offset="100%" stopColor={isBlackBack ? '#0b0b0b' : isGreyBack ? '#6b706b' : '#d2d2cc'} />
          </linearGradient>
        </defs>

        {/* Ground line */}
        <line x1={x - 14} y1={gy} x2={hideMan ? x + bw + 14 : mx + mw + 16} y2={gy} stroke="#d6d3cb" strokeWidth="2" strokeLinecap="round" />

        {/* Behind layer: Tripod stand */}
        {!hideMan && trip && (() => {
          const px = x + bw / 2
          const top = y - Math.max(4, 2 * sc)
          const lw = Math.max(2, Math.min(4, 0.9 * sc))
          const cb = Math.max(10, 7 * sc)
          const lg = Math.max(14, 12 * sc)
          const hub = gy - Math.max(10, 9 * sc)
          return (
            <g stroke="#334155" fill="#334155">
              <line x1={px} y1={top} x2={px} y2={hub} strokeWidth={lw} />
              <rect x={px - cb} y={top - lw} width={cb * 2} height={lw * 1.6} rx={lw / 2} stroke="none" />
              <line x1={px} y1={hub} x2={px - lg} y2={gy} strokeWidth={lw} />
              <line x1={px} y1={hub} x2={px + lg} y2={gy - lw} strokeWidth={lw} />
              <line x1={px} y1={hub} x2={px + lg * 0.15} y2={gy + 2} strokeWidth={lw} />
            </g>
          )
        })()}

        {/* Behind layer: Wood / PVC rods */}
        {!hideMan && (isWood || isPvc) && [y, y + bh - sd].map((yy, idx) => (
          <g key={`rod-b-${idx}`}>
            <rect x={x - rodEx} y={yy - rodTh / 2} width={bw + 2 * rodEx} height={rodTh} fill={rodColor} />
            <ellipse cx={x - rodEx} cy={yy} rx={rodTh / 4} ry={rodTh / 2} fill={rodEnd} stroke={rodColor} strokeWidth="0.6" />
            <ellipse cx={x + bw + rodEx} cy={yy} rx={rodTh / 4} ry={rodTh / 2} fill={rodEnd} stroke={rodColor} strokeWidth="0.6" />
          </g>
        ))}

        {/* Main body: Min-Order Board OR Sheet OR Product */}
        {minBoard ? (
          minBoardNode
        ) : (
          <>
            {polyPoints ? (
              <polygon
                points={polyPoints}
                fill={stickerFill}
                stroke={isCut ? '#475569' : '#94a3b8'}
                strokeWidth="1.2"
                strokeDasharray={isCut ? '4 2' : undefined}
              />
            ) : (
              <rect
                x={x} y={y} width={bw} height={bh}
                fill={isSheet ? '#ffffff' : stickerFill}
                stroke={isCut ? '#475569' : '#94a3b8'}
                strokeWidth="1.2"
                strokeDasharray={isCut ? '4 2' : undefined}
              />
            )}

            {isSheet ? (
              sheetCellsNode
            ) : (
              <>
                {/* White space / Pocket bands */}
                {d.wsTopIn > 0 && (
                  <g>
                    <rect
                      x={x} y={y} width={bw} height={wsPx}
                      fill={d.isPocketBand ? '#f1f5f9' : 'url(#inkjet-ws-hatch)'}
                      stroke="#94a3b8" strokeWidth="0.6" strokeDasharray="3 2"
                    />
                    <rect
                      x={x} y={y + bh - wsPx} width={bw} height={wsPx}
                      fill={d.isPocketBand ? '#f1f5f9' : 'url(#inkjet-ws-hatch)'}
                      stroke="#94a3b8" strokeWidth="0.6" strokeDasharray="3 2"
                    />
                    {d.wsSideIn > 0 && (
                      <>
                        <rect
                          x={x} y={y + wsPx} width={wsSidePx} height={Math.max(0, bh - 2 * wsPx)}
                          fill={d.isPocketBand ? '#f1f5f9' : 'url(#inkjet-ws-hatch)'}
                          stroke="#94a3b8" strokeWidth="0.6" strokeDasharray="3 2"
                        />
                        <rect
                          x={x + bw - wsSidePx} y={y + wsPx} width={wsSidePx} height={Math.max(0, bh - 2 * wsPx)}
                          fill={d.isPocketBand ? '#f1f5f9' : 'url(#inkjet-ws-hatch)'}
                          stroke="#94a3b8" strokeWidth="0.6" strokeDasharray="3 2"
                        />
                      </>
                    )}
                  </g>
                )}

                {/* Combined pocket inner dashed frame */}
                {d.combinedPocketIn > 0 && (() => {
                  const q = Math.min(d.combinedPocketIn * sc, bw / 3, bh / 3)
                  return (
                    <rect
                      x={x + q} y={y + q} width={Math.max(0, bw - 2 * q)} height={Math.max(0, bh - 2 * q)}
                      fill="none" stroke="#64748b" strokeWidth="1.1" strokeDasharray="5 3"
                    />
                  )
                })()}

                {/* Banner family 1" fold inner dashed line */}
                {isBannerFamily(state.category) && f && f !== 'Cut To Size' && (() => {
                  const fi = Math.max(3, Math.min(bw / 6, bh / 6, sc))
                  return (
                    <rect
                      x={x + fi} y={y + fi} width={Math.max(0, bw - 2 * fi)} height={Math.max(0, bh - 2 * fi)}
                      fill="none" stroke="#00000040" strokeWidth="1" strokeDasharray="4 3"
                    />
                  )
                })()}

                {/* Fabric stitching / left pocket + 2 tails */}
                {isFabric && f === 'All Round Stitching' && (
                  <rect
                    x={x + 3} y={y + 3} width={Math.max(0, bw - 6)} height={Math.max(0, bh - 6)}
                    fill="none" stroke="#6b7280" strokeWidth="1" strokeDasharray="4 3"
                  />
                )}
                {isFabric && /^(\d)in Pocket/.test(f) && (() => {
                  const pm = /^(\d)in Pocket/.exec(f)!
                  const pw = Math.max(6, Math.min(bw * 0.25, Number(pm[1]) * sc))
                  const cx = x + pw / 2
                  const by = y + bh
                  const tailLen = Math.max(12, Math.min(20, sc * 4))
                  return (
                    <g>
                      <rect x={x} y={y} width={pw} height={bh} fill="#0000000e" />
                      <line x1={x + pw} y1={y} x2={x + pw} y2={y + bh} stroke="#6b7280" strokeWidth="1.2" strokeDasharray="4 3" />
                      <text
                        x={cx} y={y + bh / 2} fontSize="8.5" fill="#6b7280" textAnchor="middle"
                        transform={`rotate(-90 ${cx} ${y + bh / 2})`}
                      >
                        {pm[1]}in pocket
                      </text>
                      {f.includes('Tails') && [-1, 1].map((dir) => {
                        const path = `M${cx} ${by} C${cx + dir * 4} ${by + tailLen * 0.3} ${cx + dir * 16} ${by + tailLen * 0.6} ${cx + dir * 12} ${by + tailLen}`
                        return (
                          <g key={`tail-${dir}`}>
                            <path d={path} fill="none" stroke="#a8a29e" strokeWidth="5.5" strokeLinecap="round" />
                            <path d={path} fill="none" stroke="#f5f2ea" strokeWidth="3.5" strokeLinecap="round" />
                          </g>
                        )
                      })}
                    </g>
                  )
                })()}

                {/* Frosted Plot Cut dashed red box */}
                {d.plotCutValid && (() => {
                  const fitN = d.plotCutWNum <= d.widthNum + 1e-9 && d.plotCutHNum <= d.heightNum + 1e-9
                  const pw = (fitN ? d.plotCutWNum : d.plotCutHNum) * u * sc
                  const ph = (fitN ? d.plotCutHNum : d.plotCutWNum) * u * sc
                  return (
                    <rect
                      x={x + (bw - pw) / 2} y={y + (bh - ph) / 2} width={pw} height={ph}
                      fill="rgba(225,29,72,0.14)" stroke="#e11d48" strokeWidth="1.8" strokeDasharray="5 3"
                    />
                  )
                })()}

                {/* Product title + brand underline */}
                <text
                  x={x + bw / 2}
                  y={y + bh / 2 - 2}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  fill={isMagnetic && d.effectivePrintType !== 'UV Ink 1200 Dpi' ? '#ffffff' : '#18181b'}
                  fontSize={fontSize}
                  fontWeight="800"
                >
                  {labelTxt}
                </text>
                <rect
                  x={x + bw / 2 - Math.min(20, bw * 0.25)}
                  y={y + bh / 2 + fontSize * 0.6}
                  width={Math.min(40, bw * 0.5)}
                  height={Math.max(2, fontSize * 0.18)}
                  rx="1"
                  fill="#ffcc08"
                />

                {/* Sticker peeled corner */}
                {isStickerSurface && (
                  <g>
                    <polygon
                      points={`${x + bw - foldSz},${y + bh} ${x + bw},${y + bh - foldSz} ${x + bw - foldSz},${y + bh - foldSz}`}
                      fill="#0000001f" transform="translate(1.5 1.5)"
                    />
                    <polygon
                      points={`${x + bw - foldSz},${y + bh} ${x + bw},${y + bh - foldSz} ${x + bw - foldSz},${y + bh - foldSz}`}
                      fill={isOwvTex && !isBlackBack ? 'url(#inkjet-owv-dots)' : 'url(#inkjet-fold-grad)'}
                      stroke="#0000002b" strokeWidth="0.6"
                    />
                  </g>
                )}

                {/* Oversized UV panel join lines */}
                {d.panelSplit && Array.from({ length: d.panelSplit.count }).map((_, k) => {
                  const t = k / d.panelSplit!.count
                  const t2 = (k + 0.5) / d.panelSplit!.count
                  const isW = d.panelSplit!.axis === 'w'
                  const cx = isW ? x + bw * t2 : x + bw / 2
                  const cy = isW ? y + bh / 2 : y + bh * t2
                  return (
                    <g key={`pan-${k}`}>
                      {k > 0 && (
                        isW
                          ? <line x1={x + bw * t} y1={y} x2={x + bw * t} y2={y + bh} stroke="#e11d48" strokeWidth="1.4" strokeDasharray="6 4" />
                          : <line x1={x} y1={y + bh * t} x2={x + bw} y2={y + bh * t} stroke="#e11d48" strokeWidth="1.4" strokeDasharray="6 4" />
                      )}
                      <text x={cx} y={cy} fontSize="13" fontWeight="800" fill="#e11d48" textAnchor="middle" dominantBaseline="middle">
                        {k + 1}
                      </text>
                    </g>
                  )
                })}

                {/* Front layer: Wood/PVC sleeve, nails, hanging wire */}
                {(isWood || isPvc) && (
                  <g>
                    {f.includes('Wire') && (
                      <>
                        {wireCurl(x + bw / 2, y, -1, Math.min(28, Math.max(12, bh * 0.12)), 'wt')}
                        {wireCurl(x + bw / 2, y + bh - sd, 1, Math.min(14, Math.max(8, bh * 0.06)), 'wb')}
                      </>
                    )}
                    {[y, y + bh - sd].map((yy, idx) => (
                      <g key={`rod-f-${idx}`}>
                        <rect x={x} y={yy - rodTh / 2} width={bw} height={rodTh} rx={rodTh / 3} fill="#f5f5f0" stroke="#a8a29e" strokeWidth="0.6" />
                        {f.includes('Nail') && (
                          <>
                            <circle cx={x + bw / 2} cy={yy} r={Math.max(2, rodTh / 3)} fill="#9ca3af" />
                            <circle cx={x + bw / 2} cy={yy} r={Math.max(1.2, rodTh / 6)} fill="#374151" />
                          </>
                        )}
                      </g>
                    ))}
                  </g>
                )}

                {/* Front layer: Cut-to-size trim knives */}
                {isCut && (
                  <g>
                    {trimKnife(x + bw * 0.3, y, -90, 'k1')}
                    {trimKnife(x + bw * 0.7, y + bh, 90, 'k2')}
                    {trimKnife(x, y + bh * 0.25, 180, 'k3')}
                    {trimKnife(x + bw, y + bh * 0.75, 0, 'k4')}
                  </g>
                )}

                {/* Front layer: Eyelets & Strings */}
                {eyeletDots}
                {stringNodes}
              </>
            )}
          </>
        )}

        {/* Dimension rulers */}
        <g stroke="#64748b" strokeWidth="0.9" fill="none" opacity="0.75">
          <path d={`M${x + wsSidePx} ${y - 4} V${y - 10} H${x + bw - wsSidePx} V${y - 4}`} />
          <path d={`M${x - 4} ${y + wsPx} H${x - 10} V${y + bh - wsPx} H${x - 4}`} />
        </g>
        <text x={x + bw / 2} y={y - 15} textAnchor="middle" fill="#242424" fontSize="11" fontWeight="600" className="dark:fill-foreground">
          {dimTopLabel}
        </text>
        <text x={x - 15} y={y + bh / 2} textAnchor="end" dominantBaseline="middle" fill="#242424" fontSize="11" fontWeight="600" className="dark:fill-foreground">
          {dimLeftLabel}
        </text>
        {!hideMan && d.wsTopIn > 0 && (
          <>
            <text x={x - 15} y={y + wsPx / 2} textAnchor="end" dominantBaseline="middle" fill="#64748b" fontSize="9.5">
              {fmtU(d.wsTopIn / u)} {d.isPocketBand ? 'pocket' : 'blank'}
            </text>
            <text x={x - 15} y={y + bh - wsPx / 2} textAnchor="end" dominantBaseline="middle" fill="#64748b" fontSize="9.5">
              {fmtU(d.wsTopIn / u)} {d.isPocketBand ? 'pocket' : 'blank'}
            </text>
            <text
              x={x + bw + 11}
              y={y + bh / 2}
              textAnchor="middle"
              fill="#64748b"
              fontSize="9.5"
              transform={`rotate(90 ${x + bw + 11} ${y + bh / 2})`}
            >
              Total {d.wsSideIn > 0 ? `${fmtU(d.widthNum + (2 * d.wsSideIn) / u)} × ` : ''}{fmtU(d.heightNum + (2 * d.wsTopIn) / u)}
            </text>
          </>
        )}

        {/* 5 ft Human Silhouette for scale */}
        {!hideMan && (
          <>
            <g transform={`translate(${mx} ${gy - mh}) scale(${mw / 30} ${mh / 100})`} fill="#64748b" opacity="0.65">
              <circle cx="15" cy="7.5" r="6.5" />
              <path d="M8 17h14a5 5 0 0 1 5 5v26a2.5 2.5 0 0 1-5 0V26h-1v70a3.5 3.5 0 0 1-7 0V60h-1v36a3.5 3.5 0 0 1-7 0V26H8v22a2.5 2.5 0 0 1-5 0V22a5 5 0 0 1 5-5z" />
            </g>
            <text x={mx + mw + 8} y={gy - mh / 2} dominantBaseline="middle" fill="#64748b" fontSize="11" fontWeight="600">
              5 ft
            </text>
          </>
        )}
      </svg>

      {previewCaption && (
        <p className="text-center text-xs font-medium text-amber-800 dark:text-amber-300">
          {previewCaption}
        </p>
      )}
      <p className="text-center text-xs text-muted-foreground">
        {buildInkjetSpecLine(state, d)}
      </p>
    </div>
  )
}

/** Crisp category thumbnail SVG for the 9-card live Inkjet Printing picker. */
export function InkjetCategoryIcon({ slug, className = 'size-10' }: { slug: InkjetCategorySlug; className?: string }) {
  switch (slug) {
    case 'bunting':
      return (
        <svg viewBox="0 0 64 56" className={className} aria-hidden="true">
          <rect x="18" y="8" width="28" height="3" rx="1.5" fill="currentColor" opacity="0.7" />
          <rect x="21" y="11" width="22" height="34" rx="2" fill="currentColor" opacity="0.16" stroke="currentColor" strokeWidth="2" />
          <rect x="18" y="45" width="28" height="3" rx="1.5" fill="currentColor" opacity="0.7" />
          <line x1="26" y1="24" x2="38" y2="24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          <line x1="28" y1="30" x2="36" y2="30" stroke="currentColor" strokeWidth="2" strokeLinecap="round" opacity="0.6" />
        </svg>
      )
    case 'banner':
      return (
        <svg viewBox="0 0 64 56" className={className} aria-hidden="true">
          <rect x="8" y="15" width="48" height="26" rx="3" fill="currentColor" opacity="0.16" stroke="currentColor" strokeWidth="2" />
          <circle cx="13" cy="20" r="2" fill="currentColor" />
          <circle cx="51" cy="20" r="2" fill="currentColor" />
          <circle cx="13" cy="36" r="2" fill="currentColor" />
          <circle cx="51" cy="36" r="2" fill="currentColor" />
          <line x1="22" y1="28" x2="42" y2="28" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      )
    case 'backdrop':
      return (
        <svg viewBox="0 0 64 56" className={className} aria-hidden="true">
          <rect x="8" y="10" width="48" height="32" rx="2" fill="currentColor" opacity="0.12" stroke="currentColor" strokeWidth="2" strokeDasharray="3 2" />
          <rect x="13" y="15" width="38" height="22" rx="1.5" fill="currentColor" opacity="0.22" stroke="currentColor" strokeWidth="1.6" />
          <line x1="12" y1="42" x2="12" y2="49" stroke="currentColor" strokeWidth="2.2" />
          <line x1="52" y1="42" x2="52" y2="49" stroke="currentColor" strokeWidth="2.2" />
        </svg>
      )
    case 'billboard':
      return (
        <svg viewBox="0 0 64 56" className={className} aria-hidden="true">
          <rect x="8" y="9" width="48" height="24" rx="2.5" fill="currentColor" opacity="0.18" stroke="currentColor" strokeWidth="2" />
          <line x1="32" y1="33" x2="32" y2="49" stroke="currentColor" strokeWidth="3.2" />
          <line x1="22" y1="49" x2="42" y2="49" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      )
    case 'zigzag_banner':
      return (
        <svg viewBox="0 0 64 56" className={className} aria-hidden="true">
          <rect x="10" y="14" width="44" height="28" rx="2" fill="currentColor" opacity="0.16" stroke="currentColor" strokeWidth="2" />
          {[15, 26, 38, 49].map((cx) => (
            <g key={cx}>
              <circle cx={cx} cy="18" r="1.7" fill="currentColor" />
              <circle cx={cx} cy="38" r="1.7" fill="currentColor" />
            </g>
          ))}
        </svg>
      )
    case 'poster':
      return (
        <svg viewBox="0 0 64 56" className={className} aria-hidden="true">
          <rect x="16" y="7" width="32" height="42" rx="2.5" fill="currentColor" opacity="0.16" stroke="currentColor" strokeWidth="2" />
          <rect x="21" y="13" width="22" height="16" rx="1.5" fill="currentColor" opacity="0.28" />
          <line x1="21" y1="35" x2="43" y2="35" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          <line x1="21" y1="41" x2="35" y2="41" stroke="currentColor" strokeWidth="2" strokeLinecap="round" opacity="0.6" />
        </svg>
      )
    case 'sticker':
      return (
        <svg viewBox="0 0 64 56" className={className} aria-hidden="true">
          <path d="M16 10h24l10 10v26a2 2 0 0 1-2 2H16a2 2 0 0 1-2-2V12a2 2 0 0 1 2-2Z" fill="currentColor" opacity="0.16" stroke="currentColor" strokeWidth="2" />
          <path d="M40 10v10h10" fill="none" stroke="currentColor" strokeWidth="2" />
        </svg>
      )
    case 'fabric':
      return (
        <svg viewBox="0 0 64 56" className={className} aria-hidden="true">
          <path d="M12 16c8-5 16 5 24 0s16-5 16-5v29s-8 5-16 0-16 5-24 0V16Z" fill="currentColor" opacity="0.16" stroke="currentColor" strokeWidth="2" />
        </svg>
      )
    case 'magnetic_sheet':
      return (
        <svg viewBox="0 0 64 56" className={className} aria-hidden="true">
          <path d="M20 12v18a12 12 0 0 0 24 0V12h-7v18a5 5 0 0 1-10 0V12h-7Z" fill="currentColor" opacity="0.18" stroke="currentColor" strokeWidth="2" />
          <rect x="20" y="12" width="7" height="6" fill="currentColor" />
          <rect x="37" y="12" width="7" height="6" fill="currentColor" />
        </svg>
      )
  }
}
