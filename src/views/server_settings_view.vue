<!--
Created by Saadat Baig, 09.12.2026
-->
<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { RefreshCw } from 'lucide-vue-next'
import { toast } from 'vue-sonner'
import { Button } from '@/shadcn/components/button'
import { Skeleton } from '@/shadcn/components/skeleton'
import { Field, FieldLabel } from '@/shadcn/components/field'
import { NumberField, NumberFieldContent, NumberFieldDecrement, NumberFieldIncrement, NumberFieldInput } from '@/shadcn/components/number-field'
import { use_admin_api } from '@/composables/use_admin_api'

const admin_request = use_admin_api()
const settings = ref(null)
const draft = ref(null)
const pending = ref(false)
const saving = ref(false)
const error = ref('')
const controller = new AbortController()
const fields = [
    { key: 'httpThreads', label: 'HTTP threads' },
    { key: 'executionThreads', label: 'Execution threads' }
]
const changed = computed(() => settings.value && draft.value && fields.some(({ key }) => draft.value[key] !== settings.value.configured[key]))

function set_settings(value) {
    settings.value = value
    draft.value = { ...value.configured }
}

async function refresh() {
    if (pending.value || saving.value || controller.signal.aborted) return
    pending.value = true
    error.value = ''
    try {
        set_settings(await admin_request('/admin/server/settings', { signal: controller.signal }))
    } catch (cause) {
        if (cause.name !== 'AbortError') {
            settings.value = null
            draft.value = null
            error.value = cause.message
        }
    } finally {
        pending.value = false
    }
}

async function save() {
    if (!changed.value || pending.value || saving.value) return
    error.value = ''
    if (fields.some(({ key }) => !Number.isInteger(draft.value[key]) || draft.value[key] < 1 || draft.value[key] > 2147483647)) {
        error.value = 'Thread counts must be positive 32-bit integers.'
        return
    }
    const body = Object.fromEntries(fields.filter(({ key }) => draft.value[key] !== settings.value.configured[key]).map(({ key }) => [key, draft.value[key]]))
    saving.value = true
    try {
        set_settings(await admin_request('/admin/server/settings', { method: 'PATCH', body }))
        toast.success('Server settings saved')
    } catch (cause) {
        error.value = cause.message
    } finally {
        saving.value = false
    }
}

onMounted(refresh)
onUnmounted(() => controller.abort())
</script>

<template>
    <section class="mx-auto max-w-[1440px] space-y-5">
        <header class="flex flex-wrap items-center justify-between gap-3">
            <h1 class="text-2xl font-semibold tracking-tight">Server settings</h1>
            <Button variant="outline" size="sm" :disabled="pending || saving" @click="refresh"><RefreshCw class="size-4" :class="{ 'animate-spin': pending }" /> Refresh</Button>
        </header>
        <p v-if="error" role="alert" class="rounded-md border border-destructive/40 p-3 text-sm text-destructive">{{ error }}</p>
        <Skeleton v-if="!settings && pending" class="h-52 w-full" />
        <form v-if="settings && draft" class="max-w-3xl space-y-5 rounded-lg border bg-card p-4 md:p-5" @submit.prevent="save">
            <div class="flex items-center justify-between gap-3">
                <h2 class="text-base font-semibold">Thread configuration</h2>
                <span v-if="settings.restartRequired" class="rounded-md border border-amber-500/30 bg-amber-500/5 px-2 py-1 text-xs text-amber-300">Restart required</span>
            </div>
            <div class="grid gap-4 sm:grid-cols-2">
                <Field v-for="field in fields" :key="field.key">
                    <NumberField :id="field.key" v-model="draft[field.key]" :min="1" :max="2147483647" :step="1" :disabled="pending || saving" :format-options="{ useGrouping: false, maximumFractionDigits: 0 }">
                        <FieldLabel :for="field.key">{{ field.label }}</FieldLabel>
                        <NumberFieldContent class="mt-2"><NumberFieldDecrement /><NumberFieldInput /><NumberFieldIncrement /></NumberFieldContent>
                    </NumberField>
                    <p class="text-xs text-muted-foreground tabular-nums">Active: {{ settings.active[field.key] }} · Persisted: {{ settings.configured[field.key] }}</p>
                </Field>
            </div>
            <p class="text-sm text-muted-foreground">Saved settings take effect when CAAS is restarted.</p>
            <div class="flex justify-end gap-2 border-t pt-4">
                <Button type="button" variant="outline" :disabled="!changed || saving || pending" @click="draft = { ...settings.configured }; error = ''">Reset</Button>
                <Button type="submit" :disabled="!changed || saving || pending">{{ saving ? 'Saving…' : 'Save settings' }}</Button>
            </div>
        </form>
    </section>
</template>
