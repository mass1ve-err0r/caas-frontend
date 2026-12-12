<!--
Created by Saadat Baig, 09.12.2026
-->
<script setup>
import { SidebarProvider, SidebarInset, SidebarTrigger } from '@/shadcn/components/sidebar'
import AppSidebar from '@/components/app_sidebar.vue'
</script>

<template>
    <SidebarProvider :style="{ '--sidebar-width': '14rem', '--sidebar-width-icon': '3rem' }">
        <AppSidebar />
        <SidebarInset class="min-w-0 bg-background">
            <div class="px-4 pt-4 md:hidden">
                <SidebarTrigger aria-label="Toggle sidebar" />
            </div>
            <main class="min-w-0 flex-1 px-4 py-6 md:px-7 md:pt-2 md:pb-9 lg:px-9 md:[&>section>header:first-child]:min-h-12">
                <RouterView :key="$route.path" />
            </main>
        </SidebarInset>
    </SidebarProvider>
</template>
