import './style.css'
import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import { router } from './router'

// Vuetify
import 'vuetify/styles'
import { createVuetify } from 'vuetify'
import * as components from 'vuetify/components'
import * as directives from 'vuetify/directives'
import '@mdi/font/css/materialdesignicons.css'

const vuetify = createVuetify({
  components,
  directives,
  theme: {
    defaultTheme: 'artesaoClaro',
    themes: {
      artesaoClaro: {
        dark: false,
        colors: {
          background: '#FBF7F2',
          surface: '#FFFFFF',
          'surface-variant': '#F5EDE3',
          primary: '#D95D24',
          'on-primary': '#FFFFFF',
          secondary: '#E88D34',
          'on-secondary': '#FFFFFF',
          error: '#C83E37',
          warning: '#E59A24',
          success: '#2E7D52',
          info: '#D97724',
          'on-background': '#1F1B18',
          'on-surface': '#1F1B18',
        },
      },
    },
  },
  defaults: {
    VBtn: {
      rounded: 'lg',
    },
    VCard: {
      rounded: 'lg',
    },
  },
})

const app = createApp(App)

app.use(createPinia())
app.use(router)
app.use(vuetify)

app.mount('#app')