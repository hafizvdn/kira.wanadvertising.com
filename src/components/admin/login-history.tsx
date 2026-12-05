import { Loader2, ShieldAlert, Smartphone, TriangleAlert, UsersRound } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Switch } from '@/components/ui/switch'
import { adminLogins, summarizeLogins, timeAgo, type LoginEntry } from '@/lib/admin'
import { cn } from '@/lib/utils'

const fmtTime = (t: number) =>
  new Date(t).toLocaleString('en-MY', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hour12: false })

interface Props {
  url: string
  password: string
  /** Bump to reload (e.g. the page's Reload button). */
  reloadKey: number
}

export function LoginHistory({ url, password, reloadKey }: Props) {
  const [entries, setEntries] = useState<LoginEntry[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [failedOnly, setFailedOnly] = useState(false)
  const [showAll, setShowAll] = useState(false)
  const [now, setNow] = useState(() => Date.now())

  const load = useCallback(async () => {
    if (!password) return
    setLoading(true)
    const res = await adminLogins(url, password)
    setLoading(false)
    if (!res.ok) { setError(res.error ?? 'Could not load login history.'); return }
    setError(null)
    setNow(Date.now())
    setEntries(res.logins ?? [])
  }, [url, password])

  useEffect(() => { void load() }, [load, reloadKey])

  const { staff, failedLastWeek } = useMemo(() => summarizeLogins(entries ?? [], now), [entries, now])
  const filtered = (entries ?? []).filter((e) => !failedOnly || !e.ok)
  const visible = showAll ? filtered : filtered.slice(0, 50)

  return (
    <Card className="mt-6 gap-0 overflow-hidden border border-border/80 bg-card py-0 shadow-2xs ring-0">
      <CardHeader className="flex flex-row items-center justify-between gap-3 border-b border-border/60 px-5 py-3.5">
        <CardTitle className="flex items-center gap-2 text-[15px] font-semibold">
          <UsersRound className="size-4 text-muted-foreground" />
          Staff Logins
          {loading && <Loader2 className="size-3.5 animate-spin text-muted-foreground" />}
        </CardTitle>
        <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-muted-foreground">
          Failed only
          <Switch checked={failedOnly} onCheckedChange={setFailedOnly} aria-label="Show failed attempts only" />
        </label>
      </CardHeader>

      <CardContent className="space-y-5 p-4 sm:p-5">
        {error && (
          <div role="alert" className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2.5 text-sm text-destructive">
            <TriangleAlert className="mt-0.5 size-4 shrink-0" />
            {error}
          </div>
        )}

        {failedLastWeek > 0 && (
          <div className="flex items-start gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2.5 text-sm text-amber-800 dark:text-amber-200">
            <ShieldAlert className="mt-0.5 size-4 shrink-0" />
            <span>
              <b>{failedLastWeek}</b> wrong-password attempt{failedLastWeek === 1 ? '' : 's'} in the last 7 days.
              If you don't recognise them, change <code>STAFF_PASSWORD</code> in Apps Script.
            </span>
          </div>
        )}

        {entries && entries.length === 0 && !error && (
          <p className="py-6 text-center text-sm text-muted-foreground">No logins recorded yet.</p>
        )}

        {staff.length > 0 && (
          <div>
            <h3 className="mb-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">Who's using it</h3>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
              {staff.map((s) => (
                <div key={s.name.toLowerCase()} className="rounded-lg border border-border/70 px-3 py-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate font-semibold">{s.name}</span>
                    <span className="shrink-0 text-xs text-muted-foreground">
                      {s.lastLogin ? timeAgo(s.lastLogin, now) : 'never succeeded'}
                    </span>
                  </div>
                  <div className="mt-1 flex items-center justify-between gap-2 text-xs text-muted-foreground">
                    <span className="flex min-w-0 items-center gap-1 truncate">
                      {s.lastDevice && <><Smartphone className="size-3 shrink-0" />{s.lastDevice}</>}
                    </span>
                    <span className="shrink-0">
                      {s.successes} login{s.successes === 1 ? '' : 's'}
                      {s.failures > 0 && <span className="text-destructive"> · {s.failures} failed</span>}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {entries && entries.length > 0 && (
          <div>
            <h3 className="mb-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
              Recent activity {failedOnly && '(failed only)'}
            </h3>
            {visible.length === 0 ? (
              <p className="py-4 text-center text-sm text-muted-foreground">No failed attempts. 👍</p>
            ) : (
              <div className="divide-y divide-border/60 rounded-lg border border-border/70">
                <div className="hidden grid-cols-[9rem_1fr_9rem_1.2fr] gap-3 bg-muted/40 px-3 py-2 text-xs font-semibold text-muted-foreground sm:grid">
                  <span>Time</span><span>Name</span><span>Result</span><span>Device</span>
                </div>
                {visible.map((e, i) => (
                  <div
                    key={`${e.time}-${i}`}
                    className={cn(
                      'grid grid-cols-[1fr_auto] gap-x-3 gap-y-0.5 px-3 py-2 text-sm sm:grid-cols-[9rem_1fr_9rem_1.2fr] sm:items-center',
                      !e.ok && 'bg-destructive/[0.03]',
                    )}
                  >
                    <span className="order-3 text-xs text-muted-foreground tabular-nums sm:order-none sm:text-sm">{fmtTime(e.time)}</span>
                    <span className="order-1 truncate font-medium sm:order-none">{e.name || '(no name)'}</span>
                    <span className="order-2 sm:order-none">
                      {e.ok
                        ? <Badge variant="outline" className="border-emerald-500/40 text-emerald-700 dark:text-emerald-300">✅ Success</Badge>
                        : <Badge variant="outline" className="border-destructive/40 text-destructive">❌ Wrong password</Badge>}
                    </span>
                    <span className="order-4 truncate text-right text-xs text-muted-foreground sm:order-none sm:text-left sm:text-sm">{e.device}</span>
                  </div>
                ))}
              </div>
            )}
            {filtered.length > 50 && (
              <Button variant="ghost" size="sm" className="mt-2 w-full text-xs" onClick={() => setShowAll((v) => !v)}>
                {showAll ? 'Show less' : `Show all ${filtered.length}`}
              </Button>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
