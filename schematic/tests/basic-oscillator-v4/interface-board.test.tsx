/// <reference types="bun-types" />

import { describe, expect, test } from "bun:test"
import type { AnyCircuitElement } from "tscircuit"
import BasicOscillatorV4InterfaceBoard from "../../basic-oscillator-v4-interface-pcb.circuit"
import { DAISY_SEED3_PIN_LABELS } from "../../components/basic-oscillator-v4/daisy-seed3-socket"
import contract from "../../contracts/basic-oscillator-v4-panel-interface.json"
import { renderCircuit } from "./render-circuit"

type PcbBoardElement = AnyCircuitElement & {
  type: "pcb_board"
  width: number
  height: number
  num_layers: number
}

type SourceChipElement = AnyCircuitElement & {
  type: "source_component"
  ftype: "simple_chip"
  name: string
  source_component_id: string
}

type SourcePortElement = AnyCircuitElement & {
  type: "source_port"
  source_component_id: string
  pin_number: number
  name: string
}

type PcbComponentElement = AnyCircuitElement & {
  type: "pcb_component"
  pcb_component_id: string
  source_component_id: string
  layer: string
}

type PcbPlatedHoleElement = AnyCircuitElement & {
  type: "pcb_plated_hole"
  pcb_component_id: string
  x: number
  y: number
}

function sourceChipNames(circuitJson: AnyCircuitElement[]): string[] {
  return circuitJson
    .filter(
      (element): element is SourceChipElement =>
        element.type === "source_component" &&
        "ftype" in element &&
        element.ftype === "simple_chip",
    )
    .map((component) => component.name)
    .sort()
}

function panelInterfacePins(circuitJson: AnyCircuitElement[]) {
  const panelComponent = circuitJson.find(
    (element): element is SourceChipElement =>
      element.type === "source_component" &&
      "ftype" in element &&
      element.ftype === "simple_chip" &&
      element.name === "J_PANEL_male",
  )

  if (!panelComponent) {
    throw new Error("J_PANEL_male source component was not rendered")
  }

  return circuitJson
    .filter(
      (element): element is SourcePortElement =>
        element.type === "source_port" &&
        element.source_component_id === panelComponent.source_component_id,
    )
    .map(({ pin_number: pin, name: net }) => ({ pin, net }))
    .sort((left, right) => left.pin - right.pin)
}

describe("Basic Oscillator v4 interface board", () => {
  test("publishes the Seed3 pins used by the v4 interface", () => {
    expect(DAISY_SEED3_PIN_LABELS.pin15).toContain("USART1_RX")
    expect(DAISY_SEED3_PIN_LABELS.pin18).toContain("AUDIO_OUT_L")
    expect(DAISY_SEED3_PIN_LABELS.pin19).toContain("AUDIO_OUT_R")
    expect(DAISY_SEED3_PIN_LABELS.pin20).toContain("AGND")
    expect(DAISY_SEED3_PIN_LABELS.pin21).toContain("V3V3A")
    expect(DAISY_SEED3_PIN_LABELS.pin22).toContain("A0")
    expect(DAISY_SEED3_PIN_LABELS.pin25).toContain("A3")
    expect(DAISY_SEED3_PIN_LABELS.pin36).toContain("D29")
    expect(DAISY_SEED3_PIN_LABELS.pin37).toContain("D30")
    expect(DAISY_SEED3_PIN_LABELS.pin39).toContain("VIN")
    expect(DAISY_SEED3_PIN_LABELS.pin40).toContain("DGND")
    expect(DAISY_SEED3_PIN_LABELS.pin40).toContain("GND")
  })

  test("renders the four-layer board with only hand-soldered connectors", async () => {
    const circuitJson = await renderCircuit(<BasicOscillatorV4InterfaceBoard />)
    const board = circuitJson.find(
      (element): element is PcbBoardElement => element.type === "pcb_board",
    )

    expect(board).toBeDefined()
    expect(board!.width).toBe(39)
    expect(board!.height).toBe(110)
    expect(board!.num_layers).toBe(4)
    expect(sourceChipNames(circuitJson)).toEqual([
      "J_PANEL_male",
      "J_POWER",
      "J_SEED3",
    ])
  })

  test("preserves every J_PANEL pin and net from the shared contract", async () => {
    const circuitJson = await renderCircuit(<BasicOscillatorV4InterfaceBoard />)

    expect(panelInterfacePins(circuitJson)).toEqual(
      contract.pins.map(({ pin, net }) => ({ pin, net })),
    )
  })

  test("renders the 40-pin Seed3 socket on the case-facing board side", async () => {
    const circuitJson = await renderCircuit(<BasicOscillatorV4InterfaceBoard />)
    const seedSourceComponent = circuitJson.find(
      (element): element is SourceChipElement =>
        element.type === "source_component" &&
        "ftype" in element &&
        element.ftype === "simple_chip" &&
        element.name === "J_SEED3",
    )
    const seedPcbComponent = circuitJson.find(
      (element): element is PcbComponentElement =>
        element.type === "pcb_component" &&
        element.source_component_id === seedSourceComponent?.source_component_id,
    )
    const seedHoles = circuitJson.filter(
      (element): element is PcbPlatedHoleElement =>
        element.type === "pcb_plated_hole" &&
        element.pcb_component_id === seedPcbComponent?.pcb_component_id,
    )

    expect(seedPcbComponent?.layer).toBe("bottom")
    expect(seedHoles).toHaveLength(40)
    expect([...new Set(seedHoles.map((hole) => hole.x))].sort()).toEqual([
      -7.62,
      7.62,
    ])
    expect(Math.max(...seedHoles.map((hole) => hole.y))).toBeCloseTo(32.13)
    expect(Math.min(...seedHoles.map((hole) => hole.y))).toBeCloseTo(-16.13)
  })
})
