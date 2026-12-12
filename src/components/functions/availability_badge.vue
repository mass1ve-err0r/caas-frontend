<!--
Created by Saadat Baig, 09.12.2026
-->
<script setup>
import { Badge } from '@/shadcn/components/badge'
defineProps({ message: String })
</script>

<template>
    <Badge v-if="message" variant="outline" class="border-amber-500/30 bg-amber-500/10 text-amber-300">Maintenance</Badge>
    <Badge v-else variant="outline" class="text-muted-foreground">Available</Badge>
</template>
