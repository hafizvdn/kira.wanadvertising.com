import type { ReactNode } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  allRoundWhiteSpaceIn, isCustomEyelet, zigzagSpacingIn, type EyeletLayout, type GuideMode, type InkjetDerived,
} from '@/lib/pricing/inkjet'

interface GuideSvgProps {
  ok: boolean
  mode: Exclude<GuideMode, ''>
  wLabel: string
  hLabel: string
  isPvc: boolean
  hasNail: boolean
  hasWire: boolean
  shape: '' | 'sw' | 'pt'
  wi: number
  hi: number
  eyelet: EyeletLayout | null
  wsRatio: number
}

function smallKnife(x: number, y: number, deg: number, key: string) {
  return (
    <g key={key} transform={`translate(${x} ${y}) rotate(${deg})`}>
      <path d="M0 0L8 -2.6L8 2.6Z" fill="#e2e8f0" stroke="#64748b" strokeWidth="0.6" />
      <rect x="8" y="-2.2" width="6" height="4.4" rx="1.2" fill="#334155" />
    </g>
  )
}

function GuideDiagramSvg({
  ok, mode, wLabel, hLabel, isPvc, hasNail, hasWire, shape, wi, hi, eyelet, wsRatio,
}: GuideSvgProps) {
  const ratio = wi > 0 && hi > 0 ? wi / hi : 0.6
  let BH = 150
  let BW = BH * ratio
  if (BW > 160) { BW = 160; BH = 160 / ratio }
  BW = Math.max(80, BW)
  BH = Math.max(80, BH)

  const L = 45
  const T = 22
  const R = L + BW
  const B = T + BH
  const CX = L + BW / 2
  const CY = T + BH / 2
  const sd = shape ? Math.min(30, BH * 0.2) : 0
  const yb = B - sd
  const VW = R + 54
  const VH = B + 46

  const fill = ok ? '#facc15' : '#fde68a'
  const st = ok ? '#0891b2' : '#dc2626'
  const rod = mode === 'rod'
  const tb = mode !== 'cut' && mode !== 'eye' && mode !== 'fold' && mode !== 'apk' && mode !== 'aws'
  const II = mode === 'aws' ? Math.max(8, Math.min(24, BH * (wsRatio || 0.05))) : 0

  const t0 = mode === 'ws' ? T + 8 : T
  const t1 = mode === 'ws' ? B - 8 : yb
  const gap = Math.min(28, (BH - 52) / 2)
  const ty = tb ? (ok ? t0 + 12 + Math.min(16, (t1 - t0 - 50) / 2) : t0 + 8) : (ok ? CY - gap + 3 : T + 7)
  const by = tb ? (ok ? t1 - 12 - Math.min(6, (t1 - t0 - 50) / 2) : shape ? yb + 10 : t1 - 1) : (ok ? CY + gap + 3 : B - 2)

  const rodColor = isPvc ? '#9ca3af' : '#a16207'
  const rodEnd = isPvc ? '#d1d5db' : '#d6a46a'

  const eyeNodes: ReactNode[] = []
  if (mode === 'eye') {
    const ec = eyelet ?? { t: 2, b: 2, l: 0, r: 0, z: 0 }
    const rr = Math.max(1.2, Math.min(3.6, (BW - 12) / (2.6 * Math.max(ec.t, ec.b, 2))))
    const dot = (ex: number, ey: number, key: string) => (
      <g key={key}>
        <circle cx={ex} cy={ey} r={rr} fill="#e5e7eb" stroke="#6b7280" strokeWidth={Math.max(0.5, rr / 3)} />
        <circle cx={ex} cy={ey} r={rr * 0.4} fill="#fff" />
      </g>
    )
    const addRow = (n: number, ey: number, p: string) => {
      const cap = Math.min(n, 40)
      for (let k = 0; k < cap; k++) eyeNodes.push(dot(cap === 1 ? CX : L + 6 + ((BW - 12) * k) / (cap - 1), ey, `${p}-${k}`))
    }
    const addCol = (n: number, ex: number, p: string) => {
      const cap = Math.min(n, 40)
      for (let k = 0; k < cap; k++) eyeNodes.push(dot(ex, T + 6 + ((BH - 12) * (k + 1)) / (cap + 1), `${p}-${k}`))
    }
    addRow(ec.t, T + 6, 't')
    addRow(ec.b, B - 6, 'b')
    addCol(ec.l, L + 6, 'l')
    addCol(ec.r, R - 6, 'r')
  }

  return (
    <svg viewBox={`0 0 ${VW} ${VH}`} className="h-auto w-full" role="img" aria-label={ok ? 'Correct artwork safe zone' : 'Incorrect artwork safe zone'}>
      {/* Rods behind */}
      {rod && [T, yb].map((yy, i) => (
        <g key={`rb-${i}`}>
          <rect x={L - 13} y={yy - 5} width={BW + 26} height={10} fill={rodColor} />
          <ellipse cx={L - 13} cy={yy} rx="2.5" ry="5" fill={rodEnd} stroke={rodColor} strokeWidth="0.6" />
          <ellipse cx={R + 13} cy={yy} rx="2.5" ry="5" fill={rodEnd} stroke={rodColor} strokeWidth="0.6" />
          <text x={L - 17} y={yy + 3} fontSize="7" fontWeight="700" textAnchor="end" fill={rodColor}>
            {isPvc ? 'PVC' : 'Wood'}
          </text>
        </g>
      ))}

      {/* Main artwork body */}
      {shape ? (
        <>
          <rect x={L} y={T} width={BW} height={BH} fill="none" stroke="#ccc" strokeDasharray="2 2" />
          <polygon
            points={shape === 'sw' ? `${L},${T} ${R},${T} ${R},${B} ${CX},${yb} ${L},${B}` : `${L},${T} ${R},${T} ${R},${yb} ${CX},${B} ${L},${yb}`}
            fill={fill} stroke="#a3a3a3"
          />
        </>
      ) : (
        <rect
          x={L} y={T} width={BW} height={BH}
          fill={fill}
          stroke={mode === 'cut' ? '#444' : '#a3a3a3'}
          strokeDasharray={mode === 'cut' ? '4 2' : undefined}
        />
      )}

      {/* All-round white space */}
      {mode === 'aws' && (
        <g>
          <rect x={L} y={T} width={BW} height={BH} fill="#fff" stroke="#bbb" />
          <rect x={L + II} y={T + II} width={BW - 2 * II} height={BH - 2 * II} fill={fill} stroke="#a3a3a3" />
          <text x={CX} y={T - 5} fontSize="7" fontWeight="700" textAnchor="middle" fill="#64748b">
            white space all round
          </text>
        </g>
      )}

      {/* All-round pocket */}
      {mode === 'apk' && (
        <g fill={ok ? '#eab308' : '#fcd34d'} fillOpacity="0.55" stroke="#ca8a04" strokeWidth="0.5">
          <rect x={L} y={T} width={BW} height={10} />
          <rect x={L} y={B - 10} width={BW} height={10} />
          <rect x={L} y={T + 10} width={10} height={BH - 20} />
          <rect x={R - 10} y={T + 10} width={10} height={BH - 20} />
          <text x={L - 5} y={CY + 3} fontSize="7" fontWeight="700" textAnchor="end" fill="#ca8a04" stroke="none">
            Pocket
          </text>
        </g>
      )}

      {/* Rod sleeve */}
      {rod && [T - 5, yb - 5].map((yy, i) => (
        <rect key={`rs-${i}`} x={L} y={yy} width={BW} height={10} rx="3" fill={ok ? '#eab308' : '#fcd34d'} stroke="#ca8a04" strokeWidth="0.5" />
      ))}

      {/* Top/Bottom pocket */}
      {mode === 'pocket' && [T, B].map((yy, i) => (
        <g key={`pk-${i}`}>
          <rect x={L} y={yy - 6} width={BW} height={12} rx="6" fill={ok ? '#eab308' : '#fcd34d'} stroke="#ca8a04" strokeWidth="0.6" />
          <ellipse cx={L} cy={yy} rx="3" ry="6" fill="#fff" stroke="#ca8a04" strokeWidth="0.6" />
          <ellipse cx={R} cy={yy} rx="3" ry="6" fill="#fff" stroke="#ca8a04" strokeWidth="0.6" />
          <text x={L - 5} y={yy + 2.5} fontSize="7" fontWeight="700" textAnchor="end" fill="#ca8a04">
            Pocket
          </text>
        </g>
      ))}

      {/* Top/Bottom 3" white space */}
      {mode === 'ws' && (
        <g>
          <rect x={L} y={T} width={BW} height={8} fill="#fff" stroke="#a3a3a3" strokeWidth="0.5" />
          <rect x={L} y={B - 8} width={BW} height={8} fill="#fff" stroke="#a3a3a3" strokeWidth="0.5" />
          <text x={L - 5} y={T + 6} fontSize="7" fontWeight="700" textAnchor="end" fill="#64748b">3" blank</text>
          <text x={L - 5} y={B - 2} fontSize="7" fontWeight="700" textAnchor="end" fill="#64748b">3" blank</text>
        </g>
      )}

      {/* Safe zone lines */}
      {tb ? (
        <g>
          <line x1={L} y1={t0 + 12} x2={R} y2={t0 + 12} stroke={st} strokeDasharray="3 2" />
          <line x1={L} y1={t1 - 12} x2={R} y2={t1 - 12} stroke={st} strokeDasharray="3 2" />
          {ok && (
            <>
              <text x={R + 3} y={t0 + 14} fontSize="7" fontWeight="700" fill="#0891b2">SAFE</text>
              <text x={R + 3} y={t1 - 10} fontSize="7" fontWeight="700" fill="#0891b2">SAFE</text>
            </>
          )}
        </g>
      ) : (
        <g>
          <rect x={L + II + 6} y={T + II + 6} width={BW - 2 * II - 12} height={BH - 2 * II - 12} fill="none" stroke={st} strokeDasharray="3 2" />
          {ok && (
            <text x={CX} y={T + II + 14} fontSize="7" fontWeight="700" textAnchor="middle" fill="#0891b2">
              SAFE ZONE {mode === 'aws' || eyelet?.z ? '2"' : '1"'}
            </text>
          )}
        </g>
      )}

      {/* 1" fold border */}
      {mode === 'fold' && (
        <g>
          <rect x={L + 2} y={T + 2} width={BW - 4} height={BH - 4} fill="none" stroke="#ca8a04" strokeOpacity="0.55" strokeWidth="4" />
          <text x={L - 5} y={CY + 3} fontSize="7" fontWeight="700" textAnchor="end" fill="#ca8a04">1" fold</text>
        </g>
      )}

      {/* Eyelets */}
      {eyeNodes}

      {/* Rod wire & nails */}
      {rod && hasWire && (
        <g fill="none" stroke="#64748b" strokeWidth="1">
          <path d={`M${CX} ${T} C${CX + 4} ${T - 6.6} ${CX - 4} ${T - 12.3} ${CX - 2} ${T - 19}`} />
          <path d={`M${CX} ${T} C${CX - 4} ${T - 6.6} ${CX + 4} ${T - 12.3} ${CX + 2} ${T - 19}`} />
          <path d={`M${CX} ${yb} C${CX + 4} ${yb + 4.9} ${CX - 4} ${yb + 9.1} ${CX - 2} ${yb + 14}`} />
          <path d={`M${CX} ${yb} C${CX - 4} ${yb + 4.9} ${CX + 4} ${yb + 9.1} ${CX + 2} ${yb + 14}`} />
        </g>
      )}
      {rod && hasNail && [T, yb].map((ny, i) => (
        <g key={`nl-${i}`}>
          <circle cx={CX} cy={ny} r="2.4" fill="#9ca3af" />
          <circle cx={CX} cy={ny} r="1.3" fill="#374151" />
        </g>
      ))}

      {/* Sample artwork typography */}
      <text x={CX} y={ty} fontSize="8.5" fontWeight="700" fill="#7c2d12" textAnchor="middle">YOUR TEXT</text>
      <text x={CX} y={CY + 3} fontSize="8.5" fontWeight="800" fill="#242424" textAnchor="middle">WAN ADVERTISING</text>
      <text x={CX} y={by} fontSize="8.5" fontWeight="700" fill="#7c2d12" textAnchor="middle">012-345 6789</text>

      {/* Cut knives */}
      {mode === 'cut' && (
        <g>
          {smallKnife(L + BW * 0.28, T, -90, 'sk1')}
          {smallKnife(L + BW * 0.72, B, 90, 'sk2')}
          {smallKnife(L, T + BH * 0.25, 180, 'sk3')}
          {smallKnife(R, T + BH * 0.72, 0, 'sk4')}
        </g>
      )}

      {/* Dimensions + Verdict */}
      <line x1={L} y1={B + 18} x2={R} y2={B + 18} stroke="#0891b2" strokeWidth="0.9" />
      <text x={CX} y={B + 27} fontSize="8" fontWeight="600" fill="var(--foreground)" textAnchor="middle">{wLabel}</text>
      <line x1={R + 23} y1={T} x2={R + 23} y2={B} stroke="#0891b2" strokeWidth="0.9" />
      <text x={R + 26} y={CY + 3} fontSize="8" fontWeight="600" fill="var(--foreground)">{hLabel}</text>
      <text x={CX} y={B + 40} fontSize="9.5" fontWeight="700" textAnchor="middle" fill={ok ? '#16a34a' : '#dc2626'}>
        {ok ? '✓ Correct artwork' : '✗ Incorrect artwork'}
      </text>
    </svg>
  )
}

export function InkjetArtworkGuide({ d, lang }: { d: InkjetDerived; lang: 'en' | 'ms' }) {
  if (!d.guideMode || !d.sizeValid) return null
  const f = d.effectiveFinishing
  const dA = allRoundWhiteSpaceIn(f)
  const wG = d.widthIn + 2 * dA
  const hG = d.heightIn + 2 * dA
  const wsRatio = hG > 0 ? dA / hG : 0
  const wLabel = `${+wG.toFixed(1)}"`
  const hLabel = `${+hG.toFixed(1)}"`
  const eyelet = isCustomEyelet(f) || zigzagSpacingIn(f) > 0 ? d.eyeletLayout : null
  const isPvc = f.startsWith('PVC Pipe')
  const hasNail = f.includes('Nail')
  const hasWire = f.includes('Wire')
  const shape: '' | 'sw' | 'pt' = f.includes('Swallowtail') ? 'sw' : f.includes('Pointed') ? 'pt' : ''

  return (
    <Card className="mt-4 gap-0 overflow-hidden border border-border/80 bg-card py-0 shadow-2xs ring-0">
      <CardHeader className="flex flex-row items-center gap-2.5 border-b border-border/60 px-5 py-3.5">
        <span className="grid size-6 shrink-0 place-items-center rounded-full bg-cream text-xs font-extrabold text-cream-foreground ring-1 ring-brand/40">
          i
        </span>
        <CardTitle className="text-[15px] font-semibold">
          {lang === 'ms' ? 'Panduan Artwork (Zon Selamat)' : 'Artwork Guide'}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 p-4 sm:p-5">
        <p className="text-xs leading-relaxed text-muted-foreground">{d.guideIntro}</p>

        <div className="grid grid-cols-1 gap-3 rounded-xl border border-border/70 bg-muted/25 p-2.5 sm:grid-cols-2">
          <GuideDiagramSvg
            ok mode={d.guideMode} wLabel={wLabel} hLabel={hLabel}
            isPvc={isPvc} hasNail={hasNail} hasWire={hasWire} shape={shape}
            wi={wG} hi={hG} eyelet={eyelet} wsRatio={wsRatio}
          />
          <GuideDiagramSvg
            ok={false} mode={d.guideMode} wLabel={wLabel} hLabel={hLabel}
            isPvc={isPvc} hasNail={hasNail} hasWire={hasWire} shape={shape}
            wi={wG} hi={hG} eyelet={eyelet} wsRatio={wsRatio}
          />
        </div>

        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-xs">
          <dt className="text-muted-foreground">{lang === 'ms' ? 'Saiz sebenar' : 'Actual size'}</dt>
          <dd className="text-right font-semibold text-foreground tabular-nums">{d.guideActualText}</dd>
          <dt className="text-muted-foreground">{lang === 'ms' ? 'Zon selamat' : 'Safe zone'}</dt>
          <dd className="text-right font-semibold text-foreground tabular-nums">{d.guideSafeText}</dd>
        </dl>

        <p className="text-[11px] leading-relaxed text-muted-foreground">{d.guideFooter}</p>
      </CardContent>
    </Card>
  )
}
