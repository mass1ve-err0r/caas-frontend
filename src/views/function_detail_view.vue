<!--
Created by Saadat Baig, 09.12.2026
-->
<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ArrowLeft, RefreshCw } from 'lucide-vue-next'
import { toast } from 'vue-sonner'
import { Button } from '@/shadcn/components/button'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/shadcn/components/tabs'
import { Skeleton } from '@/shadcn/components/skeleton'
import ResourceFields from '@/components/functions/resource_fields.vue'
import AccessFields from '@/components/functions/access_fields.vue'
import FunctionStatus from '@/components/functions/function_status.vue'
import AvailabilityBadge from '@/components/functions/availability_badge.vue'
import FunctionActions from '@/components/functions/function_actions.vue'
import ManifestCode from '@/components/functions/manifest_code.vue'
import FunctionRuntime from '@/components/functions/function_runtime.vue'
import { use_admin_api } from '@/composables/use_admin_api'
import { format_bytes, function_path } from '@/lib/function_format'

const route = useRoute()
const router = useRouter()
const admin_request = use_admin_api()
const name = String(route.params.name)
const path = function_path(name)
const detail = ref(null)
const config = ref(null)
const access = ref(null)
const users = ref(null)
const tab = ref('configuration')
const pending = ref(false)
const saving = ref(false)
const metrics_pending = ref(false)
const error = ref('')
const users_error = ref('')
const form_error = ref('')
const metrics_error = ref('')
const runtime_sampled_at = ref(null)
const runtime_sample_time = ref(null)
const controller = new AbortController()
let runtime_timer

const config_patch = computed(() => {
    if (!detail.value || !config.value) return {}
    return Object.fromEntries(Object.entries(config.value).filter(([key, value]) => value !== detail.value.config[key]))
})
const config_changed = computed(() => Object.keys(config_patch.value).length > 0)
const access_patch = computed(() => {
    if (!access.value || !detail.value?.access) return {}
    const patch = {}
    if (access.value.authEnabled !== detail.value.access.authEnabled) patch.authEnabled = access.value.authEnabled
    const old_ids = [...detail.value.access.userIds].sort((a, b) => a - b)
    const new_ids = [...access.value.userIds].sort((a, b) => a - b)
    if (JSON.stringify(old_ids) !== JSON.stringify(new_ids)) patch.userIds = new_ids
    return patch
})
const access_changed = computed(() => Object.keys(access_patch.value).length > 0)

async function refresh() {
    if (pending.value) return
    pending.value = true
    error.value = ''
    metrics_error.value = ''
    runtime_sampled_at.value = null
    runtime_sample_time.value = null
    form_error.value = ''
    try {
        const data = await admin_request(path, { signal: controller.signal })
        detail.value = data
        config.value = { ...data.config }
        access.value = { authEnabled: data.access.authEnabled, userIds: [...data.access.userIds] }
    } catch (cause) {
        if (cause.name !== 'AbortError') {
            error.value = cause.message
            detail.value = null
        }
    } finally {
        pending.value = false
    }
}

async function load_users() {
    users_error.value = ''
    try {
        users.value = await admin_request('/admin/users', { signal: controller.signal })
    } catch (cause) {
        if (cause.name !== 'AbortError') users_error.value = cause.message
    }
}

async function refresh_runtime() {
    if (metrics_pending.value || pending.value || !detail.value || controller.signal.aborted) return
    const current_detail = detail.value
    metrics_pending.value = true
    metrics_error.value = ''
    try {
        const data = await admin_request(`${path}/metrics`, { signal: controller.signal })
        if (detail.value === current_detail && !pending.value && !controller.signal.aborted) {
            detail.value.runtime = data.runtime
            runtime_sampled_at.value = performance.now()
            runtime_sample_time.value = new Date().toLocaleTimeString()
        }
    } catch (cause) {
        if (cause.name !== 'AbortError' && detail.value === current_detail && !pending.value) {
            metrics_error.value = cause.message
            detail.value.runtime = null
            runtime_sampled_at.value = null
            runtime_sample_time.value = null
        }
    } finally {
        metrics_pending.value = false
    }
}

async function save_configuration() {
    if (saving.value || !config_changed.value) return
    form_error.value = ''
    if (Object.values(config.value).some(value => !Number.isInteger(value))) {
        form_error.value = 'Resource limits must be integers.'
        return
    }
    saving.value = true
    try {
        const result = await admin_request(`${path}/config`, { method: 'PATCH', body: config_patch.value })
        detail.value.config = result
        config.value = { ...result }
        toast.success('Configuration saved')
        await refresh_runtime()
    } catch (cause) {
        // The API can report a failed live apply after persisting the new limits.
        if (cause.status === 503) await refresh()
        form_error.value = cause.message
    } finally {
        saving.value = false
    }
}

async function save_access() {
    if (saving.value || !access_changed.value || users.value == null) return
    saving.value = true
    form_error.value = ''
    try {
        const result = await admin_request(`${path}/access`, { method: 'PATCH', body: access_patch.value })
        detail.value.access = result
        detail.value.authEnabled = result.authEnabled
        access.value = { authEnabled: result.authEnabled, userIds: [...result.userIds] }
        toast.success('Access configuration saved')
    } catch (cause) {
        form_error.value = cause.message
    } finally {
        saving.value = false
    }
}

async function on_changed(action) {
    if (action === 'delete') {
        await router.push({ name: 'functions' })
    } else {
        await refresh()
    }
}

function poll_runtime() {
    if (tab.value === 'runtime' && !document.hidden && !saving.value && !pending.value) refresh_runtime()
}

watch(tab, value => {
    if (value === 'runtime') {
        runtime_sampled_at.value = null
        runtime_sample_time.value = null
        poll_runtime()
    }
})

onMounted(() => {
    refresh()
    load_users()
    runtime_timer = window.setInterval(poll_runtime, 5000)
    document.addEventListener('visibilitychange', poll_runtime)
})
onUnmounted(() => {
    window.clearInterval(runtime_timer)
    document.removeEventListener('visibilitychange', poll_runtime)
    controller.abort()
})
</script>

<template>
    <section class="mx-auto max-w-[1440px] space-y-5">
        <header class="flex flex-wrap items-center justify-between gap-3">
            <div class="flex min-w-0 flex-wrap items-center gap-2">
                <Button variant="ghost" size="icon" as-child><RouterLink :to="{ name: 'functions' }" aria-label="Back to functions"><ArrowLeft class="size-4" /></RouterLink></Button>
                <h1 class="break-all text-2xl font-semibold tracking-tight">{{ name }}</h1>
                <template v-if="detail"><FunctionStatus :item="detail" /><AvailabilityBadge :message="detail.maintenanceMessage" /></template>
            </div>
            <div class="flex flex-wrap items-center gap-2">
                <Button variant="outline" size="sm" :disabled="pending || saving" @click="refresh()"><RefreshCw class="size-4" :class="{ 'animate-spin': pending }" /> Refresh</Button>
                <FunctionActions v-if="detail" :item="detail" details :disabled="pending || saving" @changed="on_changed" />
            </div>
        </header>
        <p v-if="error" role="alert" class="rounded-md border border-destructive/40 p-3 text-sm text-destructive">{{ error }}</p>
        <div v-if="!detail && pending" class="space-y-4"><Skeleton class="h-24 w-full" /><Skeleton class="h-56 w-full" /></div>
        <template v-if="detail">
            <dl class="grid grid-cols-1 gap-4 rounded-lg border bg-card p-4 sm:grid-cols-3">
                <div><dt class="text-xs text-muted-foreground">Invocation endpoint</dt><dd class="mt-1 break-all font-mono text-xs">POST {{ detail.uri }}</dd></div>
                <div><dt class="text-xs text-muted-foreground">Module</dt><dd class="mt-1 text-sm tabular-nums">{{ format_bytes(detail.binaryBytes) }} <span class="text-muted-foreground">{{ detail.extension }}</span></dd></div>
                <div><dt class="text-xs text-muted-foreground">Authentication</dt><dd class="mt-1 text-sm">{{ detail.authEnabled ? 'HTTP Basic' : 'Anonymous' }}</dd></div>
            </dl>
            <div v-if="detail.maintenanceMessage" class="rounded-md border border-amber-500/30 bg-amber-500/5 p-3 text-sm text-amber-300"><strong>HTTP 451</strong> · {{ detail.maintenanceMessage }}</div>
            <Tabs v-model="tab" class="min-w-0 gap-4">
                <TabsList class="h-auto w-fit max-w-full flex-wrap justify-start">
                    <TabsTrigger value="configuration">Configuration</TabsTrigger>
                    <TabsTrigger value="manifest">Manifest</TabsTrigger>
                    <TabsTrigger value="access">Access</TabsTrigger>
                    <TabsTrigger value="runtime">Runtime</TabsTrigger>
                </TabsList>
                <TabsContent value="configuration" class="rounded-lg border bg-card p-4 md:p-5">
                    <form v-if="config" class="max-w-3xl space-y-5" @submit.prevent="save_configuration">
                        <ResourceFields v-model="config" :disabled="pending || saving" />
                        <p v-if="form_error" role="alert" class="text-sm text-destructive">{{ form_error }}</p>
                        <div class="flex justify-end gap-2 border-t pt-4">
                            <Button type="button" variant="outline" :disabled="!config_changed || saving || pending" @click="config = { ...detail.config }; form_error = ''">Reset</Button>
                            <Button type="submit" :disabled="!config_changed || saving || pending">{{ saving ? 'Saving…' : 'Save configuration' }}</Button>
                        </div>
                    </form>
                </TabsContent>
                <TabsContent value="manifest" class="min-w-0"><ManifestCode :manifest="detail.manifest" /></TabsContent>
                <TabsContent value="access" class="rounded-lg border bg-card p-4 md:p-5">
                    <form v-if="access" class="max-w-3xl space-y-5" @submit.prevent="save_access">
                        <p v-if="users_error" role="alert" class="text-sm text-destructive">{{ users_error }} <Button type="button" variant="outline" size="sm" @click="load_users">Retry</Button></p>
                        <AccessFields v-else v-model="access" :users="users" :disabled="saving || pending || users == null" />
                        <p v-if="form_error" role="alert" class="text-sm text-destructive">{{ form_error }}</p>
                        <div class="flex justify-end gap-2 border-t pt-4">
                            <Button type="button" variant="outline" :disabled="!access_changed || saving || pending" @click="access = { authEnabled: detail.access.authEnabled, userIds: [...detail.access.userIds] }; form_error = ''">Reset</Button>
                            <Button type="submit" :disabled="!access_changed || saving || pending || users == null">{{ saving ? 'Saving…' : 'Save access' }}</Button>
                        </div>
                    </form>
                </TabsContent>
                <TabsContent value="runtime" class="space-y-4 rounded-lg border bg-card p-4 md:p-5">
                    <div class="flex items-center justify-end gap-3"><span v-if="runtime_sample_time" class="text-xs text-muted-foreground tabular-nums">{{ runtime_sample_time }}</span><Button variant="outline" size="sm" :disabled="metrics_pending || pending || saving" @click="refresh_runtime"><RefreshCw class="size-4" :class="{ 'animate-spin': metrics_pending }" /> Refresh snapshot</Button></div>
                    <p v-if="metrics_error" role="alert" class="text-sm text-destructive">{{ metrics_error }}</p>
                    <FunctionRuntime v-if="tab === 'runtime'" :runtime="detail.runtime" :sampled_at="runtime_sampled_at" />
                </TabsContent>
            </Tabs>
        </template>
    </section>
</template>
