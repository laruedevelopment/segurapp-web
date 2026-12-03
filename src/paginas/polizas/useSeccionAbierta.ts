import { useState } from 'react'

/** Si una sección secundaria de la póliza está abierta: arranca cerrada y recuerda la elección en este equipo. */
export function useSeccionAbierta(clave: string) {
  const completa = `segurapp.seccion.${clave}`
  const [abierta, setAbierta] = useState(() => {
    try {
      return localStorage.getItem(completa) === '1'
    } catch {
      return false
    }
  })
  const alternar = () =>
    setAbierta((a) => {
      try {
        localStorage.setItem(completa, a ? '0' : '1')
      } catch {
        /* sin almacenamiento: solo dura mientras la pantalla esté abierta */
      }
      return !a
    })
  return [abierta, alternar] as const
}
