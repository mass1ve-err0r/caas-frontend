<!--
Created by Saadat Baig, 09.12.2026
-->
<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ArrowDown, ArrowUp, ArrowUpDown, RefreshCw, Search, Boxes } from 'lucide-vue-next'
import { Button } from '@/shadcn/components/button'
import { Input } from '@/shadcn/components/input'
import { Badge } from '@/shadcn/components/badge'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/shadcn/components/select'
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/shadcn/components/table'
import { Skeleton } from '@/shadcn/components/skeleton'
import DeployFunctionDialog from '@/components/functions/deploy_function_dialog.vue'
import FunctionActions from '@/components/functions/function_actions.vue'
import FunctionStatus from '@/components/functions/function_status.vue'
import AvailabilityBadge from '@/components/functions/availability_badge.vue'
import { use_admin_api } from '@/composables/use_admin_api'
import { format_bytes } from '@/lib/function_format'

const router = useRouter()
const admin_request = use_admin_api()
const functions = ref(null)
const query = ref('')
const filter = ref('all')
const sort_key = ref('name')
const sort_ascending = ref(true)
const pending = ref(false)
const error = ref('')
let request

const filtered_functions = computed(() => {
    const needle = query.value.toLowerCase().trim()
    const items = (functions.value ?? []).filter(item => {
        if (!item.name.toLowerCase().includes(needle)) return false
        if (filter.value === 'loaded') return item.runtime?.loaded === true
        if (filter.value === 'cold') return item.runtime?.loaded === false
        if (filter.value === 'maintenance') return !!item.maintenanceMessage
        if (filter.value === 'unknown') return item.runtime == null
        return true
    })
    return items.sort((a, b) => {
        const result = sort_key.value === 'name' ? a.name.localeCompare(b.name) : a.binaryBytes - b.binaryBytes
        return sort_ascending.value ? result : -result
    })
})

function sort_by(key) {
    if (sort_key.value === key) sort_ascending.value = !sort_ascending.value
    else {
        sort_key.value = key
        sort_ascending.value = true
    }
}

async function refresh() {
    request?.abort()
    const controller = new AbortController()
    request = controller
    pending.value = true
    error.value = ''
    try {
        const data = await admin_request('/admin/functions', { signal: controller.signal })
        if (request === controller) functions.value = data
    } catch (cause) {
        if (request === controller && cause.name !== 'AbortError') {
            functions.value = null
            error.value = cause.message
        }
    } finally {
        if (request === controller) {
            request = null
            pending.value = false
        }
    }
}

onMounted(refresh)
onUnmounted(() => request?.abort())
</script>

<template>
    <section class="mx-auto max-w-[1440px] space-y-5">
        <header class="flex flex-wrap items-center justify-between gap-3">
            <h1 class="text-2xl font-semibold tracking-tight">Functions</h1>
            <div class="flex flex-wrap items-center gap-2">
                <Button variant="outline" size="sm" :disabled="pending" @click="refresh"><RefreshCw class="size-4" :class="{ 'animate-spin': pending }" /> Refresh</Button>
                <DeployFunctionDialog @deployed="name => router.push({ name: 'function_detail', params: { name } })" />
            </div>
        </header>
        <p v-if="error" role="alert" class="rounded-md border border-destructive/40 p-3 text-sm text-destructive">{{ error }}</p>
        <div class="flex flex-wrap items-center gap-2">
            <div class="relative w-full sm:max-w-xs">
                <Search class="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input v-model="query" class="pl-9" placeholder="Filter functions…" aria-label="Filter functions" />
            </div>
            <Select v-model="filter">
                <SelectTrigger class="w-40" aria-label="Filter by runtime or availability"><SelectValue /></SelectTrigger>
                <SelectContent>
                    <SelectItem value="all">All functions</SelectItem><SelectItem value="loaded">Loaded</SelectItem><SelectItem value="cold">Cold</SelectItem><SelectItem value="maintenance">Maintenance</SelectItem><SelectItem value="unknown">Unknown runtime</SelectItem>
                </SelectContent>
            </Select>
            <span v-if="functions" class="ml-auto text-sm tabular-nums text-muted-foreground">{{ filtered_functions.length }} / {{ functions.length }}</span>
        </div>
        <div class="overflow-hidden rounded-lg border bg-card">
            <Table>
                <TableHeader class="bg-muted/25">
                    <TableRow>
                        <TableHead :aria-sort="sort_key === 'name' ? (sort_ascending ? 'ascending' : 'descending') : 'none'" class="pl-4">
                            <Button variant="ghost" size="sm" class="-ml-3" @click="sort_by('name')">Function <component :is="sort_key !== 'name' ? ArrowUpDown : sort_ascending ? ArrowUp : ArrowDown" class="size-3.5" /></Button>
                        </TableHead>
                        <TableHead>Runtime</TableHead><TableHead>Availability</TableHead><TableHead>Access</TableHead><TableHead>Invocations</TableHead>
                        <TableHead :aria-sort="sort_key === 'binaryBytes' ? (sort_ascending ? 'ascending' : 'descending') : 'none'"><Button variant="ghost" size="sm" class="-ml-3" @click="sort_by('binaryBytes')">Module <component :is="sort_key !== 'binaryBytes' ? ArrowUpDown : sort_ascending ? ArrowUp : ArrowDown" class="size-3.5" /></Button></TableHead>
                        <TableHead class="w-12"><span class="sr-only">Actions</span></TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    <TableRow v-for="item in filtered_functions" :key="item.name">
                        <TableCell class="pl-4 font-medium"><RouterLink :to="{ name: 'function_detail', params: { name: item.name } }" class="hover:underline underline-offset-4">{{ item.name }}</RouterLink></TableCell>
                        <TableCell><FunctionStatus :item="item" /></TableCell>
                        <TableCell><AvailabilityBadge :message="item.maintenanceMessage" /></TableCell>
                        <TableCell><Badge variant="secondary">{{ item.authEnabled ? 'Basic auth' : 'Anonymous' }}</Badge></TableCell>
                        <TableCell class="tabular-nums">{{ item.runtime?.activeInvocations ?? '—' }}</TableCell>
                        <TableCell class="whitespace-nowrap tabular-nums">{{ format_bytes(item.binaryBytes) }} <span class="text-muted-foreground">{{ item.extension }}</span></TableCell>
                        <TableCell class="pr-3"><FunctionActions :item="item" @changed="refresh" /></TableCell>
                    </TableRow>
                    <template v-if="functions === null && pending">
                        <TableRow v-for="row in 4" :key="row"><TableCell v-for="col in 7" :key="col"><Skeleton class="h-4 w-16" /></TableCell></TableRow>
                    </template>
                    <TableRow v-else-if="!filtered_functions.length">
                        <TableCell colspan="7" class="py-12 text-center">
                            <Boxes class="mx-auto mb-2 size-7 text-muted-foreground" />
                            <p class="text-sm text-muted-foreground">{{ error ? 'Data unavailable' : functions?.length ? 'No matching functions' : 'No registered functions' }}</p>
                        </TableCell>
                    </TableRow>
                </TableBody>
            </Table>
        </div>
    </section>
</template>
