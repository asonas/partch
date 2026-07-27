/// <reference types="bun-types" />

import { describe, expect, test } from "bun:test"
import type { AnyCircuitElement } from "tscircuit"
import BasicOscillatorV4InterfaceBoard from "../../basic-oscillator-v4-interface-pcb.circuit"
import { renderCircuit } from "./render-circuit"

const INTERFACE_BOARD_RENDER_TIMEOUT = 120_000

type SourceComponentElement = AnyCircuitElement & {
  type: "source_component"
  name: string
  source_component_id: string
}

type PcbComponentElement = AnyCircuitElement & {
  type: "pcb_component"
  pcb_component_id: string
  source_component_id: string
  center: { x: number; y: number }
}

type PcbComponentOutsideBoardErrorElement = AnyCircuitElement & {
  type: "pcb_component_outside_board_error"
  message?: string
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

type CourtyardBounds = {
  minX: number
  maxX: number
  minY: number
  maxY: number
}

function courtyardBounds(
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

function courtyardOverlap(a: CourtyardBounds, b: CourtyardBounds): number {
  const overlapX = Math.min(a.maxX, b.maxX) - Math.max(a.minX, b.minX)
  const overlapY = Math.min(a.maxY, b.maxY) - Math.max(a.minY, b.minY)
  return Math.min(overlapX, overlapY)
}

function componentCenter(
  circuitJson: AnyCircuitElement[],
  name: string,
): { x: number; y: number } {
  const sourceComponent = circuitJson.find(
    (element): element is SourceComponentElement =>
      element.type === "source_component" && element.name === name,
  )
  const pcbComponent = circuitJson.find(
    (element): element is PcbComponentElement =>
      element.type === "pcb_component" &&
      element.source_component_id === sourceComponent?.source_component_id,
  )

  if (!pcbComponent) {
    throw new Error(`${name} PCB component was not rendered`)
  }

  return pcbComponent.center
}

describe("Basic Oscillator v4 interface board placement", () => {
  test(
    "keeps every component on the board and the USB load switch in the lower-right area",
    async () => {
      const circuitJson = await renderCircuit(<BasicOscillatorV4InterfaceBoard />)
      const outsideBoardErrors = circuitJson.filter(
        (element): element is PcbComponentOutsideBoardErrorElement =>
          element.type === "pcb_component_outside_board_error",
      )

      expect(
        outsideBoardErrors.map((error) => error.message ?? error.type),
      ).toEqual([])

      // USB_VBUS -> USB_5V load switch cluster belongs in the area freed by
      // moving the USB connector to the panel opening (right of x=6, below
      // the MIDI isolation block).
      for (const name of [
        "U_USB_LOAD",
        "C_USB_LOAD_IN",
        "C_USB_LOAD_CT",
        "C_USB_LOAD_OUT",
      ]) {
        const center = componentCenter(circuitJson, name)
        expect(center.x).toBeGreaterThanOrEqual(6)
        expect(center.x).toBeLessThanOrEqual(19.5)
        expect(center.y).toBeGreaterThanOrEqual(-55)
        expect(center.y).toBeLessThanOrEqual(-38)
      }
    },
    INTERFACE_BOARD_RENDER_TIMEOUT,
  )

  test(
    "keeps the MIDI THRU source resistor courtyards from overlapping each other",
    async () => {
      const circuitJson = await renderCircuit(<BasicOscillatorV4InterfaceBoard />)
      const names = [
        "R_MIDI_THRU_SOURCE_1",
        "R_MIDI_THRU_SOURCE_2",
        "R_MIDI_THRU_SOURCE_3",
        "R_MIDI_THRU_SOURCE_4",
      ]
      const bounds = names.map((name) => courtyardBounds(circuitJson, name))
      const collisions: string[] = []

      for (let left = 0; left < names.length; left += 1) {
        for (let right = left + 1; right < names.length; right += 1) {
          const overlap = courtyardOverlap(bounds[left]!, bounds[right]!)

          if (overlap > 0) {
            collisions.push(
              `${names[left]} vs ${names[right]}: overlap ${overlap.toFixed(2)}mm`,
            )
          }
        }
      }

      expect(collisions).toEqual([])
    },
    INTERFACE_BOARD_RENDER_TIMEOUT,
  )

  test(
    "keeps the MIDI input resistor and reverse diode courtyards separate",
    async () => {
      const circuitJson = await renderCircuit(<BasicOscillatorV4InterfaceBoard />)
      const resistor = courtyardBounds(circuitJson, "R_MIDI_IN")
      const reverseDiode = courtyardBounds(
        circuitJson,
        "D_MIDI_IN_REVERSE",
      )

      expect(courtyardOverlap(resistor, reverseDiode)).toBeLessThanOrEqual(0)
    },
    INTERFACE_BOARD_RENDER_TIMEOUT,
  )
})
