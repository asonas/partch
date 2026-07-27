/// <reference types="bun-types" />

import { describe, expect, mock, test } from "bun:test"
import contract from "../../contracts/basic-oscillator-v4-panel-interface.json"
import { renderCircuit } from "./render-circuit"

describe("J_PANEL contract", () => {
  test("renders pads from the physical mapping", async () => {
    const contractWithSwappedCorners = structuredClone(contract)
    const thtBoard = contractWithSwappedCorners.physicalMapping.boards.tht
    const firstPad = thtBoard.pads.find(({ logicalPin }) => logicalPin === 1)!
    const lastPad = thtBoard.pads.find(({ logicalPin }) => logicalPin === 24)!
    ;[firstPad.row, lastPad.row] = [lastPad.row, firstPad.row]
    ;[firstPad.column, lastPad.column] = [lastPad.column, firstPad.column]
    thtBoard.toCommonFrontView = [[0, -1, 0], [1, 0, 0], [0, 0, 1]]
    contractWithSwappedCorners.physicalMapping.boards.smd.toCommonFrontView = [
      [-1, 0, 0],
      [0, 1, 0],
      [0, 0, 1],
    ]

    mock.module(
      "../../contracts/basic-oscillator-v4-panel-interface.json",
      () => ({ default: contractWithSwappedCorners }),
    )

    const { PanelInterfaceConnector } = await import(
      "../../components/basic-oscillator-v4/panel-interface"
    )
    const pitch = Number.parseFloat(
      contractWithSwappedCorners.connector.split("-").at(-1)!,
    )

    for (const [gender, board] of [
      ["female", contractWithSwappedCorners.physicalMapping.boards.tht],
      ["male", contractWithSwappedCorners.physicalMapping.boards.smd],
    ] as const) {
      const circuitJson = await renderCircuit(
        PanelInterfaceConnector({
          name: "J_PANEL",
          layer: "top",
          pcbX: 0,
          pcbY: 0,
          pcbRotation: 0,
          schX: 0,
          schY: 0,
          gender,
        }),
      )
      const rowCount = Math.max(...board.pads.map(({ row }) => row))
      const columnCount = Math.max(...board.pads.map(({ column }) => column))
      const [xTransform, yTransform] = board.toCommonFrontView
      const expectedPadPositions = board.pads
        .map(({ logicalPin, row, column }) => {
          const x = (column - (columnCount + 1) / 2) * pitch
          const y = ((rowCount - 1) / 2 - (row - 1)) * pitch

          return {
            pin: logicalPin,
            x: xTransform[0] * x + xTransform[1] * y + xTransform[2],
            y: yTransform[0] * x + yTransform[1] * y + yTransform[2],
          }
        })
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
    }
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
