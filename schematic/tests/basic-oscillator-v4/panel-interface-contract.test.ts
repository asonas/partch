/// <reference types="bun-types" />

import { describe, expect, test } from "bun:test"
import contract from "../../contracts/basic-oscillator-v4-panel-interface.json"
import { PANEL_INTERFACE_PINS } from "../../components/basic-oscillator-v4/panel-interface"

describe("J_PANEL contract", () => {
  test("exports all 24 logical pins without renumbering", () => {
    expect(PANEL_INTERFACE_PINS).toEqual(
      contract.pins.map(({ pin, net }) => ({ pin, net })),
    )
  })
})
