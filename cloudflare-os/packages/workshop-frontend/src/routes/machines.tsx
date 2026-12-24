import { createFileRoute, Link } from '@tanstack/react-router'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import {
  ArrowSquareOut,
  Browser,
  CheckCircle,
  CircleNotch,
  Code,
  Desktop,
  FolderSimple,
  Globe,
  Plus,
  Play,
  ShieldCheck,
  Terminal,
  X,
  XCircle,
} from '@phosphor-icons/react'
import { useDocumentTitle } from '../useDocumentTitle'
import { LOCAL_LIMITS, type JobState, type LocalGrants } from '../machines'

/**
 * Machines — give an agent SCOPED, revocable access to a real machine. Absorbs the gatekeeper-localhost
 * model (lucataco/cloudflare-bot, Apache-2.0): one desktop pairs to the account, then the owner grants
 * individual resources — Folders (relative-path file access), Execution (bounded 30s jobs, approval-
 * gated), Network (allow-listed origins) — each revocable, each fencing outstanding work on disconnect.
 *
 * This applies the Coder workspace *characteristics* (environment-as-code grants · provision→idle→revoke
 * lifecycle · bounded quotas · access-agnostic browser/SSH/IDE) on our own CF-native stack — we do NOT
 * run Coder. Honest PREVIEW: no daemon is paired in this build, so machines + jobs are sample data in
 * local state; live access lands with the paired daemon + cloud gatekeeper.
 */
export const Route = createFileRoute('/machines')({
  component: MachinesPage,
})

type MachineStatus = 'Connected' | 'Idle' | 'Disconnected'
type Machine = {
  id: string
  name: string
  platform: string
  status: MachineStatus
  paired: string
  grants: LocalGrants
}
type DemoJob = {
  id: string
  machine: string
  summary: string
  state: JobState
  detail: string
  when: string
}

let SEQ = 1000
const nextId = () => `g${++SEQ}`

const SAMPLE_MACHINES: Machine[] = [
  {
    id: 'studio-mbp',
    name: "Studio MacBook Pro",
    platform: 'macOS 15 · Apple M3 Max',
    status: 'Connected',
    paired: 'Paired 3 days ago',
    grants: {
      folders: [
        { id: 'fold-proj', label: '~/code/megabyte' },
        { id: 'fold-notes', label: '~/Documents/briefs' },
      ],
      execution: true,
      network: [{ id: 'net-apis', origins: ['https://api.github.com', 'https://api.cloudflare.com'] }],
    },
  },
  {
    id: 'edge-nuc',
    name: 'Edge NUC (home lab)',
    platform: 'Ubuntu 24.04 · x86-64',
    status: 'Idle',
    paired: 'Paired 2 weeks ago',
    grants: {
      folders: [{ id: 'fold-media', label: '/srv/media/incoming' }],
      execution: false,
      network: [],
    },
  },
]

const SAMPLE_JOBS: DemoJob[] = [
  { id: 'j-301', machine: 'Studio MacBook Pro', summary: 'execute · pnpm test', state: 'finished', detail: 'exit 0 · 214 passed in 8.3s', when: '4m ago' },
  { id: 'j-300', machine: 'Studio MacBook Pro', summary: 'read · ~/code/megabyte/CLAUDE.md', state: 'finished', detail: '38 KB observed', when: '6m ago' },
  { id: 'j-299', machine: 'Edge NUC (home lab)', summary: 'request · GET api.github.com', state: 'failed', detail: 'Local operation failed (origin not granted)', when: '1h ago' },
]

const STATUS_DOT: Record<MachineStatus, string> = {
  Connected: 'bg-kumo-brand',
  Idle: 'bg-amber-400',
  Disconnected: 'bg-kumo-inactive',
}

function MachinesPage() {
  useDocumentTitle('Machines')
  const [machines, setMachines] = useState<Machine[]>(SAMPLE_MACHINES)
  const [jobs, setJobs] = useState<DemoJob[]>(SAMPLE_JOBS)
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])

  useEffect(() => () => { timers.current.forEach(clearTimeout) }, [])

  const patch = (id: string, fn: (m: Machine) => Machine) =>
    setMachines((list) => list.map((m) => (m.id === id ? fn(m) : m)))

  const pair = () => {
    const n = machines.length + 1
    setMachines((list) => [
      ...list,
      {
        id: `machine-${n}-${SEQ}`,
        name: `New machine ${n}`,
        platform: 'Awaiting first handshake',
        status: 'Connected',
        paired: 'Just paired',
        grants: { folders: [], execution: false, network: [] },
      },
    ])
    SEQ++
  }
  const forget = (id: string) => setMachines((list) => list.filter((m) => m.id !== id))
  const setStatus = (id: string, status: MachineStatus) => patch(id, (m) => ({ ...m, status }))
  const toggleExec = (id: string) => patch(id, (m) => ({ ...m, grants: { ...m.grants, execution: !m.grants.execution } }))
  const addFolder = (id: string) =>
    patch(id, (m) =>
      m.grants.folders.length >= LOCAL_LIMITS.maxFolders
        ? m
        : { ...m, grants: { ...m.grants, folders: [...m.grants.folders, { id: nextId(), label: '~/new/folder' }] } },
    )
  const revokeFolder = (id: string, gid: string) =>
    patch(id, (m) => ({ ...m, grants: { ...m.grants, folders: m.grants.folders.filter((f) => f.id !== gid) } }))
  const addOrigin = (id: string) =>
    patch(id, (m) =>
      m.grants.network.length >= LOCAL_LIMITS.maxNetworkGrants
        ? m
        : { ...m, grants: { ...m.grants, network: [...m.grants.network, { id: nextId(), origins: ['https://example.com'] }] } },
    )
  const revokeNetwork = (id: string, gid: string) =>
    patch(id, (m) => ({ ...m, grants: { ...m.grants, network: m.grants.network.filter((n) => n.id !== gid) } }))

  // Demonstrate the bounded-job lifecycle: scheduled → running → finished. Honest preview — this is a
  // sample transition in local state, not a real command on a real machine.
  const runSampleJob = (name: string) => {
    const id = `j-${SEQ++}`
    const fresh: DemoJob = { id, machine: name, summary: 'execute · echo "hello from megabyte"', state: 'scheduled', detail: 'Queued — awaiting the daemon', when: 'now' }
    setJobs((list) => [fresh, ...list].slice(0, 12))
    const up = (state: JobState, detail: string) => setJobs((list) => list.map((j) => (j.id === id ? { ...j, state, detail } : j)))
    timers.current.push(setTimeout(() => up('running', 'Running on the paired desktop…'), 900))
    timers.current.push(setTimeout(() => up('finished', 'exit 0 · "hello from megabyte"'), 2300))
  }

  return (
    <div className="mx-auto flex h-full w-full max-w-4xl flex-col overflow-y-auto px-6 pb-12 sm:px-10">
      <header className="flex flex-wrap items-start justify-between gap-3 px-3 pb-4 pt-10">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-kumo-default">Machines</h1>
          <p className="mt-1 max-w-xl text-[13px] leading-[18px] tracking-[-0.25px] text-kumo-subtle">
            Give an agent scoped, revocable access to a real machine — folders, commands, and network,
            each granted explicitly. Pairing alone is not access; a disconnect fences outstanding work.
          </p>
        </div>
        <span className="mt-1 inline-flex shrink-0 items-center gap-1.5 rounded-full border border-kumo-line bg-kumo-base px-2.5 py-1 text-[11px] font-medium text-kumo-subtle">
          <Desktop size={13} weight="bold" className="text-kumo-brand" />
          Preview · sample data
        </span>
      </header>

      {machines.length === 0 ? (
        <EmptyState onPair={pair} />
      ) : (
        <>
          <div className="flex items-center justify-between px-3 pb-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-kumo-inactive">
              {machines.length} paired machine{machines.length === 1 ? '' : 's'}
            </p>
            <button
              type="button"
              onClick={pair}
              className="press inline-flex min-h-[32px] cursor-pointer items-center gap-1.5 rounded-lg border border-kumo-line bg-kumo-base px-3 text-[12px] font-semibold text-kumo-default outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring"
            >
              <Plus size={13} weight="bold" /> Pair a machine
            </button>
          </div>

          <div className="flex flex-col gap-3">
            {machines.map((m) => (
              <MachineCard
                key={m.id}
                m={m}
                onToggleExec={() => toggleExec(m.id)}
                onAddFolder={() => addFolder(m.id)}
                onRevokeFolder={(gid) => revokeFolder(m.id, gid)}
                onAddOrigin={() => addOrigin(m.id)}
                onRevokeNetwork={(gid) => revokeNetwork(m.id, gid)}
                onDisconnect={() => setStatus(m.id, 'Disconnected')}
                onReconnect={() => setStatus(m.id, 'Connected')}
                onForget={() => forget(m.id)}
                onRunJob={() => runSampleJob(m.name)}
              />
            ))}
          </div>
        </>
      )}

      <JobsFeed jobs={jobs} />
    </div>
  )
}

function EmptyState({ onPair }: { onPair: () => void }) {
  return (
    <div className="mt-2 flex flex-col items-center rounded-2xl border border-dashed border-kumo-line bg-kumo-base px-6 py-14 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-kumo-tint text-kumo-brand">
        <Desktop size={24} weight="regular" />
      </span>
      <p className="mt-4 text-[15px] font-semibold tracking-[-0.1px] text-kumo-default">Pair your first machine</p>
      <p className="mt-1.5 max-w-sm text-[13px] leading-[18px] text-kumo-subtle">
        Connect a desktop, then grant an agent exactly the folders, commands, and network origins it
        needs — nothing more. Revoke any grant at any time.
      </p>
      <button
        type="button"
        onClick={onPair}
        className="press mt-5 inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-lg bg-kumo-brand px-4 text-[13px] font-semibold text-kumo-inverse outline-none transition-colors hover:bg-kumo-brand-hover focus-visible:ring-2 focus-visible:ring-kumo-ring"
      >
        <Plus size={14} weight="bold" /> Pair a machine
      </button>
    </div>
  )
}

function MachineCard({
  m,
  onToggleExec,
  onAddFolder,
  onRevokeFolder,
  onAddOrigin,
  onRevokeNetwork,
  onDisconnect,
  onReconnect,
  onForget,
  onRunJob,
}: {
  m: Machine
  onToggleExec: () => void
  onAddFolder: () => void
  onRevokeFolder: (gid: string) => void
  onAddOrigin: () => void
  onRevokeNetwork: (gid: string) => void
  onDisconnect: () => void
  onReconnect: () => void
  onForget: () => void
  onRunJob: () => void
}) {
  const live = m.status !== 'Disconnected'
  const grantCount = m.grants.folders.length + m.grants.network.length + (m.grants.execution ? 1 : 0)
  return (
    <section className="rounded-2xl border border-kumo-line bg-kumo-base p-4" aria-label={m.name}>
      {/* Identity + status + lifecycle */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-kumo-tint text-kumo-brand">
            <Desktop size={18} weight="regular" />
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <p className="truncate text-sm font-semibold tracking-[-0.1px] text-kumo-default">{m.name}</p>
              <span className="inline-flex shrink-0 items-center gap-1.5 text-[11px] font-medium text-kumo-default">
                <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${STATUS_DOT[m.status]} ${m.status === 'Connected' ? 'animate-pulse motion-reduce:animate-none' : ''}`} />
                {m.status}
              </span>
            </div>
            <p className="mt-0.5 truncate text-[12px] leading-4 text-kumo-subtle">{m.platform}</p>
            <p className="mt-0.5 text-[11px] leading-[15px] font-medium text-kumo-inactive">
              {m.paired} · {grantCount} grant{grantCount === 1 ? '' : 's'}
              {/* Coder lifecycle characteristic made explicit: pair=provision · idle=autostop · forget=delete. */}
              {m.status === 'Idle' && ' · auto-disconnects after 30m idle'}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          {live ? (
            <button type="button" onClick={onDisconnect} className="press min-h-[30px] cursor-pointer rounded-lg border border-kumo-line bg-kumo-base px-2.5 text-[12px] font-medium text-kumo-default outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring">
              Disconnect
            </button>
          ) : (
            <>
              <button type="button" onClick={onReconnect} className="press min-h-[30px] cursor-pointer rounded-lg border border-kumo-line bg-kumo-base px-2.5 text-[12px] font-medium text-kumo-default outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring">
                Reconnect
              </button>
              <button type="button" onClick={onForget} aria-label={`Forget ${m.name}`} className="press flex h-[30px] w-[30px] cursor-pointer items-center justify-center rounded-lg border border-kumo-line bg-kumo-base text-kumo-inactive outline-none transition-colors hover:bg-kumo-tint hover:text-kumo-default focus-visible:ring-2 focus-visible:ring-kumo-ring">
                <X size={13} weight="bold" />
              </button>
            </>
          )}
        </div>
      </div>

      {m.status === 'Disconnected' && (
        <p className="mt-3 rounded-lg bg-kumo-tint px-3 py-2 text-[12px] leading-4 text-kumo-subtle">
          Disconnected — outstanding jobs are fenced. Reconnecting will not replay an uncertain command.
        </p>
      )}

      {/* Grants */}
      <div className={`mt-3 flex flex-col gap-2.5 ${live ? '' : 'pointer-events-none opacity-50'}`}>
        <GrantRow icon={<FolderSimple size={14} weight="regular" />} title="Folders" hint="Relative-path file access, scoped to each shared directory" count={m.grants.folders.length} max={LOCAL_LIMITS.maxFolders}>
          {m.grants.folders.map((f) => (
            <Chip key={f.id} label={f.label} onRevoke={() => onRevokeFolder(f.id)} />
          ))}
          <AddChip label="Share a folder" onClick={onAddFolder} disabled={m.grants.folders.length >= LOCAL_LIMITS.maxFolders} />
        </GrantRow>

        <GrantRow icon={<Terminal size={14} weight="regular" />} title="Execution" hint="Machine-level commands — bounded 30s jobs, started only on approval" danger>
          <ExecToggle on={m.grants.execution} onToggle={onToggleExec} />
        </GrantRow>

        <GrantRow icon={<Globe size={14} weight="regular" />} title="Network" hint="Outbound requests limited to these origins, via the desktop's network" count={m.grants.network.length} max={LOCAL_LIMITS.maxNetworkGrants}>
          {m.grants.network.map((n) => (
            <Chip key={n.id} label={n.origins[0] + (n.origins.length > 1 ? ` +${n.origins.length - 1}` : '')} onRevoke={() => onRevokeNetwork(n.id)} />
          ))}
          <AddChip label="Allow an origin" onClick={onAddOrigin} disabled={m.grants.network.length >= LOCAL_LIMITS.maxNetworkGrants} />
        </GrantRow>
      </div>

      {/* Access-agnostic entry (Coder lens) + quota/bounds footer */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-kumo-line pt-3">
        <div className="flex items-center gap-1.5">
          <AccessBadge icon={<Browser size={12} weight="bold" />} label="Browser" />
          <AccessBadge icon={<Terminal size={12} weight="bold" />} label="SSH" />
          <AccessBadge icon={<Code size={12} weight="bold" />} label="IDE" />
        </div>
        <div className="flex items-center gap-2 text-[11px] text-kumo-inactive">
          <span className="inline-flex items-center gap-1" title="Per-machine quotas enforced at the wire">
            <ShieldCheck size={12} weight="bold" className="text-kumo-brand" />
            ≤{LOCAL_LIMITS.maxFolders} folders · {LOCAL_LIMITS.maxExecTimeoutMs / 1000}s max job · {(LOCAL_LIMITS.maxWriteBytes / 1_000_000).toFixed(1)}MB writes
          </span>
          <button type="button" onClick={onRunJob} disabled={!live} className="press inline-flex min-h-[28px] cursor-pointer items-center gap-1 rounded-lg border border-kumo-line bg-kumo-base px-2.5 text-[11px] font-semibold text-kumo-default outline-none transition-colors hover:bg-kumo-tint focus-visible:ring-2 focus-visible:ring-kumo-ring disabled:cursor-default disabled:opacity-50">
            <Play size={11} weight="fill" /> Run a sample job
          </button>
        </div>
      </div>
    </section>
  )
}

function GrantRow({ icon, title, hint, danger, count, max, children }: { icon: ReactNode; title: string; hint: string; danger?: boolean; count?: number; max?: number; children: ReactNode }) {
  return (
    <div className="rounded-xl border border-kumo-line bg-kumo-elevated px-3 py-2.5">
      <div className="flex items-center gap-1.5">
        <span className={danger ? 'text-amber-400' : 'text-kumo-brand'}>{icon}</span>
        <span className="text-[12px] font-semibold tracking-[-0.1px] text-kumo-default">{title}</span>
        {typeof count === 'number' && (
          <span className="rounded bg-kumo-tint px-1 py-0.5 text-[10px] font-medium tabular-nums text-kumo-inactive" title={`${count} of ${max} granted (per-machine quota)`}>{count}/{max}</span>
        )}
        {/* Solid amber + dark text = fixed ~10:1 contrast in BOTH themes (a tint + amber-400 text fails
            AA on the light palette, 1.5:1 — axe-caught fire convergence r1). */}
        {danger && <span className="rounded bg-amber-500 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-black">machine-level</span>}
      </div>
      <p className="mt-0.5 text-[11px] leading-4 text-kumo-inactive">{hint}</p>
      <div className="mt-2 flex flex-wrap items-center gap-1.5">{children}</div>
    </div>
  )
}

function Chip({ label, onRevoke }: { label: string; onRevoke: () => void }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-md border border-kumo-line bg-kumo-base py-1 pl-2 pr-1 text-[11px] font-medium text-kumo-default">
      <span className="max-w-[220px] truncate font-mono">{label}</span>
      <button type="button" onClick={onRevoke} aria-label={`Revoke ${label}`} className="flex h-4 w-4 cursor-pointer items-center justify-center rounded text-kumo-inactive outline-none transition-colors hover:bg-kumo-tint hover:text-kumo-default focus-visible:ring-2 focus-visible:ring-kumo-ring">
        <X size={10} weight="bold" />
      </button>
    </span>
  )
}

function AddChip({ label, onClick, disabled }: { label: string; onClick: () => void; disabled?: boolean }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} title={disabled ? 'Grant limit reached' : undefined} className="press inline-flex items-center gap-1 rounded-md border border-dashed border-kumo-line bg-transparent px-2 py-1 text-[11px] font-medium text-kumo-subtle outline-none transition-colors hover:border-kumo-brand hover:text-kumo-default focus-visible:ring-2 focus-visible:ring-kumo-ring disabled:cursor-default disabled:opacity-40">
      <Plus size={10} weight="bold" /> {label}
    </button>
  )
}

function ExecToggle({ on, onToggle }: { on: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label="Execution grant"
      onClick={onToggle}
      className="press inline-flex cursor-pointer items-center gap-2 outline-none focus-visible:ring-2 focus-visible:ring-kumo-ring"
    >
      <span className={`relative h-[18px] w-8 rounded-full transition-colors ${on ? 'bg-amber-400' : 'bg-kumo-line'}`}>
        <span className={`absolute top-[2px] h-[14px] w-[14px] rounded-full bg-white transition-all ${on ? 'left-[16px]' : 'left-[2px]'}`} />
      </span>
      <span className="text-[12px] font-medium text-kumo-default">{on ? 'Enabled' : 'Off'}</span>
    </button>
  )
}

function AccessBadge({ icon, label }: { icon: ReactNode; label: string }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-md bg-kumo-tint px-1.5 py-1 text-[10px] font-semibold text-kumo-subtle" title={`Reach this machine via ${label}`}>
      {icon}
      {label}
    </span>
  )
}

const JOB_ICON: Record<JobState, ReactNode> = {
  scheduled: <CircleNotch size={13} weight="bold" className="text-kumo-inactive" />,
  running: <CircleNotch size={13} weight="bold" className="animate-spin text-kumo-brand motion-reduce:animate-none" />,
  finished: <CheckCircle size={13} weight="fill" className="text-kumo-brand" />,
  failed: <XCircle size={13} weight="fill" className="text-rose-400" />,
}
const JOB_LABEL: Record<JobState, string> = { scheduled: 'Scheduled', running: 'Running', finished: 'Finished', failed: 'Failed' }

function JobsFeed({ jobs }: { jobs: DemoJob[] }) {
  return (
    <div className="mt-6">
      <div className="flex items-center justify-between px-3 pb-2">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-kumo-inactive">Recent jobs</p>
        <Link to="/activity" className="inline-flex items-center gap-1 text-[11px] font-medium text-kumo-subtle outline-none transition-colors hover:text-kumo-default focus-visible:underline">
          All activity <ArrowSquareOut size={11} weight="bold" />
        </Link>
      </div>
      {jobs.length === 0 ? (
        <p className="rounded-xl border border-dashed border-kumo-line bg-kumo-base px-4 py-6 text-center text-[12px] text-kumo-inactive">
          No jobs yet — grant a machine access and run one.
        </p>
      ) : (
        <ul className="flex flex-col gap-1.5" aria-label="Recent machine jobs">
          {jobs.map((j) => (
            <li key={j.id} className="flex items-center gap-3 rounded-xl border border-kumo-line bg-kumo-base px-3.5 py-2.5">
              <span className="shrink-0">{JOB_ICON[j.state]}</span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[12px] font-medium tracking-[-0.1px] text-kumo-default">
                  <span className="font-mono">{j.summary}</span>
                </p>
                <p className="truncate text-[11px] leading-4 text-kumo-subtle">{j.machine} · {j.detail}</p>
              </div>
              <span className="shrink-0 text-right">
                <span className={`block text-[10px] font-semibold uppercase tracking-wider ${j.state === 'failed' ? 'text-rose-400' : j.state === 'finished' ? 'text-kumo-brand' : 'text-kumo-inactive'}`}>{JOB_LABEL[j.state]}</span>
                <span className="block text-[10px] text-kumo-inactive">{j.when}</span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
