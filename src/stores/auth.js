//
// Created by Saadat Baig, 09.12.2026
//

import { defineStore } from 'pinia'
import { ref } from 'vue'
import { api_request } from '@/lib/api'

export const use_auth_store = defineStore('auth', () => {
    const user = ref(null)
    const csrf_token = ref(null)

    function set_session(session) {
        user.value = session.user
        csrf_token.value = session.csrfToken
    }

    function clear_session() {
        user.value = null
        csrf_token.value = null
    }

    async function restore_session() {
        try {
            set_session(await api_request('/admin/auth/me'))
        } catch (error) {
            clear_session()
            if (error.status !== 401) {
                throw error
            }
        }
    }

    async function login(username, password) {
        set_session(await api_request('/admin/auth/login', {
            method: 'POST',
            headers: { 'X-CAAS-Login': '1' },
            body: { username, password }
        }))
    }

    async function logout() {
        try {
            await api_request('/admin/auth/logout', {
                method: 'POST',
                csrf_token: csrf_token.value
            })
        } catch (error) {
            if (error.status !== 401) {
                throw error
            }
        }
        clear_session()
    }

    return { user, csrf_token, restore_session, login, logout, clear_session }
})
