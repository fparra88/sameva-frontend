import { Link } from 'react-router-dom'
import type { Categoria, Estado } from './categorias'

const TONO: Record<Estado['tono'], string> = { ok: 'text-success', gris: 'text-ink-muted', aviso: 'text-danger' }

export interface Mosaico { categoria: Categoria; /** null = todavía no se sabe (cargando o la consulta falló). */ estado: Estado | null }

/** Portada de Herramientas: un icono grande por categoría. Formularios tiene pantalla propia y se abre directo. */
export function MosaicoCategorias({ mosaicos }: { mosaicos: Mosaico[] }) {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3" aria-label="Categorías de herramientas">
      {mosaicos.map(({ categoria: { id, nombre, descripcion, Icono }, estado }) => (
        <li key={id}>
          <Link to={id === 'formularios' ? '/portal/formularios' : `/portal/herramientas?categoria=${id}`}
            className="card group flex h-full flex-col p-2 transition-colors duration-200 hover:border-primary/50 focus-visible:rounded-2xl">
            <span className="grid h-28 place-items-center rounded-xl bg-primary-soft text-primary transition-colors duration-200 group-hover:bg-primary group-hover:text-on-primary sm:h-40">
              <Icono weight="duotone" className="size-16 sm:size-20" aria-hidden />
            </span>
            <span className="flex flex-1 flex-col px-2 pb-2 pt-3 sm:px-3">
              <span className="font-display text-base font-bold leading-tight sm:text-lg">{nombre}</span>
              <span className="mt-1 hidden text-sm text-ink-muted sm:block">{descripcion}</span>
              <span className={`mt-auto min-h-7 pt-2 text-sm font-semibold ${estado ? TONO[estado.tono] : ''}`}>{estado?.texto}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  )
}
