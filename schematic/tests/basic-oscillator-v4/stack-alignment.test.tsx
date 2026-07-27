/// <reference types="bun-types" />

import { describe, expect, test } from "bun:test"
import type { AnyCircuitElement } from "tscircuit"
import BasicOscillatorV4InterfaceBoard from "../../basic-oscillator-v4-interface-pcb.circuit"
import BasicOscillatorV4PanelBoard from "../../basic-oscillator-v4-panel-pcb.circuit"
import { renderCircuit } from "./render-circuit"

const STACK_RENDER_TIMEOUT = 120_000

type PcbCutoutRectElement = AnyCircuitElement & {
  type: "pcb_cutout"
  shape: "rect"
  center: { x: number; y: number }
  width: number
  height: number
}

type SourceChipElement = AnyCircuitElement & {
  type: "source_component"
  name: string
  source_component_id: string
}

type PcbComponentElement = AnyCircuitElement & {
  type: "pcb_component"
  pcb_component_id: string
  source_component_id: string
}

type PcbCourtyardOutlineElement = AnyCircuitElement & {
  type: "pcb_courtyard_outline"
  pcb_component_id: string
  outline: Array<{ x: number; y: number }>
}

type Bounds = { minX: number; maxX: number; minY: number; maxY: number }

function panelUsbOpeningBounds(circuitJson: AnyCircuitElement[]): Bounds {
  const cutout = circuitJson.find(
    (element): element is PcbCutoutRectElement =>
      element.type === "pcb_cutout" &&
      "shape" in element &&
      element.shape === "rect",
  )

  if (!cutout) {
    throw new Error("Panel USB opening cutout was not rendered")
  }

  return {
    minX: cutout.center.x - cutout.width / 2,
    maxX: cutout.center.x + cutout.width / 2,
    minY: cutout.center.y - cutout.height / 2,
    maxY: cutout.center.y + cutout.height / 2,
  }
}

function usbConnectorCourtyardBounds(circuitJson: AnyCircuitElement[]): Bounds {
  const usbSourceComponent = circuitJson.find(
    (element): element is SourceChipElement =>
      element.type === "source_component" && element.name === "J_USB",
  )
  const usbPcbComponent = circuitJson.find(
    (element): element is PcbComponentElement =>
      element.type === "pcb_component" &&
      element.source_component_id === usbSourceComponent?.source_component_id,
  )
  const courtyard = circuitJson.find(
    (element): element is PcbCourtyardOutlineElement =>
      element.type === "pcb_courtyard_outline" &&
      element.pcb_component_id === usbPcbComponent?.pcb_component_id,
  )

  if (!courtyard) {
    throw new Error("J_USB courtyard outline was not rendered")
  }

  const xs = courtyard.outline.map(({ x }) => x)
  const ys = courtyard.outline.map(({ y }) => y)

  return {
    minX: Math.min(...xs),
    maxX: Math.max(...xs),
    minY: Math.min(...ys),
    maxY: Math.max(...ys),
  }
}

describe("Basic Oscillator v4 panel/interface stack alignment", () => {
  test(
    "fits the interface J_USB courtyard inside the panel USB opening",
    async () => {
      // The panel-interface contract maps both boards to the same
      // common-front-view coordinates (identity matrices), so panel and
      // interface pcb coordinates are directly comparable.
      const panelJson = await renderCircuit(<BasicOscillatorV4PanelBoard />)
      const interfaceJson = await renderCircuit(
        <BasicOscillatorV4InterfaceBoard />,
      )
      const opening = panelUsbOpeningBounds(panelJson)
      const connector = usbConnectorCourtyardBounds(interfaceJson)

      expect(connector.minX).toBeGreaterThanOrEqual(opening.minX)
      expect(connector.maxX).toBeLessThanOrEqual(opening.maxX)
      expect(connector.minY).toBeGreaterThanOrEqual(opening.minY)
      expect(connector.maxY).toBeLessThanOrEqual(opening.maxY)
    },
    STACK_RENDER_TIMEOUT,
  )
})
