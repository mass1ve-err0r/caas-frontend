<!--
Created by Saadat Baig, 09.12.2026
-->
<script setup>
import { ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Activity, Boxes, ChevronsUpDown, LayoutDashboard, LogOut, PanelLeft, Play, Settings, Terminal, UserRound, Users } from 'lucide-vue-next'
import { toast } from 'vue-sonner'
import { Sidebar, SidebarHeader, SidebarContent, SidebarFooter, SidebarGroup, SidebarMenu, SidebarMenuItem, SidebarMenuButton, useSidebar } from '@/shadcn/components/sidebar'
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem } from '@/shadcn/components/dropdown-menu'
import { use_auth_store } from '@/stores/auth'

const route = useRoute()
const router = useRouter()
const auth = use_auth_store()
const { isMobile, open, openMobile, setOpenMobile, toggleSidebar } = useSidebar()
const pending = ref(false)
const links = [
    { name: 'overview', title: 'Overview', icon: LayoutDashboard },
    { name: 'functions', title: 'Functions', icon: Boxes },
    { name: 'runtime', title: 'Runtime', icon: Activity },
    { name: 'playground', title: 'Playground', icon: Play },
    { name: 'server_settings', title: 'Server settings', icon: Settings },
    { name: 'users', title: 'Users', icon: Users }
]

watch(() => route.path, () => setOpenMobile(false))

async function logout() {
    if (pending.value) {
        return
    }
    pending.value = true
    try {
        await auth.logout()
        await router.replace({ name: 'login' })
    } catch (error) {
        toast.error(error.message)
    } finally {
        pending.value = false
    }
}
</script>

<template>
    <Sidebar collapsible="icon">
        <SidebarHeader class="h-16 shrink-0 justify-center">
            <SidebarMenu>
                <SidebarMenuItem>
                    <SidebarMenuButton
                        size="lg"
                        tooltip="Toggle sidebar"
                        aria-label="Toggle sidebar"
                        :aria-expanded="isMobile ? openMobile : open"
                        @click="toggleSidebar"
                    >
                        <span class="flex aspect-square size-8 shrink-0 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
                            <Terminal class="size-4" />
                        </span>
                        <span class="flex-1 truncate font-semibold group-data-[collapsible=icon]:hidden">CAAS</span>
                        <PanelLeft class="ml-auto size-4 text-muted-foreground group-data-[collapsible=icon]:hidden" />
                    </SidebarMenuButton>
                </SidebarMenuItem>
            </SidebarMenu>
        </SidebarHeader>
        <SidebarContent>
            <SidebarGroup>
                <SidebarMenu>
                    <SidebarMenuItem v-for="link in links" :key="link.name">
                        <SidebarMenuButton as-child :tooltip="link.title" :is-active="route.name === link.name || (link.name === 'functions' && route.name === 'function_detail')">
                            <RouterLink :to="{ name: link.name }">
                                <component :is="link.icon" />
                                <span class="group-data-[collapsible=icon]:hidden">{{ link.title }}</span>
                            </RouterLink>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarGroup>
        </SidebarContent>
        <SidebarFooter>
            <SidebarMenu>
                <SidebarMenuItem>
                    <DropdownMenu>
                        <DropdownMenuTrigger as-child>
                            <SidebarMenuButton size="lg" :tooltip="auth.user?.username || 'Account'" aria-label="Account menu" class="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground">
                                <span class="flex aspect-square size-8 shrink-0 items-center justify-center rounded-lg bg-sidebar-accent text-sidebar-accent-foreground">
                                    <UserRound class="size-4" />
                                </span>
                                <span class="flex-1 truncate font-medium group-data-[collapsible=icon]:hidden">{{ auth.user?.username }}</span>
                                <ChevronsUpDown class="ml-auto size-4 group-data-[collapsible=icon]:hidden" />
                            </SidebarMenuButton>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent :side="isMobile ? 'bottom' : 'right'" align="end" :side-offset="4" class="min-w-36 rounded-lg">
                            <DropdownMenuItem :disabled="pending" @select="logout"><LogOut class="size-4" /> Sign out</DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                </SidebarMenuItem>
            </SidebarMenu>
        </SidebarFooter>
    </Sidebar>
</template>
