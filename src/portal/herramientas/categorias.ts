import { CalendarDots, ClipboardText, CreditCard, Database, Files, Paperclip, PuzzlePiece, Storefront, type Icon } from '@phosphor-icons/react'
import type { Herramienta } from '../../lib/tipos'

/** Categorías de la portada de Herramientas. `negocio`, `archivos` y `formularios` no salen de `tenant_tools`: tienen su propia API. */
export type CategoriaId = 'negocio' | 'calendario' | 'documentos' | 'bases' | 'cobros' | 'archivos' | 'formularios' | 'otras'

export interface Categoria { id: CategoriaId; nombre: string; descripcion: string; Icono: Icon }

export const CATEGORIAS: Categoria[] = [
  { id: 'negocio', nombre: 'Gestión de Negocio', descripcion: 'Tu inventario y tus clientes, con historial de cada cambio.', Icono: Storefront },
  { id: 'calendario', nombre: 'Calendario', descripcion: 'Consultar horarios y agendar, mover o cancelar citas.', Icono: CalendarDots },
  { id: 'documentos', nombre: 'Hojas y documentos', descripcion: 'Precios, stock o preguntas frecuentes desde Google.', Icono: Files },
  { id: 'bases', nombre: 'Bases de datos', descripcion: 'Consultar la información de tu propio sistema.', Icono: Database },
  { id: 'cobros', nombre: 'Cobros', descripcion: 'Generar links de pago dentro de la conversación.', Icono: CreditCard },
  { id: 'archivos', nombre: 'Archivos', descripcion: 'Mandar catálogos, listas y fotos por WhatsApp.', Icono: Paperclip },
  { id: 'formularios', nombre: 'Formularios', descripcion: 'Crear formularios y enviarlos por WhatsApp.', Icono: ClipboardText },
  { id: 'otras', nombre: 'Otras conexiones', descripcion: 'Conexiones a la medida de tu negocio.', Icono: PuzzlePiece },
]

/** La única herramienta de cobro; clave fija de services/herramientas_pagos_connect.py. */
const CLAVE_COBRO = 'generar_cobro_connect'

/** Un tipo desconocido cae en «otras»: ninguna herramienta conectada puede quedar sin mostrarse. */
export function categoriaDe(h: Pick<Herramienta, 'tool_key' | 'tool_type' | 'gestionada'>): CategoriaId {
  if (h.gestionada) return 'calendario'
  if (h.tool_key === CLAVE_COBRO) return 'cobros'
  if (h.tool_type === 'google_sheets' || h.tool_type === 'google_docs') return 'documentos'
  if (h.tool_type === 'db_externa' || h.tool_type === 'sql_lectura') return 'bases'
  return 'otras'
}

export interface Estado { texto: string; tono: 'ok' | 'gris' | 'aviso' }

/** Resumen de una categoría para su mosaico. */
export function estadoDe(lista: Pick<Herramienta, 'is_enabled' | 'estado'>[]): Estado {
  if (lista.length === 0) return { texto: 'Sin conectar', tono: 'gris' }
  if (lista.some((h) => h.estado === 'requiere_atencion')) return { texto: 'Requiere atención', tono: 'aviso' }
  const activas = lista.filter((h) => h.is_enabled).length
  if (activas === 0) return { texto: lista.length === 1 ? 'Pausada' : 'Todas pausadas', tono: 'gris' }
  if (activas < lista.length) return { texto: `${activas} de ${lista.length} activas`, tono: 'ok' }
  return { texto: activas === 1 ? '1 activa' : `${activas} activas`, tono: 'ok' }
}
