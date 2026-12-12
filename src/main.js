//
// Created by Saadat Baig, 09.12.2026
//

import { createApp } from 'vue'
import { createPinia } from 'pinia'
import { router } from '@/router'
import App from './app.vue'
import './style.css'

const app = createApp(App)
app.use(createPinia())
app.use(router)
app.mount('#app')
