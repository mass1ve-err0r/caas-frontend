<!--
Created by Saadat Baig, 09.12.2026
-->
<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { RefreshCw } from 'lucide-vue-next'
import { Button } from '@/shadcn/components/button'
import { Badge } from '@/shadcn/components/badge'
import { Card, CardHeader, CardTitle, CardContent } from '@/shadcn/components/card'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/shadcn/components/table'
import { api_request } from '@/lib/api'
import { use_auth_store } from '@/stores/auth'

const router = useRouter()
const auth = use_auth_store()
const functions = ref(null)
const error = ref('')
const pending = ref(false)
const unavailable_count = computed(() => functions.value?.filter(item => item.runtime == null).length ?? 0)
const loaded_functions = computed(() => functions.value?.filter(item => item.runtime?.loaded === true) ?? [])
const summary = computed(() => [
    { label: 'Registered', value: functions.value?.length },
    { label: 'Loaded', value: functions.value === null ? null : `${loaded_functions.value.length}${unavailable_count.value ? '+' : ''}` },
    { label: 'Maintenance', value: functions.value?.filter(item => !!item.maintenanceMessage).length },
    { label: 'Active invocations', value: functions.value === null ? null : `${loaded_functions.value.reduce((sum, item) => sum + item.runtime.activeInvocations, 0)}${unavailable_count.value ? '+' : ''}` }
])
let timer
let request

function format_bytes(value) {
    if (typeof value !== 'number' || !Number.isFinite(value)) {
        return '—'
    }
    if (value >= 1024 ** 3) {
        return `${(value / 1024 ** 3).toFixed(2)} GiB`
    }
    if (value >= 1024 ** 2) {
        return `${(value / 1024 ** 2).toFixed(1)} MiB`
    }
    return `${(value / 1024).toFixed(0)} KiB`
}

function format_tasks(runtime) {
    const current = runtime.cgroup?.files?.['pids.current']
    const max = runtime.cgroup?.files?.['pids.max']
    if (current == null) {
        return '—'
    }
    return `${current} / ${max === 'max' ? '∞' : max ?? '—'}`
}

async function refresh() {
    if (pending.value || document.hidden) {
        return
    }
    const controller = new AbortController()
    request = controller
    pending.value = true
    try {
        const data = await api_request('/admin/functions', { signal: controller.signal })
        if (!Array.isArray(data)) {
            throw new Error('Invalid function list response')
        }
        functions.value = data
        error.value = ''
    } catch (cause) {
        if (cause.name === 'AbortError') {
            return
        }
        if (cause.status === 401) {
            auth.clear_session()
            await router.replace({ name: 'login' })
            return
        }
        functions.value = null
        error.value = cause.message
    } finally {
        if (request === controller) {
            request = null
            pending.value = false
        }
    }
}

function on_visibility_change() {
    if (!document.hidden) {
        refresh()
    }
}

onMounted(() => {
    refresh()
    timer = window.setInterval(refresh, 5000)
    document.addEventListener('visibilitychange', on_visibility_change)
})

onUnmounted(() => {
    window.clearInterval(timer)
    document.removeEventListener('visibilitychange', on_visibility_change)
    request?.abort()
})
</script>

<template>
    <section class="mx-auto max-w-[1440px] space-y-6">
        <header class="flex items-center justify-between gap-4">
            <h1 class="text-2xl font-semibold tracking-tight">Overview</h1>
            <Button variant="outline" size="sm" :disabled="pending" @click="refresh">
                <RefreshCw class="size-4" :class="{ 'animate-spin': pending }" /> Refresh
            </Button>
        </header>

        <p v-if="error" role="alert" class="rounded-md border border-destructive/40 px-4 py-3 text-sm text-destructive">{{ error }}</p>

        <div class="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
            <Card v-for="item in summary" :key="item.label" class="gap-2 py-4 shadow-none">
                <CardContent class="px-5">
                    <div class="text-sm text-muted-foreground">{{ item.label }}</div>
                    <div class="mt-2 text-3xl font-semibold tracking-tight tabular-nums">{{ item.value ?? '—' }}</div>
                </CardContent>
            </Card>
        </div>

        <Card class="gap-0 py-0 shadow-none">
            <CardHeader class="flex flex-row items-center justify-between gap-3 px-5 py-5">
                <CardTitle class="text-base font-semibold">Loaded functions</CardTitle>
                <span v-if="unavailable_count" class="text-xs text-muted-foreground">{{ unavailable_count }} snapshot(s) unavailable</span>
            </CardHeader>
            <CardContent class="px-0 pb-0">
                <Table>
                    <TableHeader class="bg-muted/25">
                        <TableRow>
                            <TableHead class="pl-5">Function</TableHead>
                            <TableHead>PID</TableHead>
                            <TableHead>Memory</TableHead>
                            <TableHead>Tasks</TableHead>
                            <TableHead>Invocations</TableHead>
                            <TableHead class="pr-5">Availability</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        <TableRow v-for="item in loaded_functions" :key="item.name">
                            <TableCell class="pl-5 font-medium">{{ item.name }}</TableCell>
                            <TableCell class="font-mono text-xs tabular-nums text-muted-foreground">{{ item.runtime.pid ?? '—' }}</TableCell>
                            <TableCell class="tabular-nums">{{ format_bytes(item.runtime.cgroup?.files?.['memory.current']) }}</TableCell>
                            <TableCell class="tabular-nums">{{ format_tasks(item.runtime) }}</TableCell>
                            <TableCell class="tabular-nums">{{ item.runtime.activeInvocations }}</TableCell>
                            <TableCell class="pr-5">
                                <Badge v-if="item.maintenanceMessage" variant="outline" class="border-amber-500/30 bg-amber-500/10 text-amber-300">Maintenance</Badge>
                                <Badge v-else variant="outline" class="border-emerald-500/30 bg-emerald-500/10 text-emerald-300">Available</Badge>
                            </TableCell>
                        </TableRow>
                        <TableRow v-if="!loaded_functions.length">
                            <TableCell colspan="6" class="h-28 text-center text-sm text-muted-foreground">
                                {{ functions === null ? (error ? 'Data unavailable' : 'Loading…') : unavailable_count ? 'Runtime snapshots unavailable' : 'No loaded functions' }}
                            </TableCell>
                        </TableRow>
                    </TableBody>
                </Table>
            </CardContent>
        </Card>
    </section>
</template>
