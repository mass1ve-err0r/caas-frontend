<!--
Created by Saadat Baig, 09.12.2026
-->
<script setup>
import { computed } from 'vue'
import { CodeBlock, CodeBlockHeader, CodeBlockTitle, CodeBlockActions, CodeBlockCopyButton, CodeBlockContent, CodeBlockLine, CodeBlockToken, useHighlightedCode } from '@/shadcn/components/code-block'

const props = defineProps({ manifest: Object })
const code = computed(() => JSON.stringify(props.manifest, null, 2))
const lines = useHighlightedCode(code, 'json')
</script>

<template>
    <CodeBlock v-if="manifest != null">
        <CodeBlockHeader>
            <CodeBlockTitle>Manifest JSON</CodeBlockTitle>
            <CodeBlockActions><CodeBlockCopyButton :value="code" /></CodeBlockActions>
        </CodeBlockHeader>
        <CodeBlockContent line-numbers>
            <CodeBlockLine v-for="(line, index) in lines" :key="index"><CodeBlockToken v-for="(token, i) in line" :key="i" :token="token" /></CodeBlockLine>
        </CodeBlockContent>
    </CodeBlock>
    <p v-else class="text-sm text-muted-foreground">Manifest unavailable.</p>
</template>
