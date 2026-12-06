<template>
  <v-app-bar
    color="surface"
    elevation="1"
    class="navbar-artesanal"
  >
    <v-app-bar-title class="font-weight-bold d-flex align-center">
      <v-icon icon="mdi-pot-mix-outline" color="primary" class="mr-2" />
      <span class="text-primary">MaisArtesão</span>
      <span class="text-body-2 text-medium-emphasis font-weight-regular ml-2 d-none d-sm-inline">
        — Feira de Currais Novos
      </span>
    </v-app-bar-title>

    <v-spacer />

    <div v-if="authStore.user" class="d-flex align-center ga-2 mr-3">
      <v-chip
        color="primary"
        size="small"
        variant="tonal"
        class="font-weight-bold"
      >
        {{ authStore.user.tipo }}
      </v-chip>
      <span class="text-subtitle-2 font-weight-medium d-none d-md-inline">
        {{ authStore.user.nome || authStore.user.email }}
      </span>
    </div>

    <v-btn
      icon="mdi-logout"
      color="primary"
      variant="text"
      title="Sair"
      @click="handleLogout"
    />
  </v-app-bar>
</template>

<script setup lang="ts">
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth.store'

const authStore = useAuthStore()
const router = useRouter()

const handleLogout = () => {
  authStore.logout()
  router.push('/login')
}
</script>

<style scoped>
.navbar-artesanal {
  border-bottom: 2px solid #d95d24;
}
</style>