/// <reference types="bun-types" />

import { describe, expect, test } from "bun:test"
import contract from "../../contracts/basic-oscillator-v5-xiao-control-card.json"
import { XIAO_CONTROL_CARD_PINS } from "../../components/basic-oscillator-v5/xiao-control-card-connector"

describe("Basic Oscillator v5 XIAO control-card interface", () => {
  test("fixes the keyed 2x3 connector pinout", () => {
    expect(XIAO_CONTROL_CARD_PINS).toEqual([
      { pin: 1, net: "RACK_5V" },
      { pin: 2, net: "RACK_5V" },
      { pin: 3, net: "DGND" },
      { pin: 4, net: "DGND" },
      { pin: 5, net: "XIAO_TX" },
      { pin: 6, net: "XIAO_RX" },
    ])
    expect(contract.connector).toBe("keyed-2x3-2.54mm")
    expect(contract.interfaceSocket.gender).toBe("female")
    expect(contract.controlCardHeader.gender).toBe("male")
  })
})
