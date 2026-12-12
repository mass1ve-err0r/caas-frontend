<!--
Created by Saadat Baig, 09.12.2026
-->
<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { Play, RefreshCw } from 'lucide-vue-next'
import { Button } from '@/shadcn/components/button'
import { Input } from '@/shadcn/components/input'
import { Badge } from '@/shadcn/components/badge'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/shadcn/components/select'
import { Skeleton } from '@/shadcn/components/skeleton'
import { use_admin_api } from '@/composables/use_admin_api'
import { function_path } from '@/lib/function_format'

const admin_request = use_admin_api()
const functions = ref(null)
const name = ref('')
const detail = ref(null)
const inputs = ref([])
const username = ref('')
const password = ref('')
const pending = ref(false)
const invoking = ref(false)
const error = ref('')
const result = ref(null)
const controller = new AbortController()

const endpoint = computed(() => detail.value ? `/functions/${encodeURIComponent(detail.value.name)}` : '')
const payload = computed(() => Object.fromEntries(inputs.value.map(parameter => [parameter.name, parameter.value])))

function clear_function() {
    name.value = ''
    detail.value = null
    inputs.value = []
    username.value = ''
    password.value = ''
    result.value = null
}

async function refresh() {
    if (pending.value || invoking.value || controller.signal.aborted) return
    pending.value = true
    error.value = ''
    clear_function()
    try {
        functions.value = await admin_request('/admin/functions', { signal: controller.signal })
    } catch (cause) {
        if (cause.name !== 'AbortError') {
            functions.value = null
            error.value = cause.message
        }
    } finally {
        pending.value = false
    }
}

async function select_function(value) {
    if (pending.value || invoking.value || !value || controller.signal.aborted) return
    clear_function()
    name.value = value
    error.value = ''
    pending.value = true
    try {
        const data = await admin_request(function_path(value), { signal: controller.signal })
        if (!Array.isArray(data.manifest?.parameters)) {
            throw new Error('Function manifest has no parameter definitions.')
        }
        inputs.value = data.manifest.parameters
            .filter(parameter => parameter.direction === 'in' || parameter.direction === 'inout')
            .map(parameter => ({ ...parameter, value: '' }))
        detail.value = data
    } catch (cause) {
        if (cause.name !== 'AbortError') error.value = cause.message
    } finally {
        pending.value = false
    }
}

async function invoke() {
    if (!detail.value || pending.value || invoking.value || controller.signal.aborted) return
    invoking.value = true
    error.value = ''
    result.value = null
    const started = performance.now()
    try {
        const headers = { 'Content-Type': 'application/json', Accept: 'application/json' }
        if (detail.value.authEnabled) {
            const bytes = new TextEncoder().encode(`${username.value}:${password.value}`)
            headers.Authorization = `Basic ${btoa(Array.from(bytes, byte => String.fromCharCode(byte)).join(''))}`
        }
        // Invocation credentials are independent of the administrator session.
        const response = await fetch(endpoint.value, {
            method: 'POST', headers, body: JSON.stringify(payload.value),
            credentials: 'omit', cache: 'no-store', redirect: 'error', signal: controller.signal
        })
        const text = await response.text()
        let body = text
        try {
            body = JSON.stringify(JSON.parse(text), null, 2)
        } catch {
            // Preserve a non-JSON response as text.
        }
        result.value = {
            status: response.status,
            duration: performance.now() - started,
            body
        }
    } catch (cause) {
        if (cause.name !== 'AbortError') error.value = cause.message
    } finally {
        password.value = ''
        invoking.value = false
    }
}

onMounted(refresh)
onUnmounted(() => controller.abort())
</script>

<template>
    <section class="mx-auto max-w-[1440px] space-y-5">
        <header class="flex flex-wrap items-center justify-between gap-3">
            <h1 class="text-2xl font-semibold tracking-tight">Playground</h1>
            <Button variant="outline" size="sm" :disabled="pending || invoking" @click="refresh"><RefreshCw class="size-4" :class="{ 'animate-spin': pending }" /> Refresh</Button>
        </header>
        <p v-if="error" role="alert" class="rounded-md border border-destructive/40 p-3 text-sm text-destructive">{{ error }}</p>
        <div class="flex flex-wrap items-center gap-3">
            <Select :model-value="name || undefined" :disabled="pending || invoking || !functions?.length" @update:model-value="select_function">
                <SelectTrigger class="w-full sm:w-80" aria-label="Function"><SelectValue placeholder="Select function" /></SelectTrigger>
                <SelectContent><SelectItem v-for="item in functions ?? []" :key="item.name" :value="item.name">{{ item.name }}</SelectItem></SelectContent>
            </Select>
            <span v-if="detail" class="break-all font-mono text-xs text-muted-foreground">POST {{ endpoint }}</span>
        </div>
        <p v-if="functions?.length === 0" class="text-sm text-muted-foreground">No registered functions.</p>
        <Skeleton v-if="pending && !detail" class="h-48 w-full" />
        <template v-if="detail">
            <div v-if="detail.maintenanceMessage" class="rounded-md border border-amber-500/30 bg-amber-500/5 p-3 text-sm text-amber-300"><strong>HTTP 451</strong> · {{ detail.maintenanceMessage }}</div>
            <div class="grid min-w-0 items-start gap-4 lg:grid-cols-2">
                <form class="min-w-0 space-y-5 rounded-lg border bg-card p-4 md:p-5" @submit.prevent="invoke">
                    <h2 class="text-base font-semibold">Request</h2>
                    <div v-if="detail.authEnabled" class="space-y-3 rounded-md border p-3">
                        <h3 class="text-sm font-medium">HTTP Basic authentication</h3>
                        <div class="grid gap-3 sm:grid-cols-2">
                            <div class="min-w-0 space-y-2">
                                <label for="invocation-username" class="text-sm font-medium">Username</label>
                                <Input id="invocation-username" v-model="username" autocomplete="off" required :disabled="invoking" />
                            </div>
                            <div class="min-w-0 space-y-2">
                                <label for="invocation-password" class="text-sm font-medium">Password</label>
                                <Input id="invocation-password" v-model="password" type="password" autocomplete="off" required :disabled="invoking" />
                            </div>
                        </div>
                    </div>
                    <div v-for="(parameter, index) in inputs" :key="parameter.name" class="space-y-2">
                        <div class="flex flex-wrap items-center justify-between gap-2">
                            <label :for="`parameter-${index}`" class="break-all text-sm font-medium">{{ parameter.name }}</label>
                            <span class="font-mono text-xs text-muted-foreground">{{ parameter.picture }} · {{ parameter.direction }}</span>
                        </div>
                        <Input :id="`parameter-${index}`" v-model="parameter.value" :inputmode="parameter.picture.startsWith('9') ? 'decimal' : 'text'" :disabled="invoking" autocomplete="off" spellcheck="false" />
                    </div>
                    <div class="space-y-2">
                        <h3 class="text-sm font-medium">JSON body</h3>
                        <pre class="max-h-72 overflow-auto rounded-md border bg-background p-3 font-mono text-xs">{{ JSON.stringify(payload, null, 2) }}</pre>
                    </div>
                    <div class="flex justify-end border-t pt-4">
                        <Button type="submit" :disabled="invoking || pending"><Play class="size-4" /> {{ invoking ? 'Invoking…' : 'Invoke' }}</Button>
                    </div>
                </form>
                <div class="min-w-0 space-y-4 rounded-lg border bg-card p-4 md:p-5" aria-live="polite">
                    <div class="flex flex-wrap items-center justify-between gap-2">
                        <h2 class="text-base font-semibold">Response</h2>
                        <div v-if="result" class="flex items-center gap-2">
                            <Badge :variant="result.status >= 400 ? 'destructive' : 'secondary'">HTTP {{ result.status }}</Badge>
                            <span class="text-xs text-muted-foreground tabular-nums">{{ result.duration.toFixed(1) }} ms</span>
                        </div>
                    </div>
                    <Skeleton v-if="invoking" class="h-24 w-full" />
                    <pre v-else-if="result" class="max-h-[65dvh] overflow-auto rounded-md border bg-background p-3 font-mono text-xs">{{ result.body }}</pre>
                    <p v-else class="text-sm text-muted-foreground">No response yet.</p>
                </div>
            </div>
        </template>
    </section>
</template>
