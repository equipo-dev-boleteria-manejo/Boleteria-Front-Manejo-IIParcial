/** Utilidades para la foto de perfil: validación y lectura como data URL. */

export const FOTO_PERFIL_MAX_BYTES = 2 * 1024 * 1024
const TIPOS_PERMITIDOS = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp']

export function validarFotoPerfil(file: File): string | null {
  if (!TIPOS_PERMITIDOS.includes(file.type)) {
    return 'La foto debe ser PNG, JPG o WEBP.'
  }
  if (file.size > FOTO_PERFIL_MAX_BYTES) {
    return 'La foto no puede superar los 2 MB.'
  }
  return null
}

export function leerFotoPerfil(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (typeof FileReader === 'undefined') {
      reject(new Error('Tu navegador no permite leer imágenes.'))
      return
    }
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result ?? ''))
    reader.onerror = () => reject(new Error('No se pudo leer la imagen seleccionada.'))
    reader.readAsDataURL(file)
  })
}
