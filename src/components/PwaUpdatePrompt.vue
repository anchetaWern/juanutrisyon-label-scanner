<script setup lang="ts">
import { useRegisterSW } from 'virtual:pwa-register/vue'

const { needRefresh, offlineReady, updateServiceWorker } = useRegisterSW()
</script>

<template>
  <v-snackbar :model-value="needRefresh" :timeout="-1" color="primary" location="bottom">
    A new version is available.
    <template #actions>
      <v-btn variant="text" @click="updateServiceWorker()">Reload</v-btn>
      <v-btn variant="text" @click="needRefresh = false">Later</v-btn>
    </template>
  </v-snackbar>
  <v-snackbar :model-value="offlineReady" :timeout="5000" location="bottom" @update:model-value="offlineReady = false">
    Ready to work offline after your first scan.
  </v-snackbar>
</template>
