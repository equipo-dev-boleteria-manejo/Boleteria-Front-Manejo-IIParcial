/**
 * Utilidades para abrir o generar el comprobante de un boleto sin dependencias
 * externas. Se usa desde la vista "Mis boletos" para ofrecer una descarga por
 * cada boleto, incluso cuando la venta no guardó una URL de comprobante.
 */

export interface DatosImpresionBoleto {
  pasajero: string
  cedula?: string
  ruta?: string
  bus?: string
  asiento: number
  fechaHora?: string
  total: number
  estado: string
  codigo?: string
}

export function escaparHtml(valor: unknown): string {
  return String(valor ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;')
}

export function construirHtmlBoleto(datos: DatosImpresionBoleto): string {
  const filas: Array<[string, string]> = [
    ['Pasajero', datos.pasajero],
    ['Cédula', datos.cedula ?? '—'],
    ['Ruta', datos.ruta ?? '—'],
    ['Bus', datos.bus ?? '—'],
    ['Asiento', `#${datos.asiento}`],
    ['Fecha / hora', datos.fechaHora ?? '—'],
    ['Total', `$${Number(datos.total ?? 0).toFixed(2)}`],
    ['Estado', datos.estado],
  ]

  const contenido = filas
    .map(
      ([etiqueta, valor]) => `
        <tr>
          <th>${escaparHtml(etiqueta)}</th>
          <td>${escaparHtml(valor)}</td>
        </tr>`,
    )
    .join('')

  return `<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Boleto · ${escaparHtml(datos.pasajero)}</title>
  <style>
    body { font-family: system-ui, -apple-system, "Segoe UI", sans-serif; color: #0f172a; margin: 0; padding: 32px; background: #f8fafc; }
    main { max-width: 640px; margin: 0 auto; background: #fff; border: 1px solid #e2e8f0; border-radius: 16px; padding: 28px; }
    h1 { font-size: 20px; margin: 0 0 4px; }
    p { color: #64748b; font-size: 12px; margin: 0 0 20px; }
    table { width: 100%; border-collapse: collapse; font-size: 14px; }
    th, td { padding: 10px 12px; border-bottom: 1px solid #e2e8f0; text-align: left; }
    th { width: 38%; color: #64748b; font-size: 11px; text-transform: uppercase; letter-spacing: .08em; }
    td { font-weight: 700; }
    footer { margin-top: 24px; font-size: 11px; color: #94a3b8; text-align: center; }
    @media print { body { background: #fff; padding: 0; } main { border: 0; border-radius: 0; } }
  </style>
</head>
<body>
  <main>
    <h1>Comprobante de boleto</h1>
    <p>Presenta este documento al momento del abordaje.</p>
    <table>${contenido}</table>
    ${datos.codigo ? `<footer>Código: ${escaparHtml(datos.codigo)}</footer>` : ''}
  </main>
</body>
</html>`
}

/** Abre una URL de comprobante ya existente en una pestaña nueva. */
export function abrirComprobante(url: string): boolean {
  if (typeof window === 'undefined') return false

  try {
    const destino = new URL(url, window.location.href)
    if (destino.protocol !== 'http:' && destino.protocol !== 'https:') return false
    const ventana = window.open(destino.href, '_blank', 'noopener,noreferrer')
    return Boolean(ventana)
  } catch {
    return false
  }
}

/**
 * Genera un HTML imprimible para el boleto y lo abre en una pestaña nueva.
 * Si el navegador bloquea `window.open`, usa un Blob como respaldo.
 */
export function descargarBoletoComoHtml(datos: DatosImpresionBoleto): void {
  if (typeof window === 'undefined') return

  const html = construirHtmlBoleto(datos)
  const ventana = window.open('', '_blank')

  if (ventana && ventana.document) {
    ventana.document.open()
    ventana.document.write(html)
    ventana.document.close()
    return
  }

  const blob = new Blob([html], { type: 'text/html;charset=utf-8' })
  const href = URL.createObjectURL(blob)
  const ancla = document.createElement('a')
  ancla.href = href
  ancla.target = '_blank'
  ancla.rel = 'noopener noreferrer'
  ancla.download = `boleto-${datos.asiento}.html`
  document.body.appendChild(ancla)
  ancla.click()
  ancla.remove()
  URL.revokeObjectURL(href)
}
