<script setup lang="ts">
import logo from '@/assets/juan-nutrisyon-logo.webp'
import PwaUpdatePrompt from '@/components/PwaUpdatePrompt.vue'
</script>

<template>
  <v-app>
    <v-app-bar flat color="surface" border="b" height="68">
      <v-container class="d-flex align-center py-0">
        <router-link to="/" class="brand-home" aria-label="Juan Nutrisyon home">
          <img :src="logo" alt="" class="brand-logo" width="150" height="21">
        </router-link>
        <v-spacer />
        <v-chip v-if="$route.name === 'improve'" size="small" color="primary" variant="tonal">Review required</v-chip>
        <v-btn v-else to="/improve" variant="text" size="small" class="improve-link">Help improve scanning</v-btn>
      </v-container>
    </v-app-bar>

    <v-main>
      <router-view />
    </v-main>

    <v-footer class="justify-center text-caption text-medium-emphasis py-5">
      Images stay in your browser during this scan.
    </v-footer>
    <PwaUpdatePrompt />
  </v-app>
</template>
