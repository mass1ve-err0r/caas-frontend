//
// Created by Saadat Baig, 09.12.2026
//

import { useRouter } from 'vue-router'
import { api_request } from '@/lib/api'
import { use_auth_store } from '@/stores/auth'

export function use_admin_api() {
    const auth = use_auth_store()
    const router = useRouter()

    return async function admin_request(path, options = {}) {
        try {
            return await api_request(path, { ...options, csrf_token: auth.csrf_token })
        } catch (error) {
            if (error.status === 401) {
                auth.clear_session()
                await router.replace({ name: 'login' })
            }
            throw error
        }
    }
}
