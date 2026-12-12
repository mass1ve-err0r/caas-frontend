<!--
Created by Saadat Baig, 09.12.2026
-->
<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { Ellipsis, Plus, RefreshCw, Search } from 'lucide-vue-next'
import { toast } from 'vue-sonner'
import { Button } from '@/shadcn/components/button'
import { Input } from '@/shadcn/components/input'
import { Badge } from '@/shadcn/components/badge'
import { Switch } from '@/shadcn/components/switch'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/shadcn/components/table'
import { Skeleton } from '@/shadcn/components/skeleton'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/shadcn/components/dialog'
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel } from '@/shadcn/components/alert-dialog'
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator } from '@/shadcn/components/dropdown-menu'
import { use_admin_api } from '@/composables/use_admin_api'
import { use_auth_store } from '@/stores/auth'

const admin_request = use_admin_api()
const auth = use_auth_store()
const router = useRouter()
const users = ref(null)
const query = ref('')
const pending = ref(false)
const saving = ref(false)
const error = ref('')
const form_error = ref('')
const editor_open = ref(false)
const password_user = ref(null)
const delete_open = ref(false)
const delete_user = ref(null)
const username = ref('')
const password = ref('')
const confirmation = ref('')
const administrator = ref(false)
const controller = new AbortController()

const filtered_users = computed(() => (users.value ?? [])
    .filter(user => user.username.toLowerCase().includes(query.value.trim().toLowerCase()))
    .sort((a, b) => a.username.localeCompare(b.username)))

async function refresh() {
    if (pending.value || controller.signal.aborted) return
    pending.value = true
    error.value = ''
    try {
        users.value = await admin_request('/admin/users', { signal: controller.signal })
    } catch (cause) {
        if (cause.name !== 'AbortError') {
            users.value = null
            error.value = cause.message
        }
    } finally {
        pending.value = false
    }
}

function open_editor(user = null) {
    password_user.value = user
    username.value = user?.username ?? ''
    password.value = ''
    confirmation.value = ''
    administrator.value = false
    form_error.value = ''
    editor_open.value = true
}

function close_editor(value) {
    if (saving.value) return
    editor_open.value = value
    if (!value) {
        password.value = ''
        confirmation.value = ''
    }
}

function open_delete(user) {
    delete_user.value = user
    form_error.value = ''
    delete_open.value = true
}

async function save_user() {
    if (saving.value) return
    form_error.value = ''
    const bytes = new TextEncoder().encode(password.value).length
    if (bytes < 12 || bytes > 1024 || password.value.includes('\0')) {
        form_error.value = 'Password must contain 12–1024 bytes without NUL.'
        return
    }
    if (password.value !== confirmation.value) {
        form_error.value = 'Passwords do not match.'
        return
    }
    saving.value = true
    const target = password_user.value
    try {
        if (target) {
            await admin_request(`/admin/users/${target.id}/password`, {
                method: 'PUT', body: { password: password.value }
            })
        } else {
            await admin_request('/admin/users', {
                method: 'POST', body: { username: username.value, password: password.value, admin: administrator.value }
            })
        }
        editor_open.value = false
        toast.success(target ? 'Password changed' : 'User created')
        if (target && target.id === auth.user?.id) {
            auth.clear_session()
            await router.replace({ name: 'login' })
        } else {
            await refresh()
        }
    } catch (cause) {
        form_error.value = cause.message
    } finally {
        password.value = ''
        confirmation.value = ''
        saving.value = false
    }
}

async function remove_user() {
    if (saving.value || !delete_user.value) return
    saving.value = true
    form_error.value = ''
    const target = delete_user.value
    try {
        await admin_request(`/admin/users/${target.id}`, { method: 'DELETE' })
        delete_open.value = false
        toast.success('User deleted')
        if (target.id === auth.user?.id) {
            auth.clear_session()
            await router.replace({ name: 'login' })
        } else {
            await refresh()
        }
    } catch (cause) {
        form_error.value = cause.message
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
            <h1 class="text-2xl font-semibold tracking-tight">Users</h1>
            <div class="flex items-center gap-2">
                <Button variant="outline" size="sm" :disabled="pending || saving" @click="refresh"><RefreshCw class="size-4" :class="{ 'animate-spin': pending }" /> Refresh</Button>
                <Button size="sm" :disabled="saving || pending" @click="open_editor()"><Plus class="size-4" /> Add user</Button>
            </div>
        </header>
        <p v-if="error" role="alert" class="rounded-md border border-destructive/40 p-3 text-sm text-destructive">{{ error }}</p>
        <div class="relative w-full sm:max-w-xs">
            <Search class="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input v-model="query" class="pl-9" placeholder="Filter users…" aria-label="Filter users" />
        </div>
        <div class="overflow-hidden rounded-lg border bg-card">
            <Table>
                <TableHeader><TableRow class="bg-muted/40"><TableHead class="pl-4">Username</TableHead><TableHead>Role</TableHead><TableHead class="w-12"><span class="sr-only">Actions</span></TableHead></TableRow></TableHeader>
                <TableBody>
                    <TableRow v-for="user in filtered_users" :key="user.id">
                        <TableCell class="pl-4 font-medium">{{ user.username }} <span v-if="user.id === auth.user?.id" class="ml-1 text-xs text-muted-foreground">(you)</span></TableCell>
                        <TableCell><Badge variant="secondary">{{ user.admin ? 'Administrator' : 'Invocation only' }}</Badge></TableCell>
                        <TableCell class="pr-3">
                            <DropdownMenu :modal="false">
                                <DropdownMenuTrigger as-child><Button variant="ghost" size="icon" :disabled="saving || pending" :aria-label="`Actions for ${user.username}`"><Ellipsis class="size-4" /></Button></DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                    <DropdownMenuItem @select="open_editor(user)">Change password</DropdownMenuItem>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem class="text-destructive focus:text-destructive" @select="open_delete(user)">Delete user</DropdownMenuItem>
                                </DropdownMenuContent>
                            </DropdownMenu>
                        </TableCell>
                    </TableRow>
                    <template v-if="users === null && pending"><TableRow v-for="row in 3" :key="row"><TableCell v-for="col in 3" :key="col"><Skeleton class="h-4 w-20" /></TableCell></TableRow></template>
                    <TableRow v-else-if="!filtered_users.length"><TableCell colspan="3" class="py-10 text-center text-sm text-muted-foreground">{{ error ? 'Data unavailable' : users?.length ? 'No matching users' : 'No users' }}</TableCell></TableRow>
                </TableBody>
            </Table>
        </div>

        <Dialog :open="editor_open" @update:open="close_editor">
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>{{ password_user ? `Change password · ${password_user.username}` : 'Add user' }}</DialogTitle>
                    <DialogDescription v-if="password_user">Changing the password invalidates the user's existing sessions.</DialogDescription>
                    <DialogDescription v-else class="sr-only">Create an account.</DialogDescription>
                </DialogHeader>
                <form class="space-y-4" @submit.prevent="save_user">
                    <div v-if="!password_user" class="space-y-2">
                        <label for="user-name" class="text-sm font-medium">Username</label>
                        <Input id="user-name" v-model="username" required maxlength="64" pattern="[A-Za-z0-9][A-Za-z0-9_.\-]{0,63}" autocomplete="off" :disabled="saving" />
                    </div>
                    <div class="space-y-2">
                        <label for="user-password" class="text-sm font-medium">Password</label>
                        <Input id="user-password" v-model="password" type="password" autocomplete="new-password" required :disabled="saving" />
                        <p class="text-xs text-muted-foreground">12–1024 bytes</p>
                    </div>
                    <div class="space-y-2">
                        <label for="user-confirmation" class="text-sm font-medium">Confirm password</label>
                        <Input id="user-confirmation" v-model="confirmation" type="password" autocomplete="new-password" required :disabled="saving" />
                    </div>
                    <div v-if="!password_user" class="flex items-center justify-between gap-3 rounded-md border p-3">
                        <label for="user-admin" class="text-sm font-medium">Administrator</label>
                        <Switch id="user-admin" v-model="administrator" :disabled="saving" />
                    </div>
                    <p v-if="form_error" role="alert" class="text-sm text-destructive">{{ form_error }}</p>
                    <DialogFooter>
                        <Button type="button" variant="outline" :disabled="saving" @click="close_editor(false)">Cancel</Button>
                        <Button type="submit" :disabled="saving">{{ saving ? 'Saving…' : password_user ? 'Change password' : 'Create user' }}</Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>

        <AlertDialog :open="delete_open" @update:open="value => { if (!saving) delete_open = value }">
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>Delete {{ delete_user?.username }}?</AlertDialogTitle>
                    <AlertDialogDescription>The user's function access assignments and sessions will be revoked.{{ delete_user?.id === auth.user?.id ? ' You will be signed out.' : '' }}</AlertDialogDescription>
                </AlertDialogHeader>
                <p v-if="form_error" role="alert" class="text-sm text-destructive">{{ form_error }}</p>
                <AlertDialogFooter>
                    <AlertDialogCancel :disabled="saving">Cancel</AlertDialogCancel>
                    <Button variant="destructive" :disabled="saving" @click="remove_user">{{ saving ? 'Deleting…' : 'Delete user' }}</Button>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    </section>
</template>
