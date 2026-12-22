import { Link, useSearchParams } from 'react-router-dom'
import type { ReactNode } from 'react'
import type { ApiError } from '../../../lib/api'
import { useAuth } from '../../../lib/auth'
import { esGerencia } from '../../../lib/roles'
import { puedeEscribir } from '../../tiktok/permisos'
import { Aviso } from '../../ui'
import { AccesoAgente } from './AccesoAgente'
import { Clientes } from './Clientes'
import { Inventario } from './Inventario'
import { Movimientos } from './Movimientos'

const SECCIONES = [
  { id: 'inventario', nombre: 'Inventario' },
  { id: 'clientes', nombre: 'Clientes' },
  { id: 'movimientos', nombre: 'Movimientos' },
  { id: 'agente', nombre: 'Agente' },
] as const

/** Gestión de Negocio: inventario, clientes, su auditoría y qué puede hacer el agente con ellos. */
export function GestionNegocio({ onCambio }: { onCambio: () => void }) {
  const { usuario } = useAuth()
  const [params] = useSearchParams()
  const seccion = SECCIONES.find((s) => s.id === params.get('seccion'))?.id ?? 'inventario'
  const escribe = puedeEscribir(usuario, new Date())
  const gerencia = escribe && esGerencia(usuario)
  return (
    <>
      <nav aria-label="Secciones de Gestión de Negocio" className="flex gap-1 overflow-x-auto rounded-xl bg-muted p-1">
        {SECCIONES.map((s) => (
          <Link key={s.id} to={`/portal/herramientas?categoria=negocio&seccion=${s.id}`} replace aria-current={seccion === s.id ? 'page' : undefined}
            className={`flex min-h-10 flex-1 items-center justify-center whitespace-nowrap rounded-lg px-3 text-sm font-semibold transition-colors ${
              seccion === s.id ? 'bg-surface text-primary shadow-sm' : 'text-ink-muted hover:text-ink'}`}>{s.nombre}</Link>
        ))}
      </nav>
      {seccion === 'inventario' && <Inventario escribe={escribe} elimina={gerencia} onCambio={onCambio} />}
      {seccion === 'clientes' && <Clientes escribe={escribe} elimina={gerencia} />}
      {seccion === 'movimientos' && <Movimientos />}
      {/* Autorizar teléfonos lo decide el dueño: nunca desde «ver como», ni con permiso de edición. */}
      {seccion === 'agente' && <AccesoAgente gestiona={gerencia && !usuario?.impersonado_por} />}
    </>
  )
}

/** Error de carga, con salida a Suscripción cuando lo que falta es plan. */
export function ErrorCarga({ error }: { error: ApiError }) {
  return (
    <Aviso tipo="error">
      {error.message}{' '}
      {error.status === 402 && <Link to="/portal/cuenta?vista=suscripcion" className="font-semibold underline">Ver planes</Link>}
    </Aviso>
  )
}

export function Campo({ etiqueta, ayuda, className = '', children }: { etiqueta: string; ayuda?: string; className?: string; children: ReactNode }) {
  return (
    <label className={`block text-sm font-medium ${className}`}>{etiqueta}{children}
      {ayuda && <span className="mt-1 block text-xs font-normal text-ink-muted">{ayuda}</span>}
    </label>
  )
}

export function VerMas({ mostrados, total, cargando, onMas }: { mostrados: number; total: number; cargando: boolean; onMas: () => void }) {
  if (mostrados >= total) return null
  return (
    <div className="text-center">
      {mostrados >= 200 ? <p className="text-sm text-ink-muted">Se muestran 200 de {total}. Usa el buscador para encontrar el resto.</p>
        : <button type="button" className="btn-ghost" disabled={cargando} onClick={onMas}>Ver más ({total - mostrados})</button>}
    </div>
  )
}
