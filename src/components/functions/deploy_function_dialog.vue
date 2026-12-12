<!--
Created by Saadat Baig, 09.12.2026
-->
<script setup>
import { ref, watch } from 'vue'
import { Plus } from 'lucide-vue-next'
import { toast } from 'vue-sonner'
import { Button } from '@/shadcn/components/button'
import { Input } from '@/shadcn/components/input'
import { Textarea } from '@/shadcn/components/textarea'
import { Field, FieldLabel } from '@/shadcn/components/field'
import { Dialog, DialogTrigger, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/shadcn/components/dialog'
import ResourceFields from './resource_fields.vue'
import AccessFields from './access_fields.vue'
import { use_admin_api } from '@/composables/use_admin_api'

const emit = defineEmits(['deployed'])
const admin_request = use_admin_api()
const open = ref(false)
const name = ref('')
const module_file = ref(null)
const manifest = ref('')
const config = ref({ ttl: -1, memoryMaxMb: 128, cpuMaxPercent: 200, tasksMax: 17 })
const access = ref({ authEnabled: false, userIds: [] })
const users = ref(null)
const users_error = ref('')
const error = ref('')
const pending = ref(false)
const reading_manifest = ref(false)

async function load_users(signal) {
    users_error.value = ''
    try {
        users.value = await admin_request('/admin/users', { signal })
    } catch (cause) {
        if (cause.name !== 'AbortError') users_error.value = cause.message
    }
}

watch(open, (value, _, on_cleanup) => {
    if (!value) return
    name.value = ''
    module_file.value = null
    manifest.value = ''
    config.value = { ttl: -1, memoryMaxMb: 128, cpuMaxPercent: 200, tasksMax: 17 }
    access.value = { authEnabled: false, userIds: [] }
    users.value = null
    error.value = ''
    const controller = new AbortController()
    on_cleanup(() => controller.abort())
    load_users(controller.signal)
})

async function read_manifest(event) {
    const file = event.target.files?.[0]
    if (!file) return
    reading_manifest.value = true
    error.value = ''
    try {
        manifest.value = await file.text()
    } catch (cause) {
        error.value = cause.message
    } finally {
        reading_manifest.value = false
    }
}

async function deploy() {
    if (pending.value || reading_manifest.value || users.value == null) return
    error.value = ''
    if (!module_file.value) {
        error.value = 'Select a native COBOL module.'
        return
    }
    if (Object.values(config.value).some(value => !Number.isInteger(value))) {
        error.value = 'Resource limits must be integers.'
        return
    }
    try {
        JSON.parse(manifest.value)
    } catch {
        error.value = 'Manifest must contain valid JSON.'
        return
    }
    const body = new FormData()
    body.append('name', name.value)
    body.append('module', module_file.value)
    body.append('manifest', manifest.value)
    for (const [key, value] of Object.entries(config.value)) body.append(key, String(value))
    body.append('authEnabled', String(access.value.authEnabled))
    body.append('userIds', JSON.stringify(access.value.userIds))
    pending.value = true
    try {
        const result = await admin_request('/admin/functions', { method: 'POST', body })
        open.value = false
        toast.success(`${result.name} deployed`)
        emit('deployed', result.name)
    } catch (cause) {
        error.value = cause.message
    } finally {
        pending.value = false
    }
}

function set_open(value) {
    if (!pending.value && !reading_manifest.value) open.value = value
}
</script>

<template>
    <Dialog :open="open" @update:open="set_open">
        <DialogTrigger as-child>
            <Button size="sm"><Plus class="size-4" /> Deploy function</Button>
        </DialogTrigger>
        <DialogContent class="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
            <DialogHeader>
                <DialogTitle>Deploy function</DialogTitle>
                <DialogDescription class="sr-only">Register a native COBOL module, manifest and configuration.</DialogDescription>
            </DialogHeader>
            <form class="space-y-5" @submit.prevent="deploy">
                <fieldset :disabled="pending || reading_manifest" class="space-y-4">
                    <Field>
                        <FieldLabel for="deploy-name">Function name</FieldLabel>
                        <Input id="deploy-name" v-model="name" required maxlength="64" autocomplete="off" placeholder="calculate-vat" />
                    </Field>
                    <Field>
                        <FieldLabel for="deploy-module">Native module (.so or .dylib)</FieldLabel>
                        <Input id="deploy-module" type="file" accept=".so,.dylib" required @change="event => module_file = event.target.files?.[0] ?? null" />
                    </Field>
                    <Field>
                        <FieldLabel for="deploy-manifest-file">Manifest file</FieldLabel>
                        <Input id="deploy-manifest-file" type="file" accept=".json,application/json" @change="read_manifest" />
                    </Field>
                    <Field>
                        <FieldLabel for="deploy-manifest">Manifest JSON</FieldLabel>
                        <Textarea id="deploy-manifest" v-model="manifest" required class="min-h-36 font-mono text-xs" spellcheck="false" placeholder="Paste JSON or select a manifest file" />
                    </Field>
                </fieldset>
                <div class="space-y-3 border-t pt-4">
                    <h3 class="text-sm font-semibold">Resource limits</h3>
                    <ResourceFields v-model="config" :disabled="pending" />
                </div>
                <div class="space-y-3 border-t pt-4">
                    <h3 class="text-sm font-semibold">Access</h3>
                    <p v-if="users_error" role="alert" class="text-sm text-destructive">{{ users_error }} <Button type="button" size="sm" variant="outline" @click="load_users()">Retry</Button></p>
                    <AccessFields v-else v-model="access" :users="users" :disabled="pending || users == null" />
                </div>
                <p v-if="error" role="alert" class="text-sm text-destructive">{{ error }}</p>
                <DialogFooter>
                    <Button type="button" variant="outline" :disabled="pending || reading_manifest" @click="set_open(false)">Cancel</Button>
                    <Button type="submit" :disabled="pending || reading_manifest || users == null">{{ pending ? 'Deploying…' : 'Deploy' }}</Button>
                </DialogFooter>
            </form>
        </DialogContent>
    </Dialog>
</template>
