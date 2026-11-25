/// <reference types="bun-types" />

import { beforeAll, expect, test } from "bun:test"
import type { AnyCircuitElement } from "tscircuit"
import BasicOscillatorV5InterfaceBoard from "../../basic-oscillator-v5-interface-pcb.circuit"
import BasicOscillatorV5PanelBoard from "../../basic-oscillator-v5-panel-pcb.circuit"
import { renderCircuitFast } from "../basic-oscillator-v4/render-circuit"

let circuit: AnyCircuitElement[]
let interfaceCircuit: AnyCircuitElement[]
beforeAll(async () => {
  circuit = await renderCircuitFast(<BasicOscillatorV5PanelBoard />)
  interfaceCircuit = await renderCircuitFast(<BasicOscillatorV5InterfaceBoard />)
}, 120_000)

function portNet(componentName: string, pin: number, board = circuit): string {
  const component = board.find((e) => e.type === "source_component" && e.name === componentName)
  if (!component || component.type !== "source_component") throw new Error(`Missing ${componentName}`)
  const port = board.find((e) => e.type === "source_port" && e.source_component_id === component.source_component_id && e.pin_number === pin)
  if (!port || port.type !== "source_port" || !port.subcircuit_connectivity_map_key) throw new Error(`Unconnected ${componentName}.${pin}`)
  return port.subcircuit_connectivity_map_key
}

function net(name: string): string {
  const result = circuit.find((e) => e.type === "source_net" && e.name === name)
  if (!result || result.type !== "source_net" || !result.subcircuit_connectivity_map_key) throw new Error(`Missing net ${name}`)
  return result.subcircuit_connectivity_map_key
}

test("direct RP2350 board powers every supply and connects boot flash and reset", () => {
  expect(circuit.filter((e) => e.type.endsWith("_error"))).toEqual([])
  // QFN-60 physical pins from Raspberry Pi's RP2350A pin table.
  for (const pin of [1, 11, 20, 30, 38, 45, 49, 53, 54]) expect(portNet("U_RP", pin)).toBe(net("RP_3V3"))
  for (const pin of [6, 23, 39, 50]) expect(portNet("U_RP", pin)).toBe(net("RP_1V1"))
  for (const pin of [47, 61]) expect(portNet("U_RP", pin)).toBe(net("DGND"))
  expect(portNet("U_RP", 46)).toBe(portNet("R_RP_AVDD", 2))
  expect(portNet("R_RP_AVDD", 1)).toBe(net("RP_3V3"))
  expect(portNet("U_RP", 48)).toBe(portNet("L_RP", 1))
  expect(portNet("L_RP", 2)).toBe(net("RP_1V1"))
  for (const [rp, flash] of [[60, 1], [59, 2], [58, 3], [57, 5], [56, 6], [55, 7]]) {
    expect(portNet("U_RP", rp)).toBe(portNet("U_RP_FLASH", flash))
  }
  expect(portNet("U_RP", 60)).toBe(portNet("R_RP_BOOT", 1))
  expect(portNet("R_RP_BOOT", 2)).toBe(portNet("SW_RP_BOOT", 1))
  expect(portNet("SW_RP_BOOT", 2)).toBe(net("DGND"))
  expect(portNet("U_RP", 26)).toBe(portNet("SW_RP_RUN", 1))
  expect(portNet("U_RP", 24)).toBe(portNet("TP_RP_SWCLK", 1))
  expect(portNet("U_RP", 25)).toBe(portNet("TP_RP_SWDIO", 1))
})

test("USB has both plug orientations, independent CC sinks and RP2350 termination", () => {
  const usbSource = circuit.find((e) => e.type === "source_component" && e.name === "J_RP_USB")
  if (!usbSource || usbSource.type !== "source_component") throw new Error("Missing USB connector")
  const usbPlacement = circuit.find((e) => e.type === "pcb_component" && e.source_component_id === usbSource.source_component_id)
  if (!usbPlacement || usbPlacement.type !== "pcb_component") throw new Error("Missing USB footprint")
  expect(usbPlacement.center.x).toBeCloseTo(-8)
  expect(usbPlacement.center.y).toBeCloseTo(-48)
  expect(portNet("J_RP_USB", 8)).toBe(portNet("J_RP_USB", 16))
  expect(portNet("J_RP_USB", 9)).toBe(portNet("J_RP_USB", 17))
  expect(portNet("J_RP_USB", 8)).toBe(portNet("U_RP_ESD", 1))
  expect(portNet("J_RP_USB", 9)).toBe(portNet("U_RP_ESD", 3))
  for (const [usb, resistor] of [[7, "R_RP_CC1"], [15, "R_RP_CC2"]] as const) {
    expect(portNet("J_RP_USB", usb)).toBe(portNet(resistor, 1))
    expect(portNet(resistor, 2)).toBe(net("DGND"))
  }
  expect(portNet("J_RP_USB", 7)).not.toBe(portNet("J_RP_USB", 15))
  expect(portNet("R_RP_DP", 1)).toBe(portNet("U_RP_ESD", 6))
  expect(portNet("R_RP_DM", 1)).toBe(portNet("U_RP_ESD", 4))
  expect(portNet("R_RP_DP", 2)).toBe(portNet("U_RP", 52))
  expect(portNet("R_RP_DM", 2)).toBe(portNet("U_RP", 51))
  for (const [name, resistance] of [["R_RP_DP", 27], ["R_RP_DM", 27], ["R_RP_CC1", 5100], ["R_RP_CC2", 5100]] as const) {
    const resistor = circuit.find((e) => e.type === "source_component" && e.name === name)
    expect(resistor && "resistance" in resistor ? resistor.resistance : undefined).toBe(resistance)
  }
})

test("USB and rack are diode-separated and each UART buffer uses its receiver supply", () => {
  expect(portNet("D_RP_USB", 2)).toBe(net("RP_USB_VBUS"))
  expect(portNet("D_RP_RACK", 2)).toBe(net("RACK_5V"))
  expect(portNet("D_RP_USB", 1)).toBe(net("RP_5V"))
  expect(portNet("D_RP_RACK", 1)).toBe(portNet("U_RP_LDO", 1))
  expect(portNet("U_RP_LDO", 5)).toBe(net("RP_3V3"))
  expect(new Set([net("RP_USB_VBUS"), net("RACK_5V"), net("RP_5V")]).size).toBe(3)
  expect(portNet("U_TO_SEED", 5)).toBe(portNet("J_CONTROL", 5))
  expect(portNet("U_TO_RP", 5)).toBe(net("RP_3V3"))
  expect(portNet("U_RP", 2)).toBe(portNet("U_TO_SEED", 2))
  expect(portNet("U_TO_SEED", 4)).toBe(portNet("J_CONTROL", 3))
  expect(portNet("J_CONTROL", 4)).toBe(portNet("U_TO_RP", 2))
  expect(portNet("U_TO_RP", 4)).toBe(portNet("U_RP", 3))
  expect(portNet("U_RP", 2)).not.toBe(portNet("J_CONTROL", 3))
})

test("both boards have top-only SMT and a matching six-pin control link", () => {
  for (const board of [circuit, interfaceCircuit]) {
    expect(board.filter((e) => e.type.endsWith("_error"))).toEqual([])
    const smtPads = board.filter((e) => e.type === "pcb_smtpad")
    expect(smtPads.length).toBeGreaterThan(0)
    expect(smtPads.every((e) => e.type === "pcb_smtpad" && e.layer === "top")).toBe(true)
    expect(portNet("J_CONTROL", 2, board)).toBe(portNet("J_CONTROL", 6, board))
  }
  expect(portNet("J_CONTROL", 1)).toBe(portNet("D_RP_RACK", 2))
  expect(portNet("J_CONTROL", 1, interfaceCircuit)).toBe(portNet("D_SEED_RACK", 2, interfaceCircuit))
  expect(portNet("J_CONTROL", 3, interfaceCircuit)).toBe(portNet("J_SEED3", 2, interfaceCircuit))
  expect(portNet("J_CONTROL", 4, interfaceCircuit)).toBe(portNet("J_SEED3", 3, interfaceCircuit))
  expect(portNet("J_CONTROL", 5, interfaceCircuit)).toBe(portNet("J_SEED3", 38, interfaceCircuit))
  expect(portNet("J_CONTROL", 2, interfaceCircuit)).toBe(portNet("J_SEED3", 40, interfaceCircuit))
  expect(interfaceCircuit.some((e) => e.type === "source_component" && e.name === "U_RP")).toBe(false)
  expect(circuit.some((e) => e.type === "pcb_cutout")).toBe(false)
  const links = [circuit, interfaceCircuit].map((board) => {
    const source = board.find((e) => e.type === "source_component" && e.name === "J_CONTROL")
    if (!source || source.type !== "source_component") throw new Error("Missing control connector")
    const component = board.find((e) => e.type === "pcb_component" && e.source_component_id === source.source_component_id)
    if (!component || component.type !== "pcb_component") throw new Error("Missing control footprint")
    return board.filter((e) => e.type === "pcb_plated_hole" && e.pcb_component_id === component.pcb_component_id)
      .map((e) => e.type === "pcb_plated_hole" ? [e.x, e.y] : [])
  })
  expect(links[0]).toEqual(links[1])
})
