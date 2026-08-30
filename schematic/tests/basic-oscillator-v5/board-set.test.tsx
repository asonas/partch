/// <reference types="bun-types" />

import { describe, expect, test } from "bun:test"
import BasicOscillatorV5InterfaceBoard from "../../basic-oscillator-v5-interface-pcb.circuit"
import BasicOscillatorV5PanelBoard from "../../basic-oscillator-v5-panel-pcb.circuit"
import BasicOscillatorV5XiaoControlCard from "../../basic-oscillator-v5-xiao-control-card-pcb.circuit"
import { renderCircuit } from "../basic-oscillator-v4/render-circuit"

describe("Basic Oscillator v5 board set", () => {
  test("renders the three electrical prototypes within the 40 mm width limit", async () => {
    for (const boardElement of [
      <BasicOscillatorV5PanelBoard />,
      <BasicOscillatorV5InterfaceBoard />,
      <BasicOscillatorV5XiaoControlCard />,
    ]) {
      const circuitJson = await renderCircuit(boardElement)
      const board = circuitJson.find((element) => element.type === "pcb_board")

      expect(board).toBeDefined()
      expect(board!.width).toBeLessThanOrEqual(40)
      expect(
        circuitJson
          .filter((element) => element.type.endsWith("_error"))
          .map((element) => ({
            type: element.type,
            message: "message" in element ? element.message : undefined,
          })),
      ).toEqual([])
    }
  }, 120_000)
})
