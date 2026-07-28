/// <reference types="bun-types" />

import { describe, expect, test } from "bun:test"
import type { AnyCircuitElement } from "tscircuit"
import BasicOscillatorV4PanelBoard from "../../basic-oscillator-v4-panel-pcb.circuit"
import { renderCircuit } from "./render-circuit"

type SourceChip = AnyCircuitElement & {
  type: "source_component"
  ftype: "simple_chip"
  name: string
  source_component_id: string
  manufacturer_part_number?: string
}

type SourceTraceElement = AnyCircuitElement & {
  type: "source_trace"
  display_name?: string
}

type PcbBoardElement = AnyCircuitElement & {
  type: "pcb_board"
  width: number
  height: number
  num_layers: number
}

type PcbComponentElement = AnyCircuitElement & {
  type: "pcb_component"
  source_component_id: string
  display_offset_y?: number | string
}

type PcbSilkscreenTextElement = AnyCircuitElement & {
  type: "pcb_silkscreen_text"
  text: string
}

type PcbSilkscreenCircleElement = AnyCircuitElement & {
  type: "pcb_silkscreen_circle"
  center: { x: number; y: number }
}

type PcbPlatedHoleElement = AnyCircuitElement & {
  type: "pcb_plated_hole"
  pcb_component_id: string
  shape: string
  x: number
  y: number
  outer_diameter?: number
  outer_width?: number
  outer_height?: number
}

type PcbComponentOutsideBoardErrorElement = AnyCircuitElement & {
  type: "pcb_component_outside_board_error"
}

type PcbFootprintOverlapErrorElement = AnyCircuitElement & {
  type: "pcb_footprint_overlap_error"
}

type SourceTraceNotConnectedErrorElement = AnyCircuitElement & {
  type: "source_trace_not_connected_error"
}

function sourceChipComponents(
  circuitJson: AnyCircuitElement[],
): SourceChip[] {
  return circuitJson.filter(
    (element): element is SourceChip =>
      element.type === "source_component" &&
      "ftype" in element &&
      element.ftype === "simple_chip",
  )
}

function sourceTraceElements(circuitJson: AnyCircuitElement[]): SourceTraceElement[] {
  return circuitJson.filter(
    (element): element is SourceTraceElement => element.type === "source_trace",
  )
}

function pcbComponents(circuitJson: AnyCircuitElement[]): PcbComponentElement[] {
  return circuitJson.filter(
    (element): element is PcbComponentElement => element.type === "pcb_component",
  )
}

function pcbSilkscreenTexts(
  circuitJson: AnyCircuitElement[],
): PcbSilkscreenTextElement[] {
  return circuitJson.filter(
    (element): element is PcbSilkscreenTextElement =>
      element.type === "pcb_silkscreen_text",
  )
}

function pcbSilkscreenCircles(
  circuitJson: AnyCircuitElement[],
): PcbSilkscreenCircleElement[] {
  return circuitJson.filter(
    (element): element is PcbSilkscreenCircleElement =>
      element.type === "pcb_silkscreen_circle",
  )
}

function componentOutsideBoardErrors(
  circuitJson: AnyCircuitElement[],
): PcbComponentOutsideBoardErrorElement[] {
  return circuitJson.filter(
    (element): element is PcbComponentOutsideBoardErrorElement =>
      element.type === "pcb_component_outside_board_error",
  )
}

function footprintOverlapErrors(
  circuitJson: AnyCircuitElement[],
): PcbFootprintOverlapErrorElement[] {
  return circuitJson.filter(
    (element): element is PcbFootprintOverlapErrorElement =>
      element.type === "pcb_footprint_overlap_error",
  )
}

function sourceTraceNotConnectedErrors(
  circuitJson: AnyCircuitElement[],
): SourceTraceNotConnectedErrorElement[] {
  return circuitJson.filter(
    (element): element is SourceTraceNotConnectedErrorElement =>
      element.type === "source_trace_not_connected_error",
  )
}

function componentNames(
  circuitJson: Awaited<ReturnType<typeof renderCircuit>>,
  pattern: RegExp,
): string[] {
  return sourceChipComponents(circuitJson)
    .map((component) => component.name)
    .filter((name): name is string => typeof name === "string" && pattern.test(name))
}

describe("Basic Oscillator v4 panel board", () => {
  test("renders the approved two-layer outline and panel component counts", async () => {
    const circuitJson = await renderCircuit(<BasicOscillatorV4PanelBoard />)
    const board = circuitJson.find(
      (element): element is PcbBoardElement => element.type === "pcb_board",
    )

    expect(board).toBeDefined()
    expect(board!.width).toBe(39)
    expect(board!.height).toBe(110)
    expect(board!.num_layers).toBe(2)
    expect(componentNames(circuitJson, /^VR[1-4]$/)).toHaveLength(4)
    expect(
      componentNames(circuitJson, /^J_(MIDI_IN|MIDI_THRU|AUDIO_L|AUDIO_R)$/),
    ).toHaveLength(4)
    expect(componentNames(circuitJson, /^LED_STATUS$/)).toHaveLength(1)
    expect(componentNames(circuitJson, /^J_PANEL_(female|male)$/)).toEqual([
      "J_PANEL_female",
    ])
  })

  test("contains only THT panel components", async () => {
    const circuitJson = await renderCircuit(<BasicOscillatorV4PanelBoard />)

    expect(
      circuitJson.filter((element) => element.type === "pcb_smtpad"),
    ).toHaveLength(0)
    expect(componentNames(circuitJson, /.*/).sort()).toEqual([
      "J_AUDIO_L",
      "J_AUDIO_R",
      "J_MIDI_IN",
      "J_MIDI_THRU",
      "J_PANEL_female",
      "LED_STATUS",
      "VR1",
      "VR2",
      "VR3",
      "VR4",
    ])
  })

  test("uses the v3-approved RK09D117000B potentiometer", async () => {
    const circuitJson = await renderCircuit(<BasicOscillatorV4PanelBoard />)
    const potentiometerPartNumbers = sourceChipComponents(circuitJson)
      .filter((component) => /^VR[1-4]$/.test(component.name))
      .map((component) => component.manufacturer_part_number)

    expect(potentiometerPartNumbers).toEqual([
      "RK09D117000B",
      "RK09D117000B",
      "RK09D117000B",
      "RK09D117000B",
    ])
  })

  test("routes every panel interface signal to its THT endpoint", async () => {
    const circuitJson = await renderCircuit(<BasicOscillatorV4PanelBoard />)
    const traceDisplays = sourceTraceElements(circuitJson).map(
      (trace) => trace.display_name ?? "",
    )

    expect(traceDisplays).toEqual(
      expect.arrayContaining([
        ".VR1 > .WIPER to .J_PANEL_female > .POT1",
        ".VR2 > .WIPER to .J_PANEL_female > .POT2",
        ".VR3 > .WIPER to .J_PANEL_female > .POT3",
        ".VR4 > .WIPER to .J_PANEL_female > .POT4",
        ".J_PANEL_female > .V3V3A to .VR1 > .CW",
        ".J_PANEL_female > .V3V3A to .VR2 > .CW",
        ".J_PANEL_female > .V3V3A to .VR3 > .CW",
        ".J_PANEL_female > .V3V3A to .VR4 > .CW",
        ".J_PANEL_female > .pin1 to .VR1 > .CCW",
        ".J_PANEL_female > .pin3 to .VR2 > .CCW",
        ".J_PANEL_female > .pin5 to .VR3 > .CCW",
        ".J_PANEL_female > .pin7 to .VR4 > .CCW",
        ".J_PANEL_female > .pin9 to .VR4 > .CCW",
        ".J_PANEL_female > .MIDI_IN_TIP to .J_MIDI_IN > .T",
        ".J_PANEL_female > .MIDI_IN_RING to .J_MIDI_IN > .R",
        ".J_PANEL_female > .MIDI_THRU_TIP to .J_MIDI_THRU > .T",
        ".J_PANEL_female > .MIDI_THRU_RING to .J_MIDI_THRU > .R",
        ".J_PANEL_female > .AUDIO_OUT_L to .J_AUDIO_L > .T",
        ".J_PANEL_female > .AUDIO_OUT_R to .J_AUDIO_R > .T",
        ".J_PANEL_female > .STATUS_LED to .LED_STATUS > .ANODE",
        ".J_PANEL_female > .pin11 to .J_MIDI_THRU > .S",
        ".J_PANEL_female > .pin13 to .LED_STATUS > .CATHODE",
        ".J_PANEL_female > .pin15 to .J_MIDI_THRU > .S",
        ".J_PANEL_female > .pin17 to .LED_STATUS > .CATHODE",
        ".J_PANEL_female > .pin23 to .LED_STATUS > .CATHODE",
        ".J_PANEL_female > .pin19 to .J_AUDIO_L > .S",
        ".J_PANEL_female > .pin21 to .J_AUDIO_R > .S",
        ".J_MIDI_IN > .S to net.MIDI_IN_SLEEVE",
      ]),
    )
    expect(traceDisplays).not.toEqual(
      expect.arrayContaining([
        ".J_MIDI_IN > .S to .J_PANEL_female > .AGND",
        ".J_MIDI_IN > .S to .J_PANEL_female > .DGND",
      ]),
    )
  })

  test("has no unresolved source trace port selectors", async () => {
    const circuitJson = await renderCircuit(<BasicOscillatorV4PanelBoard />)

    expect(sourceTraceNotConnectedErrors(circuitJson)).toHaveLength(0)
  })

  test("mounts every potentiometer terminals-down so the center detent points to 12 o'clock", async () => {
    const circuitJson = await renderCircuit(<BasicOscillatorV4PanelBoard />)
    const pcbComponentIdByName = new Map(
      sourceChipComponents(circuitJson).flatMap((source) =>
        pcbComponents(circuitJson)
          .filter(
            (pcb) => pcb.source_component_id === source.source_component_id,
          )
          .map((pcb) => [source.name, (pcb as { pcb_component_id?: string }).pcb_component_id] as const),
      ),
    )
    const platedHoles = circuitJson.filter(
      (element): element is PcbPlatedHoleElement =>
        element.type === "pcb_plated_hole",
    )

    for (const name of ["VR1", "VR2", "VR3", "VR4"]) {
      const holes = platedHoles.filter(
        (hole) => hole.pcb_component_id === pcbComponentIdByName.get(name),
      )
      const terminalHoles = holes.filter((hole) => hole.shape === "circle")
      const frameHoles = holes.filter((hole) => hole.shape !== "circle")

      expect(terminalHoles).toHaveLength(3)
      expect(frameHoles).toHaveLength(2)

      const terminalYs = terminalHoles.map((hole) => hole.y)
      const frameYs = frameHoles.map((hole) => hole.y)

      // Terminals form one horizontal row (RK09D terminal row).
      expect(Math.max(...terminalYs) - Math.min(...terminalYs)).toBeLessThan(
        0.01,
      )
      // The terminal row sits south of both snap-in frame legs.
      expect(Math.max(...terminalYs)).toBeLessThan(Math.min(...frameYs))
    }
  })

  test("keeps potentiometer copper clear of the J_PANEL socket housing", async () => {
    const circuitJson = await renderCircuit(<BasicOscillatorV4PanelBoard />)
    const pcbComponentIdByName = new Map(
      sourceChipComponents(circuitJson).flatMap((source) =>
        pcbComponents(circuitJson)
          .filter(
            (pcb) => pcb.source_component_id === source.source_component_id,
          )
          .map((pcb) => [source.name, (pcb as { pcb_component_id?: string }).pcb_component_id] as const),
      ),
    )
    const platedHoles = circuitJson.filter(
      (element): element is PcbPlatedHoleElement =>
        element.type === "pcb_plated_hole",
    )
    const socketHoles = platedHoles.filter(
      (hole) => hole.pcb_component_id === pcbComponentIdByName.get("J_PANEL_female"),
    )

    expect(socketHoles).toHaveLength(24)

    // The 2x12 socket housing overhangs the end pins by half a pitch.
    const housingOverhang = 1.27
    const housing = {
      minX: Math.min(...socketHoles.map((hole) => hole.x)) - housingOverhang,
      maxX: Math.max(...socketHoles.map((hole) => hole.x)) + housingOverhang,
      minY: Math.min(...socketHoles.map((hole) => hole.y)) - housingOverhang,
      maxY: Math.max(...socketHoles.map((hole) => hole.y)) + housingOverhang,
    }

    const intrusions: string[] = []
    for (const name of ["VR1", "VR2", "VR3", "VR4"]) {
      const holes = platedHoles.filter(
        (hole) => hole.pcb_component_id === pcbComponentIdByName.get(name),
      )
      expect(holes).toHaveLength(5)
      for (const hole of holes) {
        const halfWidth = (hole.outer_diameter ?? hole.outer_width ?? 0) / 2
        const halfHeight = (hole.outer_diameter ?? hole.outer_height ?? 0) / 2
        const overlaps =
          hole.x + halfWidth > housing.minX &&
          hole.x - halfWidth < housing.maxX &&
          hole.y + halfHeight > housing.minY &&
          hole.y - halfHeight < housing.maxY
        if (overlaps) {
          intrusions.push(`${name} hole at (${hole.x}, ${hole.y})`)
        }
      }
    }

    expect(intrusions).toEqual([])
  })

  test("keeps jack bodies clear of the J_PANEL socket solder joints", async () => {
    const circuitJson = await renderCircuit(<BasicOscillatorV4PanelBoard />)
    const pcbComponentIdByName = new Map(
      sourceChipComponents(circuitJson).flatMap((source) =>
        pcbComponents(circuitJson)
          .filter(
            (pcb) => pcb.source_component_id === source.source_component_id,
          )
          .map((pcb) => [source.name, (pcb as { pcb_component_id?: string }).pcb_component_id] as const),
      ),
    )
    const socketHoles = circuitJson.filter(
      (element): element is PcbPlatedHoleElement =>
        element.type === "pcb_plated_hole" &&
        element.pcb_component_id === pcbComponentIdByName.get("J_PANEL_female"),
    )
    const jackBodies = circuitJson.filter(
      (element): element is AnyCircuitElement & {
        type: "pcb_silkscreen_rect"
        pcb_component_id: string
        center: { x: number; y: number }
        width: number
        height: number
      } =>
        element.type === "pcb_silkscreen_rect" &&
        ["J_MIDI_IN", "J_MIDI_THRU", "J_AUDIO_L", "J_AUDIO_R"].some(
          (name) =>
            (element as { pcb_component_id?: string }).pcb_component_id ===
            pcbComponentIdByName.get(name),
        ),
    )

    expect(jackBodies).toHaveLength(4)

    // The socket pins protrude and are soldered on the jack (top) side, so
    // the jack body outline must not reach any socket pad.
    const collisions: string[] = []
    for (const body of jackBodies) {
      for (const hole of socketHoles) {
        const padRadius = (hole.outer_diameter ?? 0) / 2
        const overlaps =
          hole.x + padRadius > body.center.x - body.width / 2 &&
          hole.x - padRadius < body.center.x + body.width / 2 &&
          hole.y + padRadius > body.center.y - body.height / 2 &&
          hole.y - padRadius < body.center.y + body.height / 2
        if (overlaps) {
          collisions.push(
            `jack body at (${body.center.x}, ${body.center.y}) vs socket pad (${hole.x}, ${hole.y})`,
          )
        }
      }
    }

    expect(collisions).toEqual([])
  })

  test("keeps mounting, silkscreen, and functional placement bands on the panel", async () => {
    const circuitJson = await renderCircuit(<BasicOscillatorV4PanelBoard />)
    const componentNameById = new Map(
      sourceChipComponents(circuitJson).map((component) => [
        component.source_component_id,
        component.name,
      ]),
    )
    const componentYByName = new Map(
      pcbComponents(circuitJson).map((component) => [
          componentNameById.get(component.source_component_id),
          Number(component.display_offset_y),
        ]),
    )
    const silkscreenTexts = pcbSilkscreenTexts(circuitJson).map((text) => text.text)

    expect(
      circuitJson.filter((element) => element.type === "pcb_hole"),
    ).toHaveLength(4)
    expect(silkscreenTexts).toEqual(
      expect.arrayContaining([
        "POT 1",
        "POT 2",
        "POT 3",
        "POT 4",
        "MIDI IN",
        "MIDI THRU",
        "AUDIO L",
        "AUDIO R",
        "USB",
        "STATUS",
      ]),
    )
    expect(
      pcbSilkscreenCircles(circuitJson).filter(
        (circle) => circle.center.x === 13.73 && circle.center.y === 13.97,
      ),
    ).toHaveLength(1)
    expect(componentYByName.get("VR4")).toBeGreaterThan(
      componentYByName.get("J_MIDI_IN")!,
    )
    expect(componentYByName.get("J_MIDI_IN")).toBeGreaterThan(
      componentYByName.get("J_AUDIO_L")!,
    )
    expect(componentYByName.get("J_AUDIO_L")).toBeGreaterThan(
      componentYByName.get("LED_STATUS")!,
    )
    expect(componentOutsideBoardErrors(circuitJson)).toHaveLength(0)
    expect(footprintOverlapErrors(circuitJson)).toHaveLength(0)
  })
})
