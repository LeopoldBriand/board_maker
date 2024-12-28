import { createApp } from 'vue'

// Vuetify
import 'vuetify/styles'
import { createVuetify } from 'vuetify'
import * as components from 'vuetify/components'
import * as directives from 'vuetify/directives'
import '@mdi/font/css/materialdesignicons.css'
import { VTreeview } from 'vuetify/labs/VTreeview'

// Components
import App from './App.vue'

const vuetify = createVuetify({
    components: { ...components, VTreeview },
    directives,
    icons: {
        defaultSet: 'mdi',
    },
})

createApp(App).use(vuetify).mount('#app')
