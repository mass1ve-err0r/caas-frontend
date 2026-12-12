<!--
Created by Saadat Baig, 09.12.2026
-->
<script setup>
import { Badge } from '@/shadcn/components/badge'
defineProps({ item: { type: Object, required: true } })
</script>

<template>
    <Badge v-if="item.runtime == null" variant="outline" class="text-muted-foreground">Unknown</Badge>
    <Badge v-else-if="item.runtime.loaded" variant="outline" class="border-emerald-500/30 bg-emerald-500/10 text-emerald-300">Loaded</Badge>
    <Badge v-else variant="secondary">Cold</Badge>
</template>
