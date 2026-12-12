//
// Created by Saadat Baig, 09.12.2026
//

import { createRouter, createWebHistory } from 'vue-router'
import { use_auth_store } from '@/stores/auth'
import AppShell from '@/components/app_shell.vue'
import LoginView from '@/views/login_view.vue'
import OverviewView from '@/views/overview_view.vue'
import FunctionsView from '@/views/functions_view.vue'
import FunctionDetailView from '@/views/function_detail_view.vue'
import RuntimeView from '@/views/runtime_view.vue'
import UsersView from '@/views/users_view.vue'
import ServerSettingsView from '@/views/server_settings_view.vue'
import PlaygroundView from '@/views/playground_view.vue'

export const router = createRouter({
    history: createWebHistory(import.meta.env.BASE_URL),
    routes: [
        { path: '/login', name: 'login', component: LoginView },
        {
            path: '/',
            component: AppShell,
            meta: { requires_auth: true },
            children: [
                { path: '', name: 'overview', component: OverviewView },
                { path: 'functions', name: 'functions', component: FunctionsView },
                { path: 'functions/:name', name: 'function_detail', component: FunctionDetailView },
                { path: 'runtime', name: 'runtime', component: RuntimeView },
                { path: 'playground', name: 'playground', component: PlaygroundView },
                { path: 'settings', name: 'server_settings', component: ServerSettingsView },
                { path: 'users', name: 'users', component: UsersView }
            ]
        },
        { path: '/:pathMatch(.*)*', redirect: '/' }
    ]
})

router.beforeEach(async (to) => {
    const auth = use_auth_store()
    if (!auth.user) {
        try {
            await auth.restore_session()
        } catch {
            // Login remains reachable when the backend is unavailable.
        }
    }
    if (to.meta.requires_auth && !auth.user) {
        return { name: 'login' }
    }
    if (to.name === 'login' && auth.user) {
        return { name: 'overview' }
    }
})
