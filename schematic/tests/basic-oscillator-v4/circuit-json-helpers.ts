import type { AnyCircuitElement } from "tscircuit"

export function sourceComponents(
  circuitJson: AnyCircuitElement[],
): AnyCircuitElement[] {
  return circuitJson.filter((element) => element.type === "source_component")
}

export function sourceTraces(
  circuitJson: AnyCircuitElement[],
): AnyCircuitElement[] {
  return circuitJson.filter((element) => element.type === "source_trace")
}

export type CourtyardBounds = {
  minX: number
  maxX: number
  minY: number
  maxY: number
}

type SourceComponentElement = AnyCircuitElement & {
  type: "source_component"
  name: string
  source_component_id: string
}

type PcbComponentElement = AnyCircuitElement & {
  type: "pcb_component"
  pcb_component_id: string
  source_component_id: string
}

type PcbCourtyardRectElement = AnyCircuitElement & {
  type: "pcb_courtyard_rect"
  pcb_component_id: string
  center: { x: number; y: number }
  width: number
  height: number
}

type PcbCourtyardOutlineElement = AnyCircuitElement & {
  type: "pcb_courtyard_outline"
  pcb_component_id: string
  outline: Array<{ x: number; y: number }>
}

/** Real rendered courtyard extent of a component, rect or outline. */
export function courtyardBounds(
  circuitJson: AnyCircuitElement[],
  name: string,
): CourtyardBounds {
  const sourceComponent = circuitJson.find(
    (element): element is SourceComponentElement =>
      element.type === "source_component" && element.name === name,
  )
  const pcbComponent = circuitJson.find(
    (element): element is PcbComponentElement =>
      element.type === "pcb_component" &&
      element.source_component_id === sourceComponent?.source_component_id,
  )
  const courtyardRect = circuitJson.find(
    (element): element is PcbCourtyardRectElement =>
      element.type === "pcb_courtyard_rect" &&
      element.pcb_component_id === pcbComponent?.pcb_component_id,
  )

  if (courtyardRect) {
    return {
      minX: courtyardRect.center.x - courtyardRect.width / 2,
      maxX: courtyardRect.center.x + courtyardRect.width / 2,
      minY: courtyardRect.center.y - courtyardRect.height / 2,
      maxY: courtyardRect.center.y + courtyardRect.height / 2,
    }
  }

  const courtyardOutline = circuitJson.find(
    (element): element is PcbCourtyardOutlineElement =>
      element.type === "pcb_courtyard_outline" &&
      element.pcb_component_id === pcbComponent?.pcb_component_id,
  )

  if (!courtyardOutline || courtyardOutline.outline.length === 0) {
    throw new Error(`${name} courtyard was not rendered`)
  }

  return courtyardOutline.outline.reduce<CourtyardBounds>(
    (bounds, point) => ({
      minX: Math.min(bounds.minX, point.x),
      maxX: Math.max(bounds.maxX, point.x),
      minY: Math.min(bounds.minY, point.y),
      maxY: Math.max(bounds.maxY, point.y),
    }),
    {
      minX: Number.POSITIVE_INFINITY,
      maxX: Number.NEGATIVE_INFINITY,
      minY: Number.POSITIVE_INFINITY,
      maxY: Number.NEGATIVE_INFINITY,
    },
  )
}

/** Positive when the two courtyards intersect. */
export function courtyardOverlap(
  a: CourtyardBounds,
  b: CourtyardBounds,
): number {
  const overlapX = Math.min(a.maxX, b.maxX) - Math.max(a.minX, b.minX)
  const overlapY = Math.min(a.maxY, b.maxY) - Math.max(a.minY, b.minY)
  return Math.min(overlapX, overlapY)
}
