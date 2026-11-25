/// <reference types="bun-types" />

import { describe, expect, test } from "bun:test"
import type { AnyCircuitElement } from "tscircuit"
import BasicOscillatorV4InterfaceBoard from "../../basic-oscillator-v4-interface-pcb.circuit"
import {
  RackPowerBlock,
  SeedVinOring,
} from "../../components/basic-oscillator-v4/power-input"
import {
  USB_DEVICE_DATA_OUTPUTS,
  UsbDevicePort,
} from "../../components/basic-oscillator-v4/usb-device-port"
import { renderCircuit } from "./render-circuit"

type SourceComponentElement = AnyCircuitElement & {
  type: "source_component"
  name: string
  ftype: string
  capacitance?: number
  resistance?: number
  inductance?: number
  manufacturer_part_number?: string
  max_voltage_rating?: number
  source_component_id: string
}

type SourceTraceElement = AnyCircuitElement & {
  type: "source_trace"
  display_name?: string
  source_trace_id: string
  connected_source_net_ids: string[]
  connected_source_port_ids: string[]
}

type SourceNetElement = AnyCircuitElement & {
  type: "source_net"
  name: string
  source_net_id: string
}

type SourcePortElement = AnyCircuitElement & {
  type: "source_port"
  name: string
  source_component_id: string
  source_port_id: string
}

type PcbComponentElement = AnyCircuitElement & {
  type: "pcb_component"
  do_not_place?: boolean
  layer: string
  pcb_component_id: string
  source_component_id: string
}

type PcbSmtPadElement = AnyCircuitElement & {
  type: "pcb_smtpad"
  pcb_component_id: string
}

type PcbCopperPourElement = AnyCircuitElement & {
  type: "pcb_copper_pour"
  layer: string
  source_net_id: string
}

type PcbTraceElement = AnyCircuitElement & {
  type: "pcb_trace"
  source_trace_id: string
  trace_length?: number
  route: Array<
    | {
        route_type: "wire"
        layer: string
      }
    | {
        route_type: "via"
        from_layer: string
        to_layer: string
      }
    | {
        route_type: "through_pad"
      }
  >
}

function components(
  circuitJson: AnyCircuitElement[],
): SourceComponentElement[] {
  return circuitJson.filter(
    (element): element is SourceComponentElement =>
      element.type === "source_component",
  )
}

function traceNames(circuitJson: AnyCircuitElement[]): string[] {
  return circuitJson
    .filter(
      (element): element is SourceTraceElement =>
        element.type === "source_trace",
    )
    .map(({ display_name: displayName }) => displayName ?? "")
}

type ConductivePinPair = {
  componentName: string
  fromPin: string
  toPin: string
  bidirectional?: boolean
}

function hasPowerPath(
  circuitJson: AnyCircuitElement[],
  startNetName: string | { componentName: string; pinName: string },
  endNetName: string,
  conductivePinPairs: readonly ConductivePinPair[],
): boolean {
  const adjacency = new Map<string, Set<string>>()
  const connect = (left: string, right: string, bidirectional = true) => {
    const leftNeighbors = adjacency.get(left) ?? new Set<string>()
    leftNeighbors.add(right)
    adjacency.set(left, leftNeighbors)
    if (bidirectional) {
      const rightNeighbors = adjacency.get(right) ?? new Set<string>()
      rightNeighbors.add(left)
      adjacency.set(right, rightNeighbors)
    }
  }
  const nets = circuitJson.filter(
    (element): element is SourceNetElement => element.type === "source_net",
  )
  const ports = circuitJson.filter(
    (element): element is SourcePortElement => element.type === "source_port",
  )

  for (const trace of circuitJson.filter(
    (element): element is SourceTraceElement =>
      element.type === "source_trace",
  )) {
    const endpoints = [
      ...trace.connected_source_net_ids,
      ...trace.connected_source_port_ids,
    ]
    for (const endpoint of endpoints.slice(1)) {
      connect(endpoints[0], endpoint)
    }
  }

  const componentByName = new Map(
    components(circuitJson).map((component) => [component.name, component]),
  )
  for (const {
    componentName,
    fromPin,
    toPin,
    bidirectional = false,
  } of conductivePinPairs) {
    const componentId =
      componentByName.get(componentName)?.source_component_id
    const componentPorts = ports.filter(
      ({ source_component_id: sourceComponentId }) =>
        sourceComponentId === componentId,
    )
    const fromPort = componentPorts.find(({ name }) => name === fromPin)
    const toPort = componentPorts.find(({ name }) => name === toPin)

    if (fromPort && toPort) {
      connect(
        fromPort.source_port_id,
        toPort.source_port_id,
        bidirectional,
      )
    }
  }

  const start =
    typeof startNetName === "string"
      ? nets.find(({ name }) => name === startNetName)?.source_net_id
      : ports.find(
          ({ name, source_component_id: sourceComponentId }) =>
            name === startNetName.pinName &&
            sourceComponentId ===
              componentByName.get(startNetName.componentName)
                ?.source_component_id,
        )?.source_port_id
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

describe("Basic Oscillator v4 rack power", () => {
  test("uses the proven TPS5430 4.99 V buck values", async () => {
    const circuitJson = await renderCircuit(
      <board width="39mm" height="110mm" layers={4}>
        <RackPowerBlock pcbX={0} pcbY={0} />
      </board>,
    )
    const sourceComponents = components(circuitJson)

    expect(
      sourceComponents.filter(
        ({ manufacturer_part_number: partNumber }) =>
          partNumber === "TPS5430DDAR",
      ),
    ).toHaveLength(1)
    expect(
      sourceComponents.filter(
        ({ manufacturer_part_number: partNumber }) =>
          partNumber === "SWPA6045S220MT",
      ),
    ).toHaveLength(1)
    expect(sourceComponents.find(({ name }) => name === "C_RACK_BOOT")?.capacitance)
      .toBe(10e-9)
    expect(sourceComponents.find(({ name }) => name === "R_RACK_FB_TOP")?.resistance)
      .toBe(30_900)
    expect(sourceComponents.find(({ name }) => name === "R_RACK_FB_BOTTOM")?.resistance)
      .toBe(10_000)
    expect(sourceComponents.find(({ name }) => name === "C_RACK_FF")?.capacitance)
      .toBe(100e-12)
    expect(sourceComponents.find(({ name }) => name === "C_RACK_IN")?.capacitance)
      .toBe(10e-6)
    expect(
      sourceComponents.filter(
        ({ name, capacitance }) =>
          /^C_RACK_OUT_[12]$/.test(name) && capacitance === 22e-6,
      ),
    ).toHaveLength(2)
    expect(
      sourceComponents.filter(
        ({ name, ftype }) => name === "D_RACK_CATCH" && ftype === "simple_diode",
      ),
    ).toHaveLength(1)
  })

  test("protects both rack rails with one correctly oriented series diode", async () => {
    const circuitJson = await renderCircuit(
      <board width="39mm" height="110mm" layers={4}>
        <RackPowerBlock pcbX={0} pcbY={0} />
      </board>,
    )
    const sourceComponents = components(circuitJson)
    const traces = traceNames(circuitJson)

    expect(
      sourceComponents.filter(
        ({ name, manufacturer_part_number: partNumber }) =>
          /^D_RACK_[PM]12_PROTECT$/.test(name) && partNumber === "B5819W",
      ),
    ).toHaveLength(2)
    expect(traces).toEqual(
      expect.arrayContaining([
        ".D_RACK_P12_PROTECT > .anode to net.P12V",
        ".D_RACK_P12_PROTECT > .cathode to net.P12V_PROTECTED",
        ".D_RACK_M12_PROTECT > .anode to net.M12V_PROTECTED",
        ".D_RACK_M12_PROTECT > .cathode to net.M12V",
      ]),
    )
    expect(
      sourceComponents.filter(
        ({ name, capacitance }) =>
          /^C_RACK_[PM]12_BULK$/.test(name) && capacitance === 10e-6,
      ),
    ).toHaveLength(2)
    expect(
      sourceComponents.filter(
        ({ name, capacitance }) =>
          /^C_RACK_[PM]12_DECOUPLE$/.test(name) && capacitance === 100e-9,
      ),
    ).toHaveLength(2)
  })
})

describe("Basic Oscillator v4 USB device port", () => {
  test("protects and conditions the USB data, CC, and shield connections", async () => {
    const circuitJson = await renderCircuit(
      <board width="39mm" height="110mm" layers={4}>
        <UsbDevicePort pcbX={0} pcbY={0} />
      </board>,
    )
    const sourceComponents = components(circuitJson)
    const traces = traceNames(circuitJson)

    expect(
      sourceComponents.filter(
        ({ name, resistance }) =>
          /^R_USB_CC[12]$/.test(name) && resistance === 5_100,
      ),
    ).toHaveLength(2)
    expect(
      sourceComponents.filter(
        ({ manufacturer_part_number: partNumber }) =>
          partNumber === "USBLC6_2SC6",
      ),
    ).toHaveLength(1)
    expect(
      sourceComponents.filter(
        ({ name, resistance }) =>
          /^R_USB_D[PN]$/.test(name) && resistance === 0,
      ),
    ).toHaveLength(2)
    expect(
      sourceComponents.find(({ name }) => name === "C_USB_SHIELD")
        ?.capacitance,
    ).toBe(1e-9)
    expect(
      sourceComponents.find(({ name }) => name === "C_USB_SHIELD")
        ?.max_voltage_rating,
    ).toBeGreaterThanOrEqual(1_000)
    expect(
      sourceComponents.find(({ name }) => name === "R_USB_SHIELD_DNP")
        ?.resistance,
    ).toBe(0)
    const shieldDnpSourceComponentId = sourceComponents.find(
      ({ name }) => name === "R_USB_SHIELD_DNP",
    )?.source_component_id
    expect(
      circuitJson.find(
        (element): element is PcbComponentElement =>
          element.type === "pcb_component" &&
          element.source_component_id === shieldDnpSourceComponentId,
      )?.do_not_place,
    ).toBeTrue()
    expect(traces).toEqual(
      expect.arrayContaining([
        ".J_USB > .A6 to net.USB_D_P_CONN",
        ".J_USB > .B6 to net.USB_D_P_CONN",
        ".J_USB > .A7 to net.USB_D_N_CONN",
        ".J_USB > .B7 to net.USB_D_N_CONN",
        ".U_USB_ESD > .pin1 to net.USB_D_P_CONN",
        "USB_MAIN_P_ESD_TO_SERIES",
        ".U_USB_ESD > .pin3 to net.USB_D_N_CONN",
        "USB_MAIN_N_ESD_TO_SERIES",
        ".J_USB > .A5 to .R_USB_CC1 > .pin1",
        ".J_USB > .B5 to .R_USB_CC2 > .pin1",
        ".R_USB_CC1 > .pin2 to .U_USB_ESD > .GND",
        ".R_USB_CC2 > .pin2 to .U_USB_ESD > .GND",
        ".U_USB_ESD > .GND to .J_USB > .A1",
        ".C_USB_SHIELD > .pin1 to net.USB_SHIELD",
        ".C_USB_SHIELD > .pin2 to net.DGND",
      ]),
    )
    const sourceTraces = circuitJson.filter(
      (element): element is SourceTraceElement =>
        element.type === "source_trace",
    )
    const pcbTraces = circuitJson.filter(
      (element): element is PcbTraceElement => element.type === "pcb_trace",
    )
    // Only the ESD-to-shell ground link keeps a fixed two-via buried path;
    // the CC links route freely now that the west half of the board is
    // empty (their old pcbPath vias collided with autorouted VBUS routes).
    for (const displayName of [".U_USB_ESD > .GND to .J_USB > .A1"]) {
      const sourceTraceId = sourceTraces.find(
        ({ display_name: name }) => name === displayName,
      )?.source_trace_id
      const route = pcbTraces.find(
        ({ source_trace_id: id }) => id === sourceTraceId,
      )?.route
      expect(route?.filter(({ route_type: type }) => type === "via")).toHaveLength(
        2,
      )
      expect(
        route
          ?.filter(
            (
              point,
            ): point is Extract<
              PcbTraceElement["route"][number],
              { route_type: "via" }
            > => point.route_type === "via",
          )
          .map(({ from_layer: from, to_layer: to }) => `${from}:${to}`),
      ).toEqual(["top:bottom", "bottom:top"])
    }
  })

  test("load-switches VBUS and diode-ORs both supplies into Seed VIN", async () => {
    const circuitJson = await renderCircuit(
      <board width="39mm" height="110mm" layers={4}>
        <RackPowerBlock pcbX={0} pcbY={30} />
        <UsbDevicePort pcbX={0} pcbY={0} />
        <SeedVinOring pcbX={0} pcbY={-25} />
      </board>,
    )
    const sourceComponents = components(circuitJson)
    const traces = traceNames(circuitJson)

    expect(
      sourceComponents.filter(
        ({ manufacturer_part_number: partNumber }) =>
          partNumber === "TPS22918DBVR",
      ),
    ).toHaveLength(1)
    expect(traces).toContain(".U_USB_LOAD > .ON to net.USB_VBUS")
    expect(sourceComponents.find(({ name }) => name === "C_USB_LOAD_CT")?.capacitance)
      .toBe(10e-9)
    expect(sourceComponents.find(({ name }) => name === "C_USB_LOAD_IN")?.capacitance)
      .toBe(10e-6)
    expect(sourceComponents.find(({ name }) => name === "C_USB_LOAD_OUT")?.capacitance)
      .toBe(10e-6)
    expect(traces.some((trace) => trace.includes(".U_USB_LOAD > .QOD"))).toBeFalse()
    expect(
      sourceComponents.filter(
        ({ name, manufacturer_part_number: partNumber }) =>
          /^D_SEED_(RACK|USB)$/.test(name) && partNumber === "B5819W",
      ),
    ).toHaveLength(2)
    expect(
      hasPowerPath(
        circuitJson,
        "USB_VBUS",
        "USB_5V",
        [
          {
            componentName: "U_USB_LOAD",
            fromPin: "VIN",
            toPin: "VOUT",
          },
        ],
      ),
    ).toBeTrue()
    expect(
      hasPowerPath(
        circuitJson,
        "RACK_5V",
        "SEED_VIN",
        [
          {
            componentName: "D_SEED_RACK",
            fromPin: "anode",
            toPin: "cathode",
          },
        ],
      ),
    ).toBeTrue()
    expect(
      hasPowerPath(
        circuitJson,
        "USB_5V",
        "SEED_VIN",
        [
          {
            componentName: "D_SEED_USB",
            fromPin: "anode",
            toPin: "cathode",
          },
        ],
      ),
    ).toBeTrue()
    expect(
      hasPowerPath(
        circuitJson,
        "USB_VBUS",
        "RACK_5V",
        [
          {
            componentName: "U_USB_LOAD",
            fromPin: "VIN",
            toPin: "VOUT",
          },
        ],
      ),
    ).toBeFalse()
    expect(
      hasPowerPath(
        circuitJson,
        "DGND",
        "USB_5V",
        [
          {
            componentName: "U_USB_LOAD",
            fromPin: "VIN",
            toPin: "VOUT",
          },
        ],
      ),
    ).toBeFalse()
    expect(
      hasPowerPath(
        circuitJson,
        "SEED_VIN",
        "RACK_5V",
        [
          {
            componentName: "D_SEED_RACK",
            fromPin: "anode",
            toPin: "cathode",
          },
        ],
      ),
    ).toBeFalse()
  })
})

describe("Basic Oscillator v4 power and USB integration", () => {
  test("connects protected rack and USB power and data only to Seed3", async () => {
    const circuitJson = await renderCircuit(<BasicOscillatorV4InterfaceBoard />)
    const traces = traceNames(circuitJson)

    expect(USB_DEVICE_DATA_OUTPUTS).toEqual({
      positive: {
        netName: "USB_D_P",
        selector: ".R_USB_DP > .pin2",
      },
      negative: {
        netName: "USB_D_N",
        selector: ".R_USB_DN > .pin2",
      },
    })
    expect(traces).toEqual(
      expect.arrayContaining([
        ".J_POWER > .P12V_A to net.P12V",
        ".J_POWER > .P12V_B to net.P12V",
        ".J_POWER > .M12V_A to net.M12V",
        ".J_POWER > .M12V_B to net.M12V",
        ".J_SEED3 > .VIN to net.SEED_VIN",
        "USB_MAIN_N_PROBE_TO_SEED",
        "USB_MAIN_P_PROBE_TO_SEED",
        "USB_MAIN_P_SERIES_TO_PROBE",
        "USB_MAIN_N_SERIES_TO_PROBE",
      ]),
    )
    expect(
      traces.some(
        (trace) => trace.includes("J_PANEL") && trace.includes("USB_"),
      ),
    ).toBeFalse()
    expect(
      hasPowerPath(
        circuitJson,
        "P12V",
        "P12V_PROTECTED",
        [
          {
            componentName: "D_RACK_P12_PROTECT",
            fromPin: "anode",
            toPin: "cathode",
          },
        ],
      ),
    ).toBeTrue()
    expect(
      hasPowerPath(circuitJson, "P12V_PROTECTED", "P12V", [
        {
          componentName: "D_RACK_P12_PROTECT",
          fromPin: "anode",
          toPin: "cathode",
        },
      ]),
    ).toBeFalse()
    expect(
      hasPowerPath(
        circuitJson,
        "M12V_PROTECTED",
        "M12V",
        [
          {
            componentName: "D_RACK_M12_PROTECT",
            fromPin: "anode",
            toPin: "cathode",
          },
        ],
      ),
    ).toBeTrue()
    expect(
      hasPowerPath(circuitJson, "M12V", "M12V_PROTECTED", [
        {
          componentName: "D_RACK_M12_PROTECT",
          fromPin: "anode",
          toPin: "cathode",
        },
      ]),
    ).toBeFalse()
  }, 60_000)

  test("keeps every SMD on top with required probes over a continuous L2 ground plane", async () => {
    const circuitJson = await renderCircuit(<BasicOscillatorV4InterfaceBoard />)
    const sourceComponents = components(circuitJson)
    const sourceNameById = new Map(
      sourceComponents.map(({ name, source_component_id: sourceComponentId }) => [
        sourceComponentId,
        name,
      ]),
    )
    const pcbComponents = circuitJson.filter(
      (element): element is PcbComponentElement =>
        element.type === "pcb_component",
    )
    const smtPcbComponentIds = new Set(
      circuitJson
        .filter(
          (element): element is PcbSmtPadElement =>
            element.type === "pcb_smtpad",
        )
        .map(({ pcb_component_id: pcbComponentId }) => pcbComponentId),
    )
    const nets = circuitJson.filter(
      (element): element is SourceNetElement => element.type === "source_net",
    )
    const dgndNetId = nets.find(({ name }) => name === "DGND")?.source_net_id
    const groundPlanes = circuitJson.filter(
      (element): element is PcbCopperPourElement =>
        element.type === "pcb_copper_pour" &&
        element.source_net_id === dgndNetId,
    )

    expect(
      sourceComponents
        .filter(({ name }) =>
          /^TP_(DGND|RACK_5V|USB_5V|SEED_VIN|USB_D_P|USB_D_N)$/.test(name),
        )
        .map(({ name }) => name)
        .sort(),
    ).toEqual([
      "TP_DGND",
      "TP_RACK_5V",
      "TP_SEED_VIN",
      "TP_USB_5V",
      "TP_USB_D_N",
      "TP_USB_D_P",
    ])
    expect(
      pcbComponents
        .filter(({ pcb_component_id: pcbComponentId }) =>
          smtPcbComponentIds.has(pcbComponentId))
        .filter(({ layer }) => layer !== "top")
        .map(({ source_component_id: sourceComponentId }) =>
          sourceNameById.get(sourceComponentId)),
    ).toEqual([])
    expect(groundPlanes.map(({ layer }) => layer)).toContain("inner1")
  }, 60_000)

  test("routes the post-ESD USB differential pair as a short matched L1 pair", async () => {
    const circuitJson = await renderCircuit(<BasicOscillatorV4InterfaceBoard />)
    const sourceTraces = circuitJson.filter(
      (element): element is SourceTraceElement =>
        element.type === "source_trace",
    )
    const pcbTraces = circuitJson.filter(
      (element): element is PcbTraceElement => element.type === "pcb_trace",
    )
    const displayNameBySourceTraceId = new Map(
      sourceTraces.map(
        ({
          source_trace_id: sourceTraceId,
          display_name: displayName,
        }) => [sourceTraceId, displayName ?? ""],
      ),
    )
    const pairRoutes = (polarity: "P" | "N") =>
      pcbTraces.filter(({ source_trace_id: sourceTraceId }) =>
        displayNameBySourceTraceId
          .get(sourceTraceId)
          ?.startsWith(`USB_MAIN_${polarity}_`),
      )
    const positiveRoutes = pairRoutes("P")
    const negativeRoutes = pairRoutes("N")

    expect(positiveRoutes).toHaveLength(3)
    expect(negativeRoutes).toHaveLength(3)

    for (const route of [...positiveRoutes, ...negativeRoutes]) {
      const wireLayers = route.route
        .filter(
          (point): point is Extract<
            PcbTraceElement["route"][number],
            { route_type: "wire" }
          > => point.route_type === "wire",
        )
        .map(({ layer }) => layer)
      const vias = route.route.filter(
        (point) => point.route_type === "via",
      )

      expect(wireLayers.every((layer) => layer === "top")).toBeTrue()
      expect(vias).toHaveLength(0)
    }

    const pairLength = (routes: PcbTraceElement[]) =>
      routes.reduce((sum, route) => sum + (route.trace_length ?? 0), 0)
    const positiveLength = pairLength(positiveRoutes)
    const negativeLength = pairLength(negativeRoutes)

    expect(positiveLength).toBeLessThan(75)
    expect(negativeLength).toBeLessThan(75)
    expect(Math.abs(positiveLength - negativeLength)).toBeLessThanOrEqual(0.25)
    expect(
      circuitJson.filter(({ type }) => type.endsWith("_error")),
    ).toHaveLength(0)
  }, 60_000)
})
