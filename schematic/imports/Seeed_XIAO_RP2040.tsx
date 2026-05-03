// Seeed Studio XIAO RP2040 — through-hole socketed footprint
//
// Based on Seeed Studio XIAO RP2040 v1.3 (docs/datasheets/Seeed-Studio-
// XIAO-RP2040-v1.3-schematic.pdf) and the standard XIAO mechanical
// footprint:
//   - Module body: 20.0mm (L) × 17.5mm (W)
//   - 14 castellated pads / through-hole pins (7 per long edge)
//   - Pin pitch: 2.54mm
//   - Row spacing (X centre-to-centre): 17.78mm  → pads at X = ±8.89mm
//   - Pins centred along Y, span 6 × 2.54 = 15.24mm  → Y = ±7.62..-7.62
//
// Pin numbering follows the standard DIP convention: pin1 top-left
// (USB-C at +Y), going CCW. Labels match Partch's wiring convention
// from CLAUDE.md (USB-C up: left column D0..D6, right column V5, GND,
// V3_3, D10, D9, D8, D7).

import type { ChipProps } from "@tscircuit/props"

const pinLabels = {
  pin1:  ["D0_ADC0", "D0", "GP26"],
  pin2:  ["D1_ADC1", "D1", "GP27"],
  pin3:  ["D2_ADC2", "D2", "GP28"],
  pin4:  ["D3_ADC3", "D3", "GP29"],
  pin5:  ["D4_SDA",  "D4", "GP6", "SDA"],
  pin6:  ["D5_SCL",  "D5", "GP7", "SCL"],
  pin7:  ["D6_DACDAT", "D6", "GP0", "TX"],
  pin8:  ["D7_RX",   "D7", "GP1", "RX"],
  pin9:  ["D8_BCLK", "D8", "GP2"],
  pin10: ["D9_ADCDAT", "D9", "GP4"],
  pin11: ["D10_LRCK", "D10", "GP3"],
  pin12: ["V3_3", "VCC_3V3"],
  pin13: ["GND"],
  pin14: ["V5", "VBUS", "VCC_5V"],
} as const

export const Seeed_XIAO_RP2040 = (props: ChipProps<typeof pinLabels>) => {
  return (
    <chip
      pinLabels={pinLabels}
      manufacturerPartNumber="Seeed_XIAO_RP2040"
      footprint={
        <footprint>
          {/* === Left header (pin1..pin7, X = -8.89mm, USB-C at +Y) === */}
          <platedhole portHints={["pin1"]} pcbX="-8.89mm" pcbY="7.62mm"  outerDiameter="1.7mm" holeDiameter="1.0mm" shape="circle" />
          <platedhole portHints={["pin2"]} pcbX="-8.89mm" pcbY="5.08mm"  outerDiameter="1.7mm" holeDiameter="1.0mm" shape="circle" />
          <platedhole portHints={["pin3"]} pcbX="-8.89mm" pcbY="2.54mm"  outerDiameter="1.7mm" holeDiameter="1.0mm" shape="circle" />
          <platedhole portHints={["pin4"]} pcbX="-8.89mm" pcbY="0mm"     outerDiameter="1.7mm" holeDiameter="1.0mm" shape="circle" />
          <platedhole portHints={["pin5"]} pcbX="-8.89mm" pcbY="-2.54mm" outerDiameter="1.7mm" holeDiameter="1.0mm" shape="circle" />
          <platedhole portHints={["pin6"]} pcbX="-8.89mm" pcbY="-5.08mm" outerDiameter="1.7mm" holeDiameter="1.0mm" shape="circle" />
          <platedhole portHints={["pin7"]} pcbX="-8.89mm" pcbY="-7.62mm" outerDiameter="1.7mm" holeDiameter="1.0mm" shape="circle" />

          {/* === Right header (pin8..pin14, X = +8.89mm) === */}
          <platedhole portHints={["pin8"]}  pcbX="8.89mm" pcbY="-7.62mm" outerDiameter="1.7mm" holeDiameter="1.0mm" shape="circle" />
          <platedhole portHints={["pin9"]}  pcbX="8.89mm" pcbY="-5.08mm" outerDiameter="1.7mm" holeDiameter="1.0mm" shape="circle" />
          <platedhole portHints={["pin10"]} pcbX="8.89mm" pcbY="-2.54mm" outerDiameter="1.7mm" holeDiameter="1.0mm" shape="circle" />
          <platedhole portHints={["pin11"]} pcbX="8.89mm" pcbY="0mm"     outerDiameter="1.7mm" holeDiameter="1.0mm" shape="circle" />
          <platedhole portHints={["pin12"]} pcbX="8.89mm" pcbY="2.54mm"  outerDiameter="1.7mm" holeDiameter="1.0mm" shape="circle" />
          <platedhole portHints={["pin13"]} pcbX="8.89mm" pcbY="5.08mm"  outerDiameter="1.7mm" holeDiameter="1.0mm" shape="circle" />
          <platedhole portHints={["pin14"]} pcbX="8.89mm" pcbY="7.62mm"  outerDiameter="1.7mm" holeDiameter="1.0mm" shape="circle" />

          {/* === Silkscreen body outline (20.0 × 17.5mm) === */}
          <silkscreenpath route={[
            { x: -8.75, y:  10.0 },
            { x:  8.75, y:  10.0 },
            { x:  8.75, y: -10.0 },
            { x: -8.75, y: -10.0 },
            { x: -8.75, y:  10.0 },
          ]} />

          {/* === USB-C edge marker (at +Y, where the connector overhangs) === */}
          <silkscreenpath route={[
            { x: -4.0, y: 11.5 },
            { x:  4.0, y: 11.5 },
          ]} />

          {/* === Pin-1 marker (top-left) === */}
          <silkscreenpath route={[
            { x: -10.5, y:  8.5 },
            { x: -11.0, y:  7.62 },
            { x: -10.5, y:  6.75 },
          ]} />

          {/* === Silkscreen part name === */}
          <silkscreentext text="XIAO" pcbX="0mm" pcbY="0mm" anchorAlignment="center" fontSize="2mm" />

          {/* === Courtyard (slightly larger than the body) === */}
          <courtyardoutline outline={[
            { x: -9.5, y:  11.0 },
            { x:  9.5, y:  11.0 },
            { x:  9.5, y: -11.0 },
            { x: -9.5, y: -11.0 },
            { x: -9.5, y:  11.0 },
          ]} />
        </footprint>
      }
      {...props}
    />
  )
}
