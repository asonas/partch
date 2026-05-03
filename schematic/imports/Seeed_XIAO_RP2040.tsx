// Seeed Studio XIAO RP2040 — vertical (L-socket) mount footprint
//
// Mechanical assembly:
//   1. Solder two 1x7 right-angle female pin sockets (e.g. Akizuki
//      g112984, 1x10 cut to 1x7) onto the main PCB at the 14 PTH pads
//      defined below. Socket bodies sit ABOVE the PCB; their leads go
//      INTO these PTH.
//   2. Solder straight 1x7 male pin headers onto the XIAO RP2040
//      castellated pads (one per long edge, 14 pins total).
//   3. Insert the XIAO into the L-sockets so the XIAO PCB stands
//      perpendicular to the main PCB, with USB-C connector pointing
//      +Z (toward panel).
//
// PCB pad layout (matches XIAO row pitch so direct soldering also works):
//   - 14 PTH at 2.54mm pitch, 17.78mm row spacing (pads at X = ±8.89mm)
//   - Pins centred along Y, span 6 x 2.54 = 15.24mm (Y = -7.62..+7.62)
//
// L-socket body footprint (silkscreen guidance):
//   - Body length 25.9mm along Y, thickness 2.5mm along X, height 8.5mm
//   - Body extends OUTWARD from the row of holes (i.e. body of left
//     socket sits at X < -8.89, body of right socket at X > +8.89)
//
// Pin numbering follows the standard DIP convention: pin1 top-left
// (USB-C at +Y in flat-mount frame), going CCW. Labels match Partch's
// wiring convention from CLAUDE.md (USB-C up: left column D0..D6,
// right column V5, GND, V3_3, D10, D9, D8, D7).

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

          {/* === L-socket body outlines (Akizuki g112984 1x7 cut from 1x10)
                Body 25.9mm along Y, 2.5mm thick along X, sitting OUTSIDE
                the pad row (away from XIAO body which spans the centre). */}
          {/* Left L-socket body: X = -11.39 .. -8.89 (2.5mm thick) */}
          <silkscreenpath route={[
            { x: -11.39, y: -9.0 },
            { x:  -8.89, y: -9.0 },
            { x:  -8.89, y:  9.0 },
            { x: -11.39, y:  9.0 },
            { x: -11.39, y: -9.0 },
          ]} />
          {/* Right L-socket body: X = +8.89 .. +11.39 */}
          <silkscreenpath route={[
            { x:   8.89, y: -9.0 },
            { x:  11.39, y: -9.0 },
            { x:  11.39, y:  9.0 },
            { x:   8.89, y:  9.0 },
            { x:   8.89, y: -9.0 },
          ]} />

          {/* === XIAO PCB outline (standing up perpendicular to main PCB,
                shown as ghost in plan view between the two sockets) === */}
          <silkscreenpath route={[
            { x: -8.75, y:  10.5 },
            { x:  8.75, y:  10.5 },
            { x:  8.75, y: -10.5 },
            { x: -8.75, y: -10.5 },
            { x: -8.75, y:  10.5 },
          ]} />

          {/* === USB-C exit direction marker (USB-C points +Z out of page) === */}
          <silkscreentext text="USB-C ^Z" pcbX="0mm" pcbY="12.5mm" anchorAlignment="center" fontSize="0.8mm" />

          {/* === Pin-1 marker (top-left) === */}
          <silkscreenpath route={[
            { x: -12.5, y:  8.5 },
            { x: -13.0, y:  7.62 },
            { x: -12.5, y:  6.75 },
          ]} />

          {/* === Silkscreen part name === */}
          <silkscreentext text="XIAO" pcbX="0mm" pcbY="0mm" anchorAlignment="center" fontSize="2mm" />

          {/* === Courtyard (L-socket bodies span 25.9mm Y when full 1x10,
                ~18mm when cut to 1x7). Sized with small margin. === */}
          <courtyardoutline outline={[
            { x: -12.0, y:  9.5 },
            { x:  12.0, y:  9.5 },
            { x:  12.0, y: -9.5 },
            { x: -12.0, y: -9.5 },
            { x: -12.0, y:  9.5 },
          ]} />
        </footprint>
      }
      {...props}
    />
  )
}
