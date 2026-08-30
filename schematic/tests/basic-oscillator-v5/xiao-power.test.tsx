/// <reference types="bun-types" />

import { describe, expect, test } from "bun:test"
import BasicOscillatorV5XiaoControlCard from "../../basic-oscillator-v5-xiao-control-card-pcb.circuit"
import { LM66100_PIN_LABELS } from "../../components/basic-oscillator-v5/xiao-bat-power"
import { XIAO_RP2350_BAT_CONTACTS } from "../../components/basic-oscillator-v5/xiao-rp2350-socket"
import { renderCircuit } from "../basic-oscillator-v4/render-circuit"

describe("Basic Oscillator v5 XIAO power", () => {
  test("uses the LM66100 SC70-6 datasheet pinout", () => {
    expect(LM66100_PIN_LABELS).toEqual({
      pin1: "VIN",
      pin2: "GND",
      pin3: "CE",
      pin4: "NC",
      pin5: "ST",
      pin6: "VOUT",
    })
  })

  test("uses Seeed's official rear BAT pad centers in the USB-up frame", () => {
    expect(XIAO_RP2350_BAT_CONTACTS).toEqual({
      BAT: { x: 1, y: -6.33 },
      BAT_GND: { x: -1, y: -6.33 },
    })
  })

  test("feeds BAT through a 3.6 V regulator and reverse-current blocker", async () => {
    const circuitJson = await renderCircuit(<BasicOscillatorV5XiaoControlCard />)
    const components = circuitJson.filter((element) => element.type === "source_component")
    const traceNames = circuitJson
      .filter((element) => element.type === "source_trace")
      .map((element) => element.display_name)

    expect(components.some((component) => component.manufacturer_part_number === "TLV75536PDBVR")).toBe(true)
    expect(components.some((component) => component.manufacturer_part_number === "LM66100DCKR")).toBe(true)
    expect(traceNames).toContain("RACK_POWER_TO_XIAO_BAT")
    expect(traceNames.some((name) => name?.includes("VBUS"))).toBe(false)
  }, 120_000)
})
