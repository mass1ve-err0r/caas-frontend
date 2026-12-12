<!--
Created by Saadat Baig, 09.12.2026
-->
<script setup>
import { computed, ref, useId } from 'vue'
import { Checkbox } from '@/shadcn/components/checkbox'
import { Switch } from '@/shadcn/components/switch'
import { Input } from '@/shadcn/components/input'
import { Badge } from '@/shadcn/components/badge'
import { Skeleton } from '@/shadcn/components/skeleton'

const access = defineModel({ type: Object, required: true })
const props = defineProps({ users: Array, disabled: Boolean })
const query = ref('')
const id = useId()
const filtered_users = computed(() => (props.users ?? []).filter(user => user.username.toLowerCase().includes(query.value.toLowerCase().trim())))

function assign(user_id, selected) {
    const ids = access.value.userIds.filter(id => id !== user_id)
    if (selected === true) ids.push(user_id)
    access.value = { ...access.value, userIds: ids.sort((a, b) => a - b) }
}
</script>

<template>
    <div class="space-y-4">
        <div class="flex items-center justify-between gap-4 rounded-md border p-3">
            <label :for="`${id}-auth`" class="text-sm font-medium">Require HTTP Basic authentication</label>
            <Switch :id="`${id}-auth`" :model-value="access.authEnabled" :disabled="disabled" @update:model-value="value => access = { ...access, authEnabled: value }" />
        </div>
        <div class="flex flex-wrap items-center justify-between gap-2">
            <span class="text-sm font-medium">Allowed users ({{ access.userIds.length }})</span>
            <Input v-model="query" class="w-full sm:w-48" placeholder="Filter users…" aria-label="Filter users" :disabled="disabled" />
        </div>
        <div class="max-h-52 overflow-y-auto rounded-md border">
            <div v-if="users == null" class="space-y-3 p-3"><Skeleton class="h-5 w-3/4" /><Skeleton class="h-5 w-1/2" /></div>
            <label v-for="user in filtered_users" :key="user.id" class="flex cursor-pointer items-center gap-3 border-b px-3 py-2.5 last:border-0 hover:bg-muted/30">
                <Checkbox :model-value="access.userIds.includes(user.id)" :disabled="disabled" :aria-label="`Allow ${user.username}`" @update:model-value="value => assign(user.id, value)" />
                <span class="min-w-0 flex-1 truncate text-sm">{{ user.username }}</span>
                <Badge v-if="user.admin" variant="secondary">Admin</Badge>
            </label>
            <p v-if="users != null && !filtered_users.length" class="p-4 text-center text-sm text-muted-foreground">{{ users.length ? 'No matching users' : 'No users' }}</p>
        </div>
        <p v-if="access.authEnabled && access.userIds.length === 0" class="text-sm text-amber-300">No users assigned. All invocations will be denied.</p>
        <p v-else-if="!access.authEnabled" class="text-xs text-muted-foreground">Anonymous invocation is allowed. Assignments are retained when authentication is disabled.</p>
    </div>
</template>
