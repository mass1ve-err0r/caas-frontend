<!--
Created by Saadat Baig, 09.12.2026
-->
<script setup>
import { useId } from 'vue'
import { Field, FieldLabel } from '@/shadcn/components/field'
import { NumberField, NumberFieldContent, NumberFieldDecrement, NumberFieldIncrement, NumberFieldInput } from '@/shadcn/components/number-field'

const config = defineModel({ type: Object, required: true })
defineProps({ disabled: Boolean })
const id = useId()
const fields = [
    { key: 'ttl', label: 'Idle TTL (seconds)', min: -1 },
    { key: 'memoryMaxMb', label: 'Memory limit (MiB)', min: 1 },
    { key: 'cpuMaxPercent', label: 'CPU quota (%)', min: 1 },
    { key: 'tasksMax', label: 'Task limit', min: 2 }
]
</script>

<template>
    <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field v-for="field in fields" :key="field.key">
            <NumberField :id="`${id}-${field.key}`" :model-value="config[field.key]" :min="field.min" :max="2147483647" :step="1" :disabled="disabled" :format-options="{ useGrouping: false, maximumFractionDigits: 0 }" @update:model-value="value => config = { ...config, [field.key]: value }">
                <FieldLabel :for="`${id}-${field.key}`">{{ field.label }}</FieldLabel>
                <NumberFieldContent class="mt-2">
                    <NumberFieldDecrement />
                    <NumberFieldInput />
                    <NumberFieldIncrement />
                </NumberFieldContent>
            </NumberField>
        </Field>
        <p class="text-xs text-muted-foreground sm:col-span-2">TTL -1 keeps the fork server loaded; 100% CPU equals one core. Changing memory limits can terminate an active worker.</p>
    </div>
</template>
