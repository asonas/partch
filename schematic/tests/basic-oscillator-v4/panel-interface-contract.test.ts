/// <reference types="bun-types" />

import { describe, expect, mock, test } from "bun:test"
import contract from "../../contracts/basic-oscillator-v4-panel-interface.json"
import { renderCircuit } from "./render-circuit"

describe("J_PANEL contract", () => {
  test("renders pads from the physical mapping", async () => {
    const contractWithSwappedCorners = structuredClone(contract)
    const pads = contractWithSwappedCorners.physicalMapping.boards.tht.pads
    const firstPad = pads.find(({ logicalPin }) => logicalPin === 1)!
    const lastPad = pads.find(({ logicalPin }) => logicalPin === 24)!
    ;[firstPad.row, lastPad.row] = [lastPad.row, firstPad.row]
    ;[firstPad.column, lastPad.column] = [lastPad.column, firstPad.column]

    mock.module(
      "../../contracts/basic-oscillator-v4-panel-interface.json",
      () => ({ default: contractWithSwappedCorners }),
    )

    const { PanelInterfaceConnector } = await import(
      "../../components/basic-oscillator-v4/panel-interface"
    )
    const circuitJson = await renderCircuit(
      PanelInterfaceConnector({
        name: "J_PANEL",
        layer: "top",
        pcbX: 0,
        pcbY: 0,
        pcbRotation: 0,
        schX: 0,
        schY: 0,
        gender: "female",
      }),
    )
    const pitch = Number.parseFloat(
      contractWithSwappedCorners.connector.split("-").at(-1)!,
    )
    const rowCount = Math.max(...pads.map(({ row }) => row))
    const columnCount = Math.max(...pads.map(({ column }) => column))
    const expectedPadPositions = pads
      .map(({ logicalPin, row, column }) => ({
        pin: logicalPin,
        x: (column - (columnCount + 1) / 2) * pitch,
        y: ((rowCount - 1) / 2 - (row - 1)) * pitch,
      }))
      .sort((left, right) => left.pin - right.pin)
    const renderedPadPositions = circuitJson
      .filter((element) => element.type === "pcb_plated_hole")
      .map((hole) => {
        const pinHint = hole.port_hints?.find((hint) => hint.startsWith("pin"))

        if (!pinHint) {
          throw new Error("Expected each panel interface hole to identify its pin")
        }

        return {
          pin: Number.parseInt(pinHint.slice(3), 10),
          x: hole.x,
          y: hole.y,
        }
      })
      .sort((left, right) => left.pin - right.pin)

    expect(renderedPadPositions).toEqual(expectedPadPositions)
  })

  test("exports all 24 logical pins without renumbering", async () => {
    const { PANEL_INTERFACE_PINS } = await import(
      "../../components/basic-oscillator-v4/panel-interface"
    )

    expect(PANEL_INTERFACE_PINS).toEqual(
      contract.pins.map(({ pin, net }) => ({ pin, net })),
    )
  })
})
