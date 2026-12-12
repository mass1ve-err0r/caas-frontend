<!--
Created by Saadat Baig, 09.12.2026
-->
<script setup>
import { onMounted, onUnmounted, ref } from 'vue'
import { RefreshCw } from 'lucide-vue-next'
import { Button } from '@/shadcn/components/button'
import { Skeleton } from '@/shadcn/components/skeleton'
import CgroupMetrics from '@/components/runtime/cgroup_metrics.vue'
import { use_admin_api } from '@/composables/use_admin_api'

const admin_request = use_admin_api()
const snapshot = ref(null)
const pending = ref(false)
const error = ref('')
const sampled_at = ref(null)
const controller = new AbortController()
let timer

async function refresh() {
    if (pending.value || document.hidden || controller.signal.aborted) return
    pending.value = true
    error.value = ''
    try {
        snapshot.value = await admin_request('/admin/server/metrics', { signal: controller.signal })
        sampled_at.value = new Date().toLocaleTimeString()
    } catch (cause) {
        if (cause.name !== 'AbortError') {
            error.value = cause.message
            snapshot.value = null
            sampled_at.value = null
        }
    } finally {
        pending.value = false
    }
}

onMounted(() => {
    refresh()
    timer = window.setInterval(refresh, 5000)
    document.addEventListener('visibilitychange', refresh)
})

onUnmounted(() => {
    window.clearInterval(timer)
    document.removeEventListener('visibilitychange', refresh)
    controller.abort()
})
</script>

<template>
    <section class="mx-auto max-w-[1440px] space-y-5">
        <header class="flex items-center justify-between gap-4">
            <h1 class="text-2xl font-semibold tracking-tight">Runtime</h1>
            <div class="flex items-center gap-3">
                <span v-if="sampled_at" class="hidden text-xs text-muted-foreground tabular-nums sm:inline">{{ sampled_at }}</span>
                <Button variant="outline" size="sm" :disabled="pending" @click="refresh"><RefreshCw class="size-4" :class="{ 'animate-spin': pending }" /> Refresh</Button>
            </div>
        </header>
        <p v-if="error" role="alert" class="rounded-md border border-destructive/40 p-3 text-sm text-destructive">{{ error }}</p>
        <div v-else-if="!snapshot && pending" class="space-y-4"><Skeleton class="h-28 w-full" /><Skeleton class="h-56 w-full" /></div>
        <div v-else-if="snapshot" class="rounded-lg border bg-card p-4 md:p-5">
            <h2 class="mb-4 text-base font-semibold">Service cgroup</h2>
            <CgroupMetrics :cgroup="snapshot.cgroup" service />
        </div>
    </section>
</template>
