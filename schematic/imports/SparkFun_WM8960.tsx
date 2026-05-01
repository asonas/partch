// SparkFun Audio Codec Breakout — WM8960
//
// Custom footprint matching the actual breakout dimensions:
//   - Board: 25.4mm (W) × 40.64mm (L)
//   - Two 1×16 pin headers, 2.54mm pitch, inner X = ±10.16mm
//   - Pin 1 of each header is at the top (Y = +19.05mm)
//
// Pinout verified from SparkFun official board dimensions image
// (see docs/modules/module-a-spec.md §7.2).
//
// Pin numbering convention (tscircuit pin1..pin32):
//   Left header  L1..L16 → pin1..pin16  (top → bottom on left edge)
//   Right header R1..R16 → pin17..pin32 (top → bottom on right edge)

import type { ChipProps } from "@tscircuit/props"

const pinLabels = {
  // Left header (X = -10.16mm)
  pin1:  ["L1_GND"],
  pin2:  ["BCLK"],
  pin3:  ["DLRC"],
  pin4:  ["DDAT"],
  pin5:  ["ALRC"],
  pin6:  ["ADAT"],
  pin7:  ["SCL"],
  pin8:  ["SDA"],
  pin9:  ["V3_3"],
  pin10: ["L10_GND"],
  pin11: ["L11_GND"],
  pin12: ["SPKVDD"],
  pin13: ["VIN"],
  pin14: ["EN"],
  pin15: ["L15_GND"],
  pin16: ["L16_GND"],
  // Right header (X = +10.16mm)
  pin17: ["R1_GND"],
  pin18: ["RIN3"],
  pin19: ["RIN2"],
  pin20: ["RIN1"],
  pin21: ["LIN1"],
  pin22: ["LIN2"],
  pin23: ["LIN3"],
  pin24: ["MICB"],
  pin25: ["HPL"],
  pin26: ["OUT3"],
  pin27: ["HPR"],
  pin28: ["AVDD"],
  pin29: ["SL_P"],
  pin30: ["SL_N"],
  pin31: ["SR_P"],
  pin32: ["SR_N"],
} as const

export const SparkFun_WM8960 = (props: ChipProps<typeof pinLabels>) => {
  return (
    <chip
      pinLabels={pinLabels}
      manufacturerPartNumber="SparkFun_Audio_Codec_Breakout_WM8960"
      footprint={
        <footprint>
          {/* === Left header (pin1..pin16, X = -10.16mm) === */}
          <platedhole portHints={["pin1"]}  pcbX="-10.16mm" pcbY="19.05mm"  outerDiameter="1.7mm" holeDiameter="1.0mm" shape="circle" />
          <platedhole portHints={["pin2"]}  pcbX="-10.16mm" pcbY="16.51mm"  outerDiameter="1.7mm" holeDiameter="1.0mm" shape="circle" />
          <platedhole portHints={["pin3"]}  pcbX="-10.16mm" pcbY="13.97mm"  outerDiameter="1.7mm" holeDiameter="1.0mm" shape="circle" />
          <platedhole portHints={["pin4"]}  pcbX="-10.16mm" pcbY="11.43mm"  outerDiameter="1.7mm" holeDiameter="1.0mm" shape="circle" />
          <platedhole portHints={["pin5"]}  pcbX="-10.16mm" pcbY="8.89mm"   outerDiameter="1.7mm" holeDiameter="1.0mm" shape="circle" />
          <platedhole portHints={["pin6"]}  pcbX="-10.16mm" pcbY="6.35mm"   outerDiameter="1.7mm" holeDiameter="1.0mm" shape="circle" />
          <platedhole portHints={["pin7"]}  pcbX="-10.16mm" pcbY="3.81mm"   outerDiameter="1.7mm" holeDiameter="1.0mm" shape="circle" />
          <platedhole portHints={["pin8"]}  pcbX="-10.16mm" pcbY="1.27mm"   outerDiameter="1.7mm" holeDiameter="1.0mm" shape="circle" />
          <platedhole portHints={["pin9"]}  pcbX="-10.16mm" pcbY="-1.27mm"  outerDiameter="1.7mm" holeDiameter="1.0mm" shape="circle" />
          <platedhole portHints={["pin10"]} pcbX="-10.16mm" pcbY="-3.81mm"  outerDiameter="1.7mm" holeDiameter="1.0mm" shape="circle" />
          <platedhole portHints={["pin11"]} pcbX="-10.16mm" pcbY="-6.35mm"  outerDiameter="1.7mm" holeDiameter="1.0mm" shape="circle" />
          <platedhole portHints={["pin12"]} pcbX="-10.16mm" pcbY="-8.89mm"  outerDiameter="1.7mm" holeDiameter="1.0mm" shape="circle" />
          <platedhole portHints={["pin13"]} pcbX="-10.16mm" pcbY="-11.43mm" outerDiameter="1.7mm" holeDiameter="1.0mm" shape="circle" />
          <platedhole portHints={["pin14"]} pcbX="-10.16mm" pcbY="-13.97mm" outerDiameter="1.7mm" holeDiameter="1.0mm" shape="circle" />
          <platedhole portHints={["pin15"]} pcbX="-10.16mm" pcbY="-16.51mm" outerDiameter="1.7mm" holeDiameter="1.0mm" shape="circle" />
          <platedhole portHints={["pin16"]} pcbX="-10.16mm" pcbY="-19.05mm" outerDiameter="1.7mm" holeDiameter="1.0mm" shape="circle" />

          {/* === Right header (pin17..pin32, X = +10.16mm) === */}
          <platedhole portHints={["pin17"]} pcbX="10.16mm"  pcbY="19.05mm"  outerDiameter="1.7mm" holeDiameter="1.0mm" shape="circle" />
          <platedhole portHints={["pin18"]} pcbX="10.16mm"  pcbY="16.51mm"  outerDiameter="1.7mm" holeDiameter="1.0mm" shape="circle" />
          <platedhole portHints={["pin19"]} pcbX="10.16mm"  pcbY="13.97mm"  outerDiameter="1.7mm" holeDiameter="1.0mm" shape="circle" />
          <platedhole portHints={["pin20"]} pcbX="10.16mm"  pcbY="11.43mm"  outerDiameter="1.7mm" holeDiameter="1.0mm" shape="circle" />
          <platedhole portHints={["pin21"]} pcbX="10.16mm"  pcbY="8.89mm"   outerDiameter="1.7mm" holeDiameter="1.0mm" shape="circle" />
          <platedhole portHints={["pin22"]} pcbX="10.16mm"  pcbY="6.35mm"   outerDiameter="1.7mm" holeDiameter="1.0mm" shape="circle" />
          <platedhole portHints={["pin23"]} pcbX="10.16mm"  pcbY="3.81mm"   outerDiameter="1.7mm" holeDiameter="1.0mm" shape="circle" />
          <platedhole portHints={["pin24"]} pcbX="10.16mm"  pcbY="1.27mm"   outerDiameter="1.7mm" holeDiameter="1.0mm" shape="circle" />
          <platedhole portHints={["pin25"]} pcbX="10.16mm"  pcbY="-1.27mm"  outerDiameter="1.7mm" holeDiameter="1.0mm" shape="circle" />
          <platedhole portHints={["pin26"]} pcbX="10.16mm"  pcbY="-3.81mm"  outerDiameter="1.7mm" holeDiameter="1.0mm" shape="circle" />
          <platedhole portHints={["pin27"]} pcbX="10.16mm"  pcbY="-6.35mm"  outerDiameter="1.7mm" holeDiameter="1.0mm" shape="circle" />
          <platedhole portHints={["pin28"]} pcbX="10.16mm"  pcbY="-8.89mm"  outerDiameter="1.7mm" holeDiameter="1.0mm" shape="circle" />
          <platedhole portHints={["pin29"]} pcbX="10.16mm"  pcbY="-11.43mm" outerDiameter="1.7mm" holeDiameter="1.0mm" shape="circle" />
          <platedhole portHints={["pin30"]} pcbX="10.16mm"  pcbY="-13.97mm" outerDiameter="1.7mm" holeDiameter="1.0mm" shape="circle" />
          <platedhole portHints={["pin31"]} pcbX="10.16mm"  pcbY="-16.51mm" outerDiameter="1.7mm" holeDiameter="1.0mm" shape="circle" />
          <platedhole portHints={["pin32"]} pcbX="10.16mm"  pcbY="-19.05mm" outerDiameter="1.7mm" holeDiameter="1.0mm" shape="circle" />

          {/* === Silkscreen body outline (25.4 × 40.64 mm) === */}
          <silkscreenpath route={[
            { x: -12.7, y:  20.32 },
            { x:  12.7, y:  20.32 },
            { x:  12.7, y: -20.32 },
            { x: -12.7, y: -20.32 },
            { x: -12.7, y:  20.32 },
          ]} />

          {/* === Silkscreen pin-1 marker (top-left corner triangle) === */}
          <silkscreenpath route={[
            { x: -13.0, y:  20.0 },
            { x: -13.5, y:  19.5 },
            { x: -13.0, y:  19.0 },
          ]} />

          {/* === Silkscreen part name === */}
          <silkscreentext text="WM8960" pcbX="0mm" pcbY="0mm" anchorAlignment="center" fontSize="2mm" />

          {/* === Courtyard (slightly larger than the body) === */}
          <courtyardoutline outline={[
            { x: -13.5, y:  21.0 },
            { x:  13.5, y:  21.0 },
            { x:  13.5, y: -21.0 },
            { x: -13.5, y: -21.0 },
            { x: -13.5, y:  21.0 },
          ]} />
        </footprint>
      }
      {...props}
    />
  )
}
