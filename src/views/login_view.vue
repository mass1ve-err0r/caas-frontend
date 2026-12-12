<!--
Created by Saadat Baig, 09.12.2026
-->
<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { Terminal } from 'lucide-vue-next'
import { Button } from '@/shadcn/components/button'
import { Card, CardHeader, CardTitle, CardContent } from '@/shadcn/components/card'
import { Input } from '@/shadcn/components/input'
import { use_auth_store } from '@/stores/auth'

const router = useRouter()
const auth = use_auth_store()
const username = ref('')
const password = ref('')
const pending = ref(false)
const error = ref('')

async function login() {
    if (pending.value) {
        return
    }
    pending.value = true
    error.value = ''
    try {
        await auth.login(username.value, password.value)
        await router.replace({ name: 'overview' })
    } catch (cause) {
        error.value = cause.message
    } finally {
        password.value = ''
        pending.value = false
    }
}
</script>

<template>
    <main class="grid min-h-dvh place-items-center px-5 py-10">
        <div class="w-full max-w-sm">
            <div class="mb-7 flex items-center justify-center gap-2.5 text-lg font-semibold tracking-tight">
                <span class="grid size-9 place-items-center rounded-lg bg-primary text-primary-foreground">
                    <Terminal class="size-5" />
                </span>
                CAAS
            </div>
            <Card class="gap-5 shadow-none">
                <CardHeader><CardTitle class="text-xl">Sign in</CardTitle></CardHeader>
                <CardContent>
                    <form class="space-y-4" @submit.prevent="login">
                        <div class="space-y-2">
                            <label for="username" class="text-sm font-medium">Username</label>
                            <Input id="username" v-model="username" autocomplete="username" required :disabled="pending" />
                        </div>
                        <div class="space-y-2">
                            <label for="password" class="text-sm font-medium">Password</label>
                            <Input id="password" v-model="password" type="password" autocomplete="current-password" required :disabled="pending" />
                        </div>
                        <p v-if="error" role="alert" class="text-sm text-destructive">{{ error }}</p>
                        <Button type="submit" class="mt-2 w-full" :disabled="pending">
                            {{ pending ? 'Signing in…' : 'Sign in' }}
                        </Button>
                    </form>
                </CardContent>
            </Card>
        </div>
    </main>
</template>
