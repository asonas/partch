/// <reference types="bun-types" />

import { describe, expect, test } from "bun:test"
import type { AnyCircuitElement } from "tscircuit"
import BasicOscillatorV4InterfaceBoard from "../../basic-oscillator-v4-interface-pcb.circuit"
import contract from "../../contracts/basic-oscillator-v4-midi-card.json"
import { renderCircuit } from "./render-circuit"

const INTERFACE_BOARD_RENDER_TIMEOUT = 120_000

type SourceComponent = AnyCircuitElement & {
  type: "source_component"
  name: string
  source_component_id: string
}

type SourcePort = AnyCircuitElement & {
  type: "source_port"
  name: string
  pin_number?: number
  source_component_id: string
  source_port_id: string
}

type SourceTrace = AnyCircuitElement & {
  type: "source_trace"
  source_trace_id: string
  connected_source_net_ids: string[]
  connected_source_port_ids: string[]
  display_name?: string
}

// The interface board no longer hosts the MIDI circuit itself; it exposes
// the 1x8 card socket. These tests pin down the socket wiring.
const circuitJsonPromise = renderCircuit(<BasicOscillatorV4InterfaceBoard />)

function sourceComponents(circuitJson: AnyCircuitElement[]): SourceComponent[] {
  return circuitJson.filter(
    (element): element is SourceComponent => element.type === "source_component",
  )
}

function traceNames(circuitJson: AnyCircuitElement[]): string[] {
  return circuitJson
    .filter(
      (element): element is SourceTrace => element.type === "source_trace",
    )
    .map(({ display_name: displayName }) => displayName ?? "")
}

function shareActualTraceComponent(
  circuitJson: AnyCircuitElement[],
  portRefs: readonly { componentName: string; pinName: string }[],
): boolean {
  const adjacency = new Map<string, Set<string>>()
  const connect = (left: string, right: string) => {
    const leftNeighbors = adjacency.get(left) ?? new Set<string>()
    const rightNeighbors = adjacency.get(right) ?? new Set<string>()
    leftNeighbors.add(right)
    rightNeighbors.add(left)
    adjacency.set(left, leftNeighbors)
    adjacency.set(right, rightNeighbors)
  }
  for (const trace of circuitJson.filter(
    (element): element is SourceTrace => element.type === "source_trace",
  )) {
    const endpoints = [
      ...trace.connected_source_net_ids,
      ...trace.connected_source_port_ids,
    ]
    for (const endpoint of endpoints.slice(1)) {
      connect(endpoints[0], endpoint)
    }
  }

  const components = sourceComponents(circuitJson)
  const ports = circuitJson.filter(
    (element): element is SourcePort => element.type === "source_port",
  )
  const endpointIds = portRefs.map(({ componentName, pinName }) => {
    const componentId = components.find(
      ({ name }) => name === componentName,
    )?.source_component_id
    const portId = ports.find(
      ({ name, source_component_id: sourceComponentId }) =>
        name === pinName && sourceComponentId === componentId,
    )?.source_port_id
    if (!portId) throw new Error(`${componentName}.${pinName} was not rendered`)
    return portId
  })

  const pending = [endpointIds[0]]
  const visited = new Set<string>()
  while (pending.length > 0) {
    const current = pending.shift()!
    if (visited.has(current)) continue
    visited.add(current)
    pending.push(
      ...[...(adjacency.get(current) ?? [])].filter(
        (neighbor) => !visited.has(neighbor),
      ),
    )
  }
  return endpointIds.every((endpointId) => visited.has(endpointId))
}

describe("Basic Oscillator v4 interface MIDI card socket", () => {
  test(
    "hosts the card socket instead of the MIDI circuit",
    async () => {
      const circuitJson = await circuitJsonPromise
      const names = sourceComponents(circuitJson).map(({ name }) => name)

      expect(names).toContain("J_MIDI_CARD")
      for (const removed of [
        "U_MIDI_OPTO",
        "U_MIDI_THRU",
        "R_MIDI_IN",
        "R_MIDI_RX_PULLUP",
        "Q_MIDI_THRU_SINK",
      ]) {
        expect(names).not.toContain(removed)
      }
    },
    INTERFACE_BOARD_RENDER_TIMEOUT,
  )

  test(
    "wires panel, Seed, and test point signals to the socket per contract",
    async () => {
      const circuitJson = await circuitJsonPromise
      const traces = traceNames(circuitJson)

      expect(traces).toEqual(
        expect.arrayContaining([
          ".J_PANEL_male > .MIDI_IN_TIP to .J_MIDI_CARD > .MIDI_IN_TIP",
          ".J_PANEL_male > .MIDI_IN_RING to .J_MIDI_CARD > .MIDI_IN_RING",
          ".J_PANEL_male > .MIDI_THRU_TIP to .J_MIDI_CARD > .MIDI_THRU_TIP",
          ".J_PANEL_male > .MIDI_THRU_RING to .J_MIDI_CARD > .MIDI_THRU_RING",
          ".J_MIDI_CARD > .DGND_A to net.DGND",
          ".J_MIDI_CARD > .DGND_B to net.DGND",
          ".TP_MIDI_RX > .pin1 to .J_MIDI_CARD > .MIDI_RX",
          ".J_SEED3 > .USART1_RX to .J_MIDI_CARD > .MIDI_RX",
          ".J_SEED3 > .V3V3D to .J_MIDI_CARD > .V3V3D",
        ]),
      )

      // The isolated input pair must reach the socket only, never a ground.
      expect(
        shareActualTraceComponent(circuitJson, [
          { componentName: "J_SEED3", pinName: "D14" },
          { componentName: "TP_MIDI_RX", pinName: "pin1" },
          { componentName: "J_MIDI_CARD", pinName: "MIDI_RX" },
        ]),
      ).toBe(true)
      expect(
        shareActualTraceComponent(circuitJson, [
          { componentName: "J_MIDI_CARD", pinName: "MIDI_IN_TIP" },
          { componentName: "J_MIDI_CARD", pinName: "DGND_A" },
        ]),
      ).toBe(false)

      const seed = sourceComponents(circuitJson).find(
        ({ name }) => name === "J_SEED3",
      )
      const uartTxPort = circuitJson
        .filter(
          (element): element is SourcePort => element.type === "source_port",
        )
        .find(
          ({ pin_number: pinNumber, source_component_id: sourceComponentId }) =>
            pinNumber === 14 &&
            sourceComponentId === seed?.source_component_id,
        )
      expect(uartTxPort).toBeDefined()
      expect(uartTxPort?.name).toBe("D13")
      expect(
        circuitJson
          .filter(
            (element): element is SourceTrace =>
              element.type === "source_trace",
          )
          .some(({ connected_source_port_ids: portIds }) =>
            portIds.includes(uartTxPort!.source_port_id),
          ),
      ).toBe(false)
    },
    INTERFACE_BOARD_RENDER_TIMEOUT,
  )

  test(
    "places the socket holes exactly on the contract grid",
    async () => {
      const circuitJson = await circuitJsonPromise
      const socket = sourceComponents(circuitJson).find(
        ({ name }) => name === "J_MIDI_CARD",
      )
      const pcbComponent = circuitJson.find(
        (element): element is AnyCircuitElement & {
          type: "pcb_component"
          pcb_component_id: string
          source_component_id: string
        } =>
          element.type === "pcb_component" &&
          element.source_component_id === socket?.source_component_id,
      )
      const holes = circuitJson
        .filter(
          (element): element is AnyCircuitElement & {
            type: "pcb_plated_hole"
            pcb_component_id: string
            x: number
            y: number
          } =>
            element.type === "pcb_plated_hole" &&
            element.pcb_component_id === pcbComponent?.pcb_component_id,
        )
        .sort((a, b) => a.x - b.x)

      expect(holes).toHaveLength(contract.pins.length)
      holes.forEach((hole, index) => {
        expect(hole.x).toBeCloseTo(
          Math.min(
            contract.interfaceSocket.pin1PcbX,
            contract.interfaceSocket.pin1PcbX +
              (contract.pins.length - 1) * contract.interfaceSocket.pitchMm,
          ) +
            index * Math.abs(contract.interfaceSocket.pitchMm),
          3,
        )
        expect(hole.y).toBeCloseTo(contract.interfaceSocket.pcbY, 3)
      })

      // Pin 1 (MIDI_IN_RING) must sit where the contract says it does.
      const pin1SourcePort = circuitJson.find(
        (element): element is SourcePort =>
          element.type === "source_port" &&
          element.source_component_id === socket?.source_component_id &&
          element.name === "MIDI_IN_RING",
      )
      const pin1PcbPort = circuitJson.find(
        (element): element is AnyCircuitElement & {
          type: "pcb_port"
          source_port_id: string
          x: number
          y: number
        } =>
          element.type === "pcb_port" &&
          element.source_port_id === pin1SourcePort?.source_port_id,
      )
      expect(pin1PcbPort?.x).toBeCloseTo(contract.interfaceSocket.pin1PcbX, 3)
      expect(pin1PcbPort?.y).toBeCloseTo(contract.interfaceSocket.pcbY, 3)
    },
    INTERFACE_BOARD_RENDER_TIMEOUT,
  )
})
