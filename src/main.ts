import { mount } from 'svelte'
import './app.css'
import App from './ui/App.svelte'
import { browserStore } from './ui/storage'
import { applyTheme, loadTheme } from './ui/theme'

// Before mounting, so the saved look shows without a flash of the default one.
applyTheme(loadTheme(browserStore()))

const app = mount(App, {
  target: document.getElementById('app')!,
})

export default app
