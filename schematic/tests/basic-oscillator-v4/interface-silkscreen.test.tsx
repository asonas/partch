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
}

type PcbSilkscreenTextElement = AnyCircuitElement & {
  type: "pcb_silkscreen_text"
  text: string
  layer: string
  font_size: number
  anchor_position: { x: number; y: number }
}

type PcbSmtPadElement = AnyCircuitElement & {
  type: "pcb_smtpad"
  pcb_component_id: string
  layer: string
  x: number
  y: number
  width: number
  height: number
}

// Both silkscreen tests share one interface-board render.
const circuitJsonPromise = renderCircuit(<BasicOscillatorV4InterfaceBoard />)

function pcbComponentIdOf(
  circuitJson: AnyCircuitElement[],
  name: string,
): string {
  const source = circuitJson.find(
    (element): element is SourceComponentElement =>
      element.type === "source_component" && element.name === name,
  )
  const pcbComponent = circuitJson.find(
    (element): element is PcbComponentElement =>
      element.type === "pcb_component" &&
      element.source_component_id === source?.source_component_id,
  )
  if (!pcbComponent) throw new Error(`No pcb_component for ${name}`)
  return pcbComponent.pcb_component_id
}

function silkscreenTexts(
  circuitJson: AnyCircuitElement[],
): PcbSilkscreenTextElement[] {
  return circuitJson.filter(
    (element): element is PcbSilkscreenTextElement =>
      element.type === "pcb_silkscreen_text",
  )
}

describe("Basic Oscillator v4 interface board silkscreen", () => {
  test(
    "keeps the U_USB_LOAD reference designator clear of C_USB_LOAD_CT pads",
    async () => {
      const circuitJson = await circuitJsonPromise
      const refdes = silkscreenTexts(circuitJson).find(
        (text) => text.text === "U_USB_LOAD" && text.layer === "top",
      )

      expect(refdes).toBeDefined()

      // Conservative bbox for the center-anchored stroke font:
      // 0.7 x fontSize advance per character, 1.2 x fontSize tall.
      const halfWidth = (refdes!.text.length * refdes!.font_size * 0.7) / 2
      const halfHeight = refdes!.font_size * 0.6
      const textBounds = {
        minX: refdes!.anchor_position.x - halfWidth,
        maxX: refdes!.anchor_position.x + halfWidth,
        minY: refdes!.anchor_position.y - halfHeight,
        maxY: refdes!.anchor_position.y + halfHeight,
      }

      const ctPadId = pcbComponentIdOf(circuitJson, "C_USB_LOAD_CT")
      const ctPads = circuitJson.filter(
        (element): element is PcbSmtPadElement =>
          element.type === "pcb_smtpad" &&
          element.pcb_component_id === ctPadId &&
          element.layer === "top",
      )

      expect(ctPads.length).toBeGreaterThan(0)

      const overlappingPads = ctPads.filter(
        (pad) =>
          pad.x + pad.width / 2 > textBounds.minX &&
          pad.x - pad.width / 2 < textBounds.maxX &&
          pad.y + pad.height / 2 > textBounds.minY &&
          pad.y - pad.height / 2 < textBounds.maxY,
      )

      expect(overlappingPads).toEqual([])
    },
    INTERFACE_BOARD_RENDER_TIMEOUT,
  )

  test(
    "labels the rear-mounted J_POWER rails and keying notch on the bottom silkscreen",
    async () => {
      const circuitJson = await circuitJsonPromise
      const powerId = pcbComponentIdOf(circuitJson, "J_POWER")
      const powerTexts = silkscreenTexts(circuitJson).filter(
        (text) =>
          (text as { pcb_component_id?: string }).pcb_component_id === powerId &&
          text.layer === "bottom",
      )

      expect(powerTexts.map((text) => text.text).sort()).toEqual([
        "+12V",
        "-12V",
        "GND",
      ])

      // The IDC keying notch is drawn as a small rect on the odd-pin row
      // side (south of the shroud body, which spans y 44.75..51.25).
      const notchRects = circuitJson.filter(
        (element) =>
          element.type === "pcb_silkscreen_rect" &&
          (element as { pcb_component_id?: string }).pcb_component_id ===
            powerId &&
          (element as { layer?: string }).layer === "bottom" &&
          (element as { width: number }).width < 5 &&
          (element as { center: { y: number } }).center.y < 44.75,
      )

      expect(notchRects).toHaveLength(1)
    },
    INTERFACE_BOARD_RENDER_TIMEOUT,
  )
})
