export default defineAppConfig({
  ui: {
    colors: {
      primary: 'blue',
      neutral: 'slate'
    },
    toast: {
      slots: {
        root: 'rounded-xl shadow-lg ring-1 ring-slate-900/10 bg-slate-900 text-white px-4 py-2.5 backdrop-blur-md',
        title: 'text-sm font-medium text-white',
        description: 'text-xs text-slate-300',
        close: 'text-slate-400 hover:text-white',
        progress: 'hidden'
      }
    }
  }
})
