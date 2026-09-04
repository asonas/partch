/// <reference types="bun-types" />

import { describe, expect, test } from "bun:test"
import type { AnyCircuitElement } from "tscircuit"
import BasicOscillatorV4InterfaceBoard from "../../basic-oscillator-v4-interface-pcb.circuit"
import { courtyardBounds, courtyardOverlap } from "./circuit-json-helpers"
import { renderCircuitFast } from "./render-circuit"

const INTERFACE_BOARD_RENDER_TIMEOUT = 120_000
const circuitJsonPromise = renderCircuitFast(<BasicOscillatorV4InterfaceBoard />)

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

type PcbCopperElement = AnyCircuitElement & {
  type: "pcb_plated_hole" | "pcb_smtpad"
  pcb_component_id: string
  x: number
  y: number
  outer_diameter?: number
  outer_width?: number
  outer_height?: number
  width?: number
  height?: number
}

function pcbComponentId(
  circuitJson: AnyCircuitElement[],
  name: string,
): string {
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

  return pcbComponent.pcb_component_id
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
      const circuitJson = await circuitJsonPromise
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
    "keeps the MIDI card socket body clear of every other component's copper",
    async () => {
      const circuitJson = await circuitJsonPromise
      const socket = courtyardBounds(circuitJson, "J_MIDI_CARD")
      const socketComponentId = pcbComponentId(circuitJson, "J_MIDI_CARD")
      const nameByPcbComponentId = new Map(
        circuitJson
          .filter(
            (element): element is PcbComponentElement =>
              element.type === "pcb_component",
          )
          .map((pcbComponent) => [
            pcbComponent.pcb_component_id,
            circuitJson.find(
              (element): element is SourceComponentElement =>
                element.type === "source_component" &&
                element.source_component_id ===
                  pcbComponent.source_component_id,
            )?.name ?? pcbComponent.pcb_component_id,
          ]),
      )

      // Neither THT connector renders a courtyard, so compare the socket
      // body against the real copper of every other component.
      const foreignCopper = circuitJson.filter(
        (element): element is PcbCopperElement =>
          (element.type === "pcb_plated_hole" ||
            element.type === "pcb_smtpad") &&
          (element as { pcb_component_id?: string }).pcb_component_id !==
            undefined &&
          (element as { pcb_component_id: string }).pcb_component_id !==
            socketComponentId,
      )

      const collisions = foreignCopper
        .filter((copper) => {
          const halfWidth =
            (copper.outer_diameter ??
              copper.outer_width ??
              copper.width ??
              0) / 2
          const halfHeight =
            (copper.outer_diameter ??
              copper.outer_height ??
              copper.height ??
              0) / 2
          return (
            copper.x + halfWidth > socket.minX &&
            copper.x - halfWidth < socket.maxX &&
            copper.y + halfHeight > socket.minY &&
            copper.y - halfHeight < socket.maxY
          )
        })
        .map(
          (copper) =>
            `${nameByPcbComponentId.get(copper.pcb_component_id)} copper at (${copper.x}, ${copper.y})`,
        )

      expect(collisions).toEqual([])
    },
    INTERFACE_BOARD_RENDER_TIMEOUT,
  )
})
