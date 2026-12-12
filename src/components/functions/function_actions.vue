<!--
Created by Saadat Baig, 09.12.2026
-->
<script setup>
import { computed, ref } from 'vue'
import { Ellipsis, ExternalLink, ShieldBan, Power, Trash2 } from 'lucide-vue-next'
import { toast } from 'vue-sonner'
import { Button } from '@/shadcn/components/button'
import { Textarea } from '@/shadcn/components/textarea'
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator } from '@/shadcn/components/dropdown-menu'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/shadcn/components/dialog'
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel } from '@/shadcn/components/alert-dialog'
import { use_admin_api } from '@/composables/use_admin_api'
import { function_path } from '@/lib/function_format'

const props = defineProps({ item: { type: Object, required: true }, details: Boolean, disabled: Boolean })
const emit = defineEmits(['changed'])
const admin_request = use_admin_api()
const maintenance_open = ref(false)
const confirm_open = ref(false)
const confirm_action = ref('')
const message = ref('')
const error = ref('')
const pending = ref(false)
const message_bytes = computed(() => new TextEncoder().encode(message.value).length)

function open_maintenance() {
    message.value = props.item.maintenanceMessage ?? ''
    error.value = ''
    maintenance_open.value = true
}

function open_confirm(action) {
    confirm_action.value = action
    error.value = ''
    confirm_open.value = true
}

async function perform(action, message_value) {
    if (pending.value) return
    pending.value = true
    error.value = ''
    const path = function_path(props.item.name)
    try {
        if (action === 'maintenance') {
            await admin_request(`${path}/maintenance`, { method: 'PATCH', body: { message: message_value } })
            maintenance_open.value = false
            toast.success(message_value === null ? 'Maintenance disabled' : 'Maintenance enabled')
        } else if (action === 'unload') {
            await admin_request(`${path}/unload`, { method: 'POST' })
            confirm_open.value = false
            toast.success('Unload requested')
        } else if (action === 'delete') {
            await admin_request(path, { method: 'DELETE' })
            confirm_open.value = false
            toast.success('Function deleted')
        }
        emit('changed', action)
    } catch (cause) {
        error.value = cause.message
    } finally {
        pending.value = false
    }
}
</script>

<template>
    <DropdownMenu :modal="false">
        <DropdownMenuTrigger as-child>
            <Button :variant="details ? 'outline' : 'ghost'" :size="details ? 'sm' : 'icon'" :disabled="disabled || pending" :aria-label="`Actions for ${item.name}`">
                <Ellipsis class="size-4" /><span v-if="details">Actions</span>
            </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" class="w-48">
            <DropdownMenuItem v-if="!details" as-child>
                <RouterLink :to="{ name: 'function_detail', params: { name: item.name } }"><ExternalLink class="size-4" /> View details</RouterLink>
            </DropdownMenuItem>
            <DropdownMenuItem @select="open_maintenance"><ShieldBan class="size-4" /> {{ item.maintenanceMessage ? 'Edit maintenance' : 'Enable maintenance' }}</DropdownMenuItem>
            <DropdownMenuItem :disabled="item.runtime?.loaded === false" @select="open_confirm('unload')"><Power class="size-4" /> Unload</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem class="text-destructive focus:text-destructive" @select="open_confirm('delete')"><Trash2 class="size-4" /> Delete</DropdownMenuItem>
        </DropdownMenuContent>
    </DropdownMenu>

    <Dialog :open="maintenance_open" @update:open="value => { if (!pending) maintenance_open = value }">
        <DialogContent>
            <DialogHeader>
                <DialogTitle>Maintenance · {{ item.name }}</DialogTitle>
                <DialogDescription>New invocations return HTTP 451. Already admitted invocations can finish; the worker is not unloaded.</DialogDescription>
            </DialogHeader>
            <form class="space-y-4" @submit.prevent="perform('maintenance', message)">
                <div class="space-y-2">
                    <label for="maintenance-message" class="text-sm font-medium">Public maintenance message</label>
                    <Textarea id="maintenance-message" v-model="message" required :disabled="pending" placeholder="Scheduled maintenance" />
                    <p class="text-right text-xs tabular-nums" :class="message_bytes > 512 ? 'text-destructive' : 'text-muted-foreground'">{{ message_bytes }} / 512 bytes</p>
                </div>
                <p v-if="error" role="alert" class="text-sm text-destructive">{{ error }}</p>
                <DialogFooter>
                    <Button v-if="item.maintenanceMessage" type="button" variant="outline" :disabled="pending" @click="perform('maintenance', null)">Disable maintenance</Button>
                    <Button type="submit" :disabled="pending || !message.trim() || message_bytes > 512">{{ pending ? 'Saving…' : item.maintenanceMessage ? 'Save message' : 'Enable maintenance' }}</Button>
                </DialogFooter>
            </form>
        </DialogContent>
    </Dialog>

    <AlertDialog :open="confirm_open" @update:open="value => { if (!pending) confirm_open = value }">
        <AlertDialogContent>
            <AlertDialogHeader>
                <AlertDialogTitle>{{ confirm_action === 'delete' ? 'Delete' : 'Unload' }} {{ item.name }}?</AlertDialogTitle>
                <AlertDialogDescription v-if="confirm_action === 'delete'">The registration, binary and access assignments will be removed. Running invocations will be interrupted.</AlertDialogDescription>
                <AlertDialogDescription v-else>Running invocations will be interrupted. The registration remains available and another invocation may reload it.</AlertDialogDescription>
            </AlertDialogHeader>
            <p v-if="error" role="alert" class="text-sm text-destructive">{{ error }}</p>
            <AlertDialogFooter>
                <AlertDialogCancel :disabled="pending">Cancel</AlertDialogCancel>
                <Button :variant="confirm_action === 'delete' ? 'destructive' : 'default'" :disabled="pending" @click="perform(confirm_action)">{{ pending ? 'Please wait…' : confirm_action === 'delete' ? 'Delete' : 'Unload' }}</Button>
            </AlertDialogFooter>
        </AlertDialogContent>
    </AlertDialog>
</template>
