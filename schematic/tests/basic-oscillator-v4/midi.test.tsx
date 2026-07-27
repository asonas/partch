/// <reference types="bun-types" />

import { describe, expect, test } from "bun:test"
import type { AnyCircuitElement } from "tscircuit"
import BasicOscillatorV4InterfaceBoard from "../../basic-oscillator-v4-interface-pcb.circuit"
import { renderCircuit } from "./render-circuit"

type SourceComponent = AnyCircuitElement & {
  type: "source_component"
  ftype: string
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

type PcbTrace = AnyCircuitElement & {
  type: "pcb_trace"
  source_trace_id: string
  route: Array<
    | { route_type: "wire"; layer: string }
    | { route_type: "via"; from_layer: string; to_layer: string }
    | { route_type: "through_pad" }
  >
}

type PcbComponent = AnyCircuitElement & {
  type: "pcb_component"
  center: { x: number; y: number }
  source_component_id: string
}

type PcbSilkscreenText = AnyCircuitElement & {
  type: "pcb_silkscreen_text"
  text: string
}

type ConductivePinPair = {
  componentName: string
  fromPin: string
  toPin: string
}

type PortRef = {
  componentName: string
  pinName: string
}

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

function pcbCenter(
  circuitJson: AnyCircuitElement[],
  componentName: string,
): { x: number; y: number } {
  const componentId = sourceComponents(circuitJson).find(
    ({ name }) => name === componentName,
  )?.source_component_id
  const pcbComponent = circuitJson.find(
    (element): element is PcbComponent =>
      element.type === "pcb_component" &&
      element.source_component_id === componentId,
  )
  if (!pcbComponent) {
    throw new Error(`${componentName} PCB component was not rendered`)
  }
  return pcbComponent.center
}

function distance(
  left: { x: number; y: number },
  right: { x: number; y: number },
): number {
  return Math.hypot(left.x - right.x, left.y - right.y)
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
  const netIdByName = new Map(
    nets.map(({ name, source_net_id: sourceNetId }) => [name, sourceNetId]),
  )
  const directNetByTraceName = new Map([
    [
      ".J_PANEL_male > .MIDI_IN_TIP to .U_MIDI_OPTO > .CAT",
      "MIDI_IN_TIP",
    ],
    [
      ".J_PANEL_male > .MIDI_IN_RING to .R_MIDI_IN > .pin1",
      "MIDI_IN_RING",
    ],
  ])

  for (const trace of circuitJson.filter(
    (element): element is SourceTrace => element.type === "source_trace",
  )) {
    const directNetId = netIdByName.get(
      directNetByTraceName.get(trace.display_name ?? "") ?? "",
    )
    const endpoints = [
      ...trace.connected_source_net_ids,
      ...trace.connected_source_port_ids,
      ...(directNetId ? [directNetId] : []),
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
  portRefs: readonly PortRef[],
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

describe("Basic Oscillator v4 isolated MIDI input", () => {
  test(
    "receives Type A current through H11L1 without crossing the galvanic boundary",
    async () => {
      const circuitJson = await renderCircuit(<BasicOscillatorV4InterfaceBoard />)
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
          ".J_PANEL_male > .MIDI_IN_RING to .R_MIDI_IN > .pin1",
          ".R_MIDI_IN > .pin2 to .U_MIDI_OPTO > .AN",
          ".J_PANEL_male > .MIDI_IN_TIP to .U_MIDI_OPTO > .CAT",
          ".D_MIDI_IN_REVERSE > .K to .U_MIDI_OPTO > .AN",
          ".D_MIDI_IN_REVERSE > .A to .U_MIDI_OPTO > .CAT",
          ".U_MIDI_OPTO > .VCC to .U_MIDI_THRU > .VCC",
          ".U_MIDI_OPTO > .GND to .U_MIDI_THRU > .GND",
          ".U_MIDI_OPTO > .VO to .U_MIDI_THRU > .1A",
          ".J_SEED3 > .USART1_RX to .U_MIDI_THRU > .1A",
          ".J_SEED3 > .V3V3D to .R_MIDI_THRU_SOURCE_1 > .pin1",
        ]),
      )
      const sourceTraces = circuitJson.filter(
        (element): element is SourceTrace => element.type === "source_trace",
      )
      const pcbTraces = circuitJson.filter(
        (element): element is PcbTrace => element.type === "pcb_trace",
      )
      for (const displayName of [
        ".J_PANEL_male > .MIDI_IN_TIP to .U_MIDI_OPTO > .CAT",
        ".J_PANEL_male > .MIDI_IN_RING to .R_MIDI_IN > .pin1",
        ".U_MIDI_OPTO > .VCC to .U_MIDI_THRU > .VCC",
        ".U_MIDI_OPTO > .GND to .U_MIDI_THRU > .GND",
        ".U_MIDI_OPTO > .VO to .U_MIDI_THRU > .1A",
      ]) {
        const sourceTraceId = sourceTraces.find(
          ({ display_name: name }) => name === displayName,
        )?.source_trace_id
        const route = pcbTraces.find(
          ({ source_trace_id: id }) => id === sourceTraceId,
        )?.route
        expect(
          route?.filter(({ route_type: type }) => type === "via"),
        ).toHaveLength(2)
        expect(
          route
            ?.filter(
              (
                point,
              ): point is Extract<
                PcbTrace["route"][number],
                { route_type: "via" }
              > => point.route_type === "via",
            )
            .map(({ from_layer: from, to_layer: to }) => `${from}:${to}`),
        ).toEqual(["top:bottom", "bottom:top"])
      }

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
          hasConductivePath(circuitJson, inputNet, "AGND", inputConductors),
        ).toBe(false)
        expect(
          hasConductivePath(circuitJson, inputNet, "DGND", inputConductors),
        ).toBe(false)
      }
    },
    60_000,
  )
})

describe("Basic Oscillator v4 hardware MIDI thru", () => {
  test(
    "drives the 3.3 V Type A loop from a hardware-only cleaned signal",
    async () => {
      const circuitJson = await renderCircuit(<BasicOscillatorV4InterfaceBoard />)
      const components = sourceComponents(circuitJson)
      const traces = circuitJson.filter(
        (element): element is SourceTrace => element.type === "source_trace",
      )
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
          ".U_MIDI_OPTO > .VO to .U_MIDI_THRU > .1A",
          ".U_MIDI_THRU > .1Y to .U_MIDI_THRU > .2A",
          ".U_MIDI_THRU > .2Y to .U_MIDI_THRU > .3A",
          ".U_MIDI_THRU > .3Y to .Q_MIDI_THRU_SINK > .G",
          ".Q_MIDI_THRU_SINK > .D to .R_MIDI_THRU_SINK > .pin1",
          ".R_MIDI_THRU_SINK > .pin2 to net.MIDI_THRU_TIP",
          ".Q_MIDI_THRU_SINK > .S to net.DGND",
          ".R_MIDI_THRU_GATE_PULLDOWN > .pin1 to .Q_MIDI_THRU_SINK > .G",
          ".R_MIDI_THRU_GATE_PULLDOWN > .pin2 to net.DGND",
          ".U_MIDI_OPTO > .VCC to .U_MIDI_THRU > .VCC",
          ".U_MIDI_OPTO > .GND to .U_MIDI_THRU > .GND",
          ".U_MIDI_THRU > .4A to net.DGND",
          ".U_MIDI_THRU > .5A to net.DGND",
          ".U_MIDI_THRU > .6A to net.DGND",
          ".J_PANEL_male > .MIDI_THRU_TIP to net.MIDI_THRU_TIP",
          ".J_PANEL_male > .MIDI_THRU_RING to net.MIDI_THRU_RING",
        ]),
      )
      const sourceSupplyTraceByIndex: Record<number, string> = {
        1: ".J_SEED3 > .V3V3D to .R_MIDI_THRU_SOURCE_1 > .pin1",
        2: ".R_MIDI_THRU_SOURCE_1 > .pin1 to .R_MIDI_THRU_SOURCE_2 > .pin1",
        3: ".R_MIDI_THRU_SOURCE_3 > .pin1 to .R_MIDI_THRU_SOURCE_1 > .pin1",
        4: ".R_MIDI_THRU_SOURCE_4 > .pin1 to .R_MIDI_THRU_SOURCE_2 > .pin1",
      }
      for (const index of [1, 2, 3, 4]) {
        const sourceTrace = sourceSupplyTraceByIndex[index]!
        expect(names).toEqual(
          expect.arrayContaining([
            sourceTrace,
            `.R_MIDI_THRU_SOURCE_${index} > .pin2 to net.MIDI_THRU_RING`,
          ]),
        )
      }
      expect(
        names.some(
          (name) =>
            name.includes(".U_MIDI_THRU > .2Y") &&
            (name.includes("MIDI_THRU_TIP") ||
              name.includes("MIDI_THRU_RING")),
        ),
      ).toBe(false)

      const seed = components.find(({ name }) => name === "J_SEED3")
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
        traces.some(({ connected_source_port_ids: portIds }) =>
          portIds.includes(uartTxPort!.source_port_id),
        ),
      ).toBe(false)

      expect(
        shareActualTraceComponent(circuitJson, [
          { componentName: "J_SEED3", pinName: "V3V3D" },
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
          { componentName: "J_SEED3", pinName: "DGND" },
          { componentName: "U_MIDI_THRU", pinName: "GND" },
          { componentName: "U_MIDI_OPTO", pinName: "GND" },
          { componentName: "C_MIDI_THRU_DECOUPLE", pinName: "pin2" },
          { componentName: "R_USB_CC1", pinName: "pin2" },
          { componentName: "R_USB_CC2", pinName: "pin2" },
          { componentName: "U_USB_ESD", pinName: "GND" },
          { componentName: "J_USB", pinName: "A1" },
        ]),
      ).toBe(true)
      expect(
        shareActualTraceComponent(circuitJson, [
          { componentName: "J_SEED3", pinName: "D14" },
          { componentName: "TP_MIDI_RX", pinName: "pin1" },
          { componentName: "U_MIDI_OPTO", pinName: "VO" },
          { componentName: "U_MIDI_THRU", pinName: "1A" },
          { componentName: "R_MIDI_RX_PULLUP", pinName: "pin1" },
        ]),
      ).toBe(true)
    },
    60_000,
  )
})

describe("Basic Oscillator v4 MIDI layout", () => {
  test(
    "marks the isolation boundary and keeps the optocoupler away from noisy circuits",
    async () => {
      const circuitJson = await renderCircuit(<BasicOscillatorV4InterfaceBoard />)
      const traces = traceNames(circuitJson)
      const componentNames = sourceComponents(circuitJson).map(({ name }) => name)
      const silkscreenTexts = circuitJson
        .filter(
          (element): element is PcbSilkscreenText =>
            element.type === "pcb_silkscreen_text",
        )
        .map(({ text }) => text)

      expect(componentNames).toContain("TP_MIDI_RX")
      expect(traces).toContain(
        ".TP_MIDI_RX > .pin1 to .R_MIDI_RX_PULLUP > .pin1",
      )
      expect(silkscreenTexts).toContain("MIDI ISOLATION")

      const optocouplerCenter = pcbCenter(circuitJson, "U_MIDI_OPTO")
      expect(
        distance(optocouplerCenter, pcbCenter(circuitJson, "U_USB_ESD")),
      ).toBeGreaterThan(25)
      expect(
        distance(optocouplerCenter, pcbCenter(circuitJson, "U_RACK_BUCK")),
      ).toBeGreaterThan(35)
      expect(
        distance(optocouplerCenter, pcbCenter(circuitJson, "L_RACK_BUCK")),
      ).toBeGreaterThan(35)
    },
    60_000,
  )
})
