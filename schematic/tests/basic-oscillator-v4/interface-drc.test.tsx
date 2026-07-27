/// <reference types="bun-types" />

import { describe, expect, test } from "bun:test"
import type { AnyCircuitElement } from "tscircuit"
import BasicOscillatorV4InterfaceBoard from "../../basic-oscillator-v4-interface-pcb.circuit"
import { renderCircuit } from "./render-circuit"

const INTERFACE_BOARD_RENDER_TIMEOUT = 120_000

type PcbTraceErrorElement = AnyCircuitElement & {
  type: "pcb_trace_error"
  message?: string
}

describe("Basic Oscillator v4 interface board DRC", () => {
  test(
    "routes the interface board without any pcb_trace_error",
    async () => {
      const circuitJson = await renderCircuit(<BasicOscillatorV4InterfaceBoard />)
      const traceErrors = circuitJson.filter(
        (element): element is PcbTraceErrorElement =>
          element.type === "pcb_trace_error",
      )

      expect(traceErrors.map((error) => error.message ?? error.type)).toEqual([])
    },
    INTERFACE_BOARD_RENDER_TIMEOUT,
  )
})
