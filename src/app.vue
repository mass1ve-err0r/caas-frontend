<!--
Created by Saadat Baig, 09.12.2026
-->
<script setup>
import 'vue-sonner/style.css'
import { Toaster } from '@/shadcn/components/sonner'
</script>

<template>
    <RouterView />
    <Toaster theme="dark" position="bottom-right" />
</template>
