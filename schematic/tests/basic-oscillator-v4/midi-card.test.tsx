/// <reference types="bun-types" />

import { describe, expect, test } from "bun:test"
import type { AnyCircuitElement } from "tscircuit"
import BasicOscillatorV4MidiCard from "../../basic-oscillator-v4-midi-card-pcb.circuit"
import { courtyardBounds, courtyardOverlap } from "./circuit-json-helpers"
import { renderCircuit } from "./render-circuit"

type SourceComponent = AnyCircuitElement & {
  type: "source_component"
  manufacturer_part_number?: string
  name: string
  resistance?: number
  capacitance?: number
  source_component_id: string
}

type SourceNet = AnyCircuitElement & {
  type: "source_net"
  name: string
  source_net_id: string
}

type SourcePort = AnyCircuitElement & {
  type: "source_port"
  name: string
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

type PcbBoardElement = AnyCircuitElement & {
  type: "pcb_board"
  width: number
  height: number
  num_layers: number
}

type ConductivePinPair = {
  componentName: string
  fromPin: string
  toPin: string
}

// All card tests share one render.
const circuitJsonPromise = renderCircuit(<BasicOscillatorV4MidiCard />)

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

function hasConductivePath(
  circuitJson: AnyCircuitElement[],
  startNetName: string,
  endNetName: string,
  conductivePinPairs: readonly ConductivePinPair[],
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
  const components = sourceComponents(circuitJson)
  const ports = circuitJson.filter(
    (element): element is SourcePort => element.type === "source_port",
  )
  const nets = circuitJson.filter(
    (element): element is SourceNet => element.type === "source_net",
  )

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

  for (const { componentName, fromPin, toPin } of conductivePinPairs) {
    const componentId = components.find(
      ({ name }) => name === componentName,
    )?.source_component_id
    const componentPorts = ports.filter(
      ({ source_component_id: sourceComponentId }) =>
        sourceComponentId === componentId,
    )
    const fromPort = componentPorts.find(({ name }) => name === fromPin)
    const toPort = componentPorts.find(({ name }) => name === toPin)
    if (fromPort && toPort) {
      connect(fromPort.source_port_id, toPort.source_port_id)
    }
  }

  const start = nets.find(({ name }) => name === startNetName)?.source_net_id
  const end = nets.find(({ name }) => name === endNetName)?.source_net_id
  if (!start || !end) return false

  const pending = [start]
  const visited = new Set<string>()
  while (pending.length > 0) {
    const current = pending.shift()!
    if (current === end) return true
    if (visited.has(current)) continue
    visited.add(current)
    pending.push(
      ...[...(adjacency.get(current) ?? [])].filter(
        (neighbor) => !visited.has(neighbor),
      ),
    )
  }

  return false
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

describe("Basic Oscillator v4 MIDI card", () => {
  test(
    "renders the approved two-layer card outline",
    async () => {
      const circuitJson = await circuitJsonPromise
      const board = circuitJson.find(
        (element): element is PcbBoardElement => element.type === "pcb_board",
      )

      expect(board).toBeDefined()
      expect(board!.width).toBe(36)
      expect(board!.height).toBe(18)
      expect(board!.num_layers).toBe(2)
    },
    60_000,
  )

  test(
    "receives Type A current through H11L1 without crossing the galvanic boundary",
    async () => {
      const circuitJson = await circuitJsonPromise
      const components = sourceComponents(circuitJson)
      const traces = traceNames(circuitJson)

      expect(
        components.filter(
          ({ name, manufacturer_part_number: partNumber }) =>
            name === "U_MIDI_OPTO" && partNumber === "H11L1S_TA_",
        ),
      ).toHaveLength(1)
      expect(
        components.find(({ name }) => name === "R_MIDI_IN")?.resistance,
      ).toBe(220)
      expect(
        components.find(({ name }) => name === "D_MIDI_IN_REVERSE")
          ?.manufacturer_part_number,
      ).toBe("A_1N4148WS")
      expect(
        components.find(({ name }) => name === "R_MIDI_RX_PULLUP")?.resistance,
      ).toBe(470)
      expect(
        components.find(({ name }) => name === "C_MIDI_OPTO_DECOUPLE")
          ?.capacitance,
      ).toBe(100e-9)
      expect(traces).toEqual(
        expect.arrayContaining([
          ".J_CARD > .pin1 to net.MIDI_IN_RING",
          ".R_MIDI_IN > .pin1 to net.MIDI_IN_RING",
          ".R_MIDI_IN > .pin2 to .U_MIDI_OPTO > .AN",
          ".J_CARD > .pin2 to net.MIDI_IN_TIP",
          ".U_MIDI_OPTO > .CAT to net.MIDI_IN_TIP",
          ".D_MIDI_IN_REVERSE > .K to .U_MIDI_OPTO > .AN",
          ".D_MIDI_IN_REVERSE > .A to .U_MIDI_OPTO > .CAT",
          ".U_MIDI_OPTO > .VCC to .U_MIDI_THRU > .VCC",
          ".U_MIDI_OPTO > .GND to .U_MIDI_THRU > .GND",
          ".U_MIDI_OPTO > .VO to .U_MIDI_THRU > .1A",
        ]),
      )

      const inputConductors: ConductivePinPair[] = [
        { componentName: "R_MIDI_IN", fromPin: "pin1", toPin: "pin2" },
        { componentName: "D_MIDI_IN_REVERSE", fromPin: "K", toPin: "A" },
        { componentName: "U_MIDI_OPTO", fromPin: "AN", toPin: "CAT" },
      ]
      expect(
        hasConductivePath(
          circuitJson,
          "MIDI_IN_RING",
          "MIDI_IN_TIP",
          inputConductors,
        ),
      ).toBe(true)
      for (const inputNet of ["MIDI_IN_TIP", "MIDI_IN_RING"]) {
        expect(
          hasConductivePath(circuitJson, inputNet, "DGND", inputConductors),
        ).toBe(false)
      }
    },
    60_000,
  )

  test(
    "drives the 3.3 V Type A loop from a hardware-only cleaned signal",
    async () => {
      const circuitJson = await circuitJsonPromise
      const components = sourceComponents(circuitJson)
      const names = traceNames(circuitJson)

      expect(
        components.filter(
          ({ name, manufacturer_part_number: partNumber }) =>
            name === "U_MIDI_THRU" && partNumber === "A_74HC04D",
        ),
      ).toHaveLength(1)
      expect(
        components.find(({ name }) => name === "C_MIDI_THRU_DECOUPLE")
          ?.capacitance,
      ).toBe(100e-9)
      expect(
        components.filter(
          ({ name, resistance }) =>
            /^R_MIDI_THRU_SOURCE_[1-4]$/.test(name) && resistance === 130,
        ),
      ).toHaveLength(4)
      expect(
        components.find(({ name }) => name === "R_MIDI_THRU_SINK")?.resistance,
      ).toBe(10)
      expect(
        components.find(({ name }) => name === "R_MIDI_THRU_GATE_PULLDOWN")
          ?.resistance,
      ).toBe(100_000)
      expect(
        components.find(({ name }) => name === "Q_MIDI_THRU_SINK")
          ?.manufacturer_part_number,
      ).toBe("AO3400A")

      expect(names).toEqual(
        expect.arrayContaining([
          ".U_MIDI_THRU > .1Y to .U_MIDI_THRU > .2A",
          ".U_MIDI_THRU > .2Y to .U_MIDI_THRU > .3A",
          ".U_MIDI_THRU > .3Y to .Q_MIDI_THRU_SINK > .G",
          ".Q_MIDI_THRU_SINK > .D to .R_MIDI_THRU_SINK > .pin1",
          ".R_MIDI_THRU_SINK > .pin2 to net.MIDI_THRU_TIP",
          ".Q_MIDI_THRU_SINK > .S to net.DGND",
          ".R_MIDI_THRU_GATE_PULLDOWN > .pin1 to .Q_MIDI_THRU_SINK > .G",
          ".R_MIDI_THRU_GATE_PULLDOWN > .pin2 to net.DGND",
          ".U_MIDI_THRU > .4A to net.DGND",
          ".U_MIDI_THRU > .5A to net.DGND",
          ".U_MIDI_THRU > .6A to net.DGND",
          ".J_CARD > .pin3 to net.MIDI_THRU_RING",
          ".J_CARD > .pin4 to net.MIDI_THRU_TIP",
          ".J_CARD > .pin5 to net.DGND",
          ".J_CARD > .pin6 to net.MIDI_RX",
          ".R_MIDI_RX_PULLUP > .pin1 to net.MIDI_RX",
          ".J_CARD > .pin7 to net.DGND",
        ]),
      )
      const sourceSupplyTraceByIndex: Record<number, string> = {
        1: ".J_CARD > .pin8 to .R_MIDI_THRU_SOURCE_1 > .pin1",
        2: ".R_MIDI_THRU_SOURCE_1 > .pin1 to .R_MIDI_THRU_SOURCE_2 > .pin1",
        3: ".R_MIDI_THRU_SOURCE_3 > .pin1 to .R_MIDI_THRU_SOURCE_1 > .pin1",
        4: ".R_MIDI_THRU_SOURCE_4 > .pin1 to .R_MIDI_THRU_SOURCE_2 > .pin1",
      }
      for (const index of [1, 2, 3, 4]) {
        expect(names).toEqual(
          expect.arrayContaining([
            sourceSupplyTraceByIndex[index]!,
            `.R_MIDI_THRU_SOURCE_${index} > .pin2 to net.MIDI_THRU_RING`,
          ]),
        )
      }

      expect(
        shareActualTraceComponent(circuitJson, [
          { componentName: "J_CARD", pinName: "pin8" },
          { componentName: "R_MIDI_THRU_SOURCE_1", pinName: "pin1" },
          { componentName: "R_MIDI_THRU_SOURCE_2", pinName: "pin1" },
          { componentName: "R_MIDI_THRU_SOURCE_3", pinName: "pin1" },
          { componentName: "R_MIDI_THRU_SOURCE_4", pinName: "pin1" },
          { componentName: "U_MIDI_THRU", pinName: "VCC" },
          { componentName: "U_MIDI_OPTO", pinName: "VCC" },
          { componentName: "R_MIDI_RX_PULLUP", pinName: "pin2" },
        ]),
      ).toBe(true)
      expect(
        shareActualTraceComponent(circuitJson, [
          { componentName: "J_CARD", pinName: "pin5" },
          { componentName: "J_CARD", pinName: "pin7" },
          { componentName: "U_MIDI_THRU", pinName: "GND" },
          { componentName: "U_MIDI_OPTO", pinName: "GND" },
          { componentName: "C_MIDI_THRU_DECOUPLE", pinName: "pin2" },
        ]),
      ).toBe(true)
      expect(
        shareActualTraceComponent(circuitJson, [
          { componentName: "J_CARD", pinName: "pin6" },
          { componentName: "U_MIDI_OPTO", pinName: "VO" },
          { componentName: "U_MIDI_THRU", pinName: "1A" },
          { componentName: "R_MIDI_RX_PULLUP", pinName: "pin1" },
        ]),
      ).toBe(true)
    },
    60_000,
  )

  test(
    "marks the isolation boundary and renders without board errors",
    async () => {
      const circuitJson = await circuitJsonPromise
      const silkscreenTexts = circuitJson
        .filter(
          (element): element is AnyCircuitElement & {
            type: "pcb_silkscreen_text"
            text: string
          } => element.type === "pcb_silkscreen_text",
        )
        .map(({ text }) => text)

      expect(silkscreenTexts).toContain("MIDI ISOLATION")

      const errors = circuitJson.filter((element) =>
        element.type.includes("error"),
      )
      expect(errors.map((element) => element.type)).toEqual([])
    },
    60_000,
  )

  test(
    "keeps every card component courtyard clear of its neighbours",
    async () => {
      const circuitJson = await circuitJsonPromise
      const names = sourceComponents(circuitJson).map(({ name }) => name)
      const bounds = new Map(
        names.map((name) => [name, courtyardBounds(circuitJson, name)]),
      )
      const collisions: string[] = []

      for (let left = 0; left < names.length; left += 1) {
        for (let right = left + 1; right < names.length; right += 1) {
          const overlap = courtyardOverlap(
            bounds.get(names[left]!)!,
            bounds.get(names[right]!)!,
          )

          if (overlap > 0) {
            collisions.push(
              `${names[left]} vs ${names[right]}: overlap ${overlap.toFixed(2)}mm`,
            )
          }
        }
      }

      expect(collisions).toEqual([])
    },
    60_000,
  )
})
