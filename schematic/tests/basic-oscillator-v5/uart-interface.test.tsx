/// <reference types="bun-types" />

import { describe, expect, test } from "bun:test"
import BasicOscillatorV5InterfaceBoard from "../../basic-oscillator-v5-interface-pcb.circuit"
import { renderCircuit } from "../basic-oscillator-v4/render-circuit"

describe("Basic Oscillator v5 UART interface", () => {
  test("crosses XIAO UART0 to Seed3 USART3 D1/D2", async () => {
    const circuitJson = await renderCircuit(<BasicOscillatorV5InterfaceBoard />)
    const traceNames = circuitJson
      .filter((element) => element.type === "source_trace")
      .map((element) => element.display_name)

    expect(traceNames).toContain("XIAO_TX_TO_SEED_D1_USART3_RX")
    expect(traceNames).toContain("SEED_D2_USART3_TX_TO_XIAO_RX")
  }, 120_000)

  test("restores the removable v4 MIDI card path to Seed3", async () => {
    const circuitJson = await renderCircuit(<BasicOscillatorV5InterfaceBoard />)
    const traceNames = circuitJson
      .filter((element) => element.type === "source_trace")
      .map((element) => element.display_name)

    expect(traceNames).toContain("MIDI_CARD_RX_TO_SEED_USART1_RX")
    expect(traceNames).toContain("PANEL_MIDI_IN_TIP_TO_MIDI_CARD")
    expect(traceNames).toContain("PANEL_MIDI_THRU_TIP_TO_MIDI_CARD")
  }, 120_000)
})
