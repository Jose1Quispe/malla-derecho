// Piezas de interfaz reutilizables
export function Campo({ label, ...props }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-slate-700">{label}</span>
      <input
        className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-slate-900 outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-700/20"
        {...props}
      />
    </label>
  )
}

export function Boton({ children, variante = 'primario', className = '', ...props }) {
  const estilos = variante === 'primario'
    ? 'bg-blue-800 text-white hover:bg-blue-900'
    : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
  return (
    <button className={`rounded-md px-4 py-2 font-medium transition disabled:opacity-50 ${estilos} ${className}`} {...props}>
      {children}
    </button>
  )
}

export function Aviso({ tipo = 'error', children }) {
  if (!children) return null
  const c = tipo === 'error' ? 'border-red-200 bg-red-50 text-red-800' : 'border-green-200 bg-green-50 text-green-800'
  return <p className={`rounded-md border px-3 py-2 text-sm ${c}`}>{children}</p>
}

// Pantalla de carga única (misma en todas partes, para que no "salte" el contenido)
export function Cargando() {
  return (
    <div className="grid min-h-[60vh] place-items-center">
      <span className="h-9 w-9 animate-spin rounded-full border-4 border-blue-900/20 border-t-rose-900" aria-label="Cargando" />
    </div>
  )
}
