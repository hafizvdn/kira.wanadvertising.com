import { Eye, EyeOff, KeyRound, Loader2, ShieldCheck, TriangleAlert, UserRound } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { fetchPrices } from '@/lib/prices'
import { currentDevice, loadStaffName, STAFF_SESSION_DAYS } from '@/lib/staff'

/** Full-screen staff login shown before the calculators. The password is checked by the Google Apps Script. */
export default function StaffLogin({ onSuccess, message }: { onSuccess: (key: string, name: string) => void; message?: string | null }) {
  const [name, setName] = useState(loadStaffName)
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(message ?? null)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const who = name.trim().replace(/\s+/g, ' ')
    const pw = password.trim()
    if (!who) { setError('Enter your name.'); return }
    if (!pw) { setError('Enter the staff password.'); return }
    setBusy(true)
    setError(null)
    const res = await fetchPrices(undefined, pw, { name: who, device: currentDevice(), login: true })
    setBusy(false)
    if (res.source === 'sheet') onSuccess(pw, who)
    else setError(res.authFailed ? res.error ?? 'Incorrect staff password.' : 'Could not reach the price sheet. Check your internet and try again.')
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="bg-brand">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-2.5 px-4">
          <img src="/favicon.svg" alt="" className="size-8 rounded-lg" />
          <div className="flex flex-col leading-none text-[#242424]">
            <span className="text-lg font-extrabold tracking-tight">WAN ADVERTISING</span>
            <span className="text-[10px] font-medium tracking-[0.25em] text-black/60">PRINT &amp; SIGNS</span>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-md flex-1 px-4 pt-10 pb-16 sm:pt-16">
        <Card className="gap-0 overflow-hidden border border-border/80 bg-card py-0 shadow-sm ring-0">
          <CardHeader className="border-b border-border/60 px-6 py-5 text-center">
            <div className="mx-auto mb-3 grid size-12 place-items-center rounded-2xl bg-cream text-cream-foreground ring-1 ring-brand/40 dark:ring-brand/25">
              <ShieldCheck className="size-6" />
            </div>
            <CardTitle className="text-xl font-extrabold tracking-tight">Staff Login</CardTitle>
            <p className="mt-1 text-sm text-muted-foreground">Price Calculator · WAN ADVERTISING staff only</p>
          </CardHeader>
          <CardContent className="p-6">
            <form onSubmit={submit} className="grid gap-4">
              <div className="grid gap-1.5">
                <Label htmlFor="staff-name" className="text-[13px] font-medium text-muted-foreground">Your name</Label>
                <div className="relative">
                  <UserRound className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="staff-name" autoComplete="name" autoCapitalize="words" maxLength={40} autoFocus={!name}
                    value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Ali"
                    className="h-11 bg-card pl-9 text-base dark:bg-input/30"
                  />
                </div>
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="staff-pw" className="text-[13px] font-medium text-muted-foreground">Staff password</Label>
                <div className="relative">
                  <KeyRound className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="staff-pw" type={show ? 'text' : 'password'} autoComplete="current-password" autoFocus={!!name}
                    value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Enter password"
                    className="h-11 bg-card pr-11 pl-9 text-base dark:bg-input/30"
                  />
                  <button
                    type="button" onClick={() => setShow((v) => !v)} aria-label={show ? 'Hide password' : 'Show password'}
                    className="absolute inset-y-0 right-1 flex w-9 items-center justify-center rounded-md text-muted-foreground hover:text-foreground"
                  >
                    {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
              </div>
              {error && (
                <div role="alert" className="flex items-start gap-2 rounded-xl bg-destructive/10 p-3 text-xs font-medium text-destructive ring-1 ring-destructive/25">
                  <TriangleAlert className="mt-0.5 size-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}
              <Button type="submit" disabled={busy} className="h-11 w-full text-sm font-bold">
                {busy ? <><Loader2 className="size-4 animate-spin" /> Checking…</> : 'Enter'}
              </Button>
              <p className="text-center text-xs text-muted-foreground">You'll stay logged in on this device for {STAFF_SESSION_DAYS} days.</p>
            </form>
          </CardContent>
        </Card>
      </main>
    </div>
  )
}
