<!--
Created by Saadat Baig, 09.12.2026
-->
<script setup>
import CgroupMetrics from '@/components/runtime/cgroup_metrics.vue'

defineProps({ runtime: Object, sampled_at: Number })
</script>

<template>
    <p v-if="runtime == null" class="rounded-md border p-4 text-sm text-muted-foreground">Runtime snapshot temporarily unavailable.</p>
    <p v-else-if="!runtime.loaded" class="rounded-md border p-4 text-sm text-muted-foreground">No loaded fork server.</p>
    <div v-else class="space-y-5">
        <dl class="grid grid-cols-2 gap-4 rounded-md border p-4 sm:grid-cols-3">
            <div><dt class="text-xs text-muted-foreground">Fork-server PID</dt><dd class="mt-1 font-mono text-sm">{{ runtime.pid ?? '—' }}</dd></div>
            <div><dt class="text-xs text-muted-foreground">Active invocations</dt><dd class="mt-1 text-sm tabular-nums">{{ runtime.activeInvocations }}</dd></div>
            <div><dt class="text-xs text-muted-foreground">Idle time</dt><dd class="mt-1 text-sm tabular-nums">{{ runtime.idleMs == null ? '—' : `${(runtime.idleMs / 1000).toFixed(1)} s` }}</dd></div>
        </dl>
        <CgroupMetrics :cgroup="runtime.cgroup" :pid="runtime.pid" :sampled_at="sampled_at" />
    </div>
</template>
