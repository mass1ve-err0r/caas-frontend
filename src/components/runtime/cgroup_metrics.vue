<!--
Created by Saadat Baig, 09.12.2026
-->
<script setup>
import { computed, ref, watch } from 'vue'
import { Progress } from '@/shadcn/components/progress'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/shadcn/components/table'
import { format_bytes, format_limit } from '@/lib/function_format'

const props = defineProps({
    cgroup: Object,
    sampled_at: Number,
    pid: Number,
    service: Boolean
})

const files = computed(() => props.cgroup?.files ?? {})
const cpu_percent = ref(null)
let previous_sample = null

function percent(current, limit) {
    if (typeof current !== 'number' || typeof limit !== 'number' || limit <= 0) return null
    return Math.min(100, Math.max(0, current / limit * 100))
}

const memory_percent = computed(() => percent(files.value['memory.current'], files.value['memory.max']))
const tasks_percent = computed(() => percent(files.value['pids.current'], files.value['pids.max']))
const swap_percent = computed(() => percent(files.value['memory.swap.current'], files.value['memory.swap.max']))
const cpu_quota = computed(() => {
    const quota = files.value['cpu.max']
    if (quota?.quotaUsec === 'max') return 'Unlimited'
    if (typeof quota?.quotaUsec !== 'number' || typeof quota?.periodUsec !== 'number' || quota.periodUsec <= 0) return '—'
    return `${(100 * quota.quotaUsec / quota.periodUsec).toLocaleString(undefined, { maximumFractionDigits: 2 })}%`
})

// A CPU rate is meaningful only between samples of the same observed worker.
// The service endpoint has no generation identifier, so show its cumulative counters only.
watch([() => props.sampled_at, () => props.pid, () => props.cgroup], () => {
    const usage = files.value['cpu.stat']?.usage_usec
    const at = props.sampled_at
    const pid = props.pid
    const path = props.cgroup?.path
    cpu_percent.value = null
    if (props.service || !Number.isFinite(at) || !Number.isInteger(pid) || pid <= 0 || !path || !Number.isFinite(usage)) {
        previous_sample = null
        return
    }
    if (previous_sample?.pid === pid && previous_sample.path === path && at > previous_sample.at && usage >= previous_sample.usage) {
        cpu_percent.value = 100 * (usage - previous_sample.usage) / ((at - previous_sample.at) * 1000)
    }
    previous_sample = { pid, path, at, usage }
}, { immediate: true })

function format_seconds(value) {
    return typeof value === 'number' && Number.isFinite(value) ? `${(value / 1000000).toFixed(3)} s` : '—'
}

const groups = [
    { title: 'Memory', keys: ['memory.current', 'memory.peak', 'memory.max', 'memory.swap.current', 'memory.swap.max', 'memory.oom.group', 'memory.events'] },
    { title: 'CPU', keys: ['cpu.max', 'cpu.stat'] },
    { title: 'Tasks', keys: ['pids.current', 'pids.peak', 'pids.max', 'pids.events'] },
    { title: 'Cgroup', keys: ['cgroup.events', 'cgroup.procs'] }
]

function raw_rows(keys) {
    return keys.flatMap(key => {
        const value = files.value[key]
        if (value && typeof value === 'object' && !Array.isArray(value)) {
            return Object.keys(value).length
                ? Object.entries(value).map(([field, count]) => ({ key: `${key}.${field}`, value: count }))
                : [{ key, value: null }]
        }
        return [{ key, value }]
    })
}

function format_raw(value) {
    if (Array.isArray(value)) return value.length ? value.join(', ') : '[]'
    return value == null ? '—' : String(value)
}
</script>

<template>
    <div v-if="cgroup == null" class="rounded-md border p-4 text-sm text-muted-foreground">Cgroup metrics unavailable.</div>
    <div v-else class="min-w-0 space-y-5">
        <div class="grid gap-3 lg:grid-cols-3">
            <div class="space-y-3 rounded-md border p-4">
                <h3 class="text-sm font-medium">Memory</h3>
                <div class="space-y-2">
                    <div class="flex flex-wrap items-baseline justify-between gap-2 text-sm"><span class="font-medium tabular-nums">{{ format_bytes(files['memory.current']) }}</span><span class="text-muted-foreground tabular-nums">/ {{ format_limit(files['memory.max'], format_bytes) }}</span></div>
                    <Progress v-if="memory_percent !== null" :model-value="memory_percent" aria-label="Memory usage" />
                    <div class="flex justify-between gap-2 text-xs text-muted-foreground"><span>Peak</span><span class="tabular-nums">{{ format_bytes(files['memory.peak']) }}</span></div>
                </div>
                <div class="space-y-2">
                    <div class="flex flex-wrap justify-between gap-2 text-xs"><span class="text-muted-foreground">Swap</span><span class="tabular-nums">{{ format_bytes(files['memory.swap.current']) }} / {{ format_limit(files['memory.swap.max'], format_bytes) }}</span></div>
                    <Progress v-if="swap_percent !== null" :model-value="swap_percent" aria-label="Swap usage" />
                </div>
            </div>
            <div class="space-y-3 rounded-md border p-4">
                <h3 class="text-sm font-medium">CPU</h3>
                <div v-if="!service" class="flex items-baseline justify-between gap-2 text-sm"><span class="text-muted-foreground">Utilization</span><span class="font-medium tabular-nums">{{ cpu_percent == null ? '—' : `${cpu_percent.toFixed(2)}%` }}</span></div>
                <dl class="space-y-2 text-xs">
                    <div class="flex justify-between gap-2"><dt class="text-muted-foreground">Quota</dt><dd class="tabular-nums">{{ cpu_quota }}</dd></div>
                    <div class="flex justify-between gap-2"><dt class="text-muted-foreground">CPU time</dt><dd class="tabular-nums">{{ format_seconds(files['cpu.stat']?.usage_usec) }}</dd></div>
                    <div class="flex justify-between gap-2"><dt class="text-muted-foreground">Throttled time</dt><dd class="tabular-nums">{{ format_seconds(files['cpu.stat']?.throttled_usec) }}</dd></div>
                </dl>
                <p v-if="!service" class="text-xs text-muted-foreground">100% = one CPU core</p>
            </div>
            <div class="space-y-3 rounded-md border p-4">
                <h3 class="text-sm font-medium">Tasks</h3>
                <div class="space-y-2">
                    <div class="flex justify-between gap-2 text-sm"><span class="font-medium tabular-nums">{{ files['pids.current'] ?? '—' }}</span><span class="text-muted-foreground tabular-nums">/ {{ format_limit(files['pids.max']) }}</span></div>
                    <Progress v-if="tasks_percent !== null" :model-value="tasks_percent" aria-label="Task usage" />
                    <div class="flex justify-between gap-2 text-xs text-muted-foreground"><span>Peak</span><span class="tabular-nums">{{ files['pids.peak'] ?? '—' }}</span></div>
                    <div class="flex justify-between gap-2 text-xs text-muted-foreground"><span>Limit events</span><span class="tabular-nums">{{ files['pids.events']?.max ?? '—' }}</span></div>
                </div>
            </div>
        </div>

        <div class="rounded-md border p-4">
            <h3 class="mb-2 text-sm font-medium">Cgroup path</h3>
            <code class="block break-all text-xs text-muted-foreground">{{ cgroup.path }}</code>
        </div>

        <div class="grid items-start gap-4 xl:grid-cols-2">
            <section v-for="group in groups" :key="group.title" class="min-w-0 overflow-hidden rounded-md border">
                <h3 class="px-4 py-3 text-sm font-medium">{{ group.title }} counters</h3>
                <Table>
                    <TableHeader class="bg-muted/25">
                        <TableRow><TableHead class="pl-4">Kernel field</TableHead><TableHead class="pr-4 text-right">Value</TableHead></TableRow>
                    </TableHeader>
                    <TableBody>
                        <TableRow v-for="row in raw_rows(group.keys)" :key="row.key">
                            <TableCell class="pl-4 font-mono text-xs">{{ row.key }}</TableCell>
                            <TableCell class="max-w-[16rem] whitespace-normal break-all pr-4 text-right font-mono text-xs tabular-nums" :class="{ 'text-muted-foreground': row.value == null }">{{ format_raw(row.value) }}</TableCell>
                        </TableRow>
                    </TableBody>
                </Table>
            </section>
        </div>
        <p v-if="service" class="text-xs text-muted-foreground">Service totals include descendant cgroups. cgroup.procs lists only direct members.</p>
    </div>
</template>
