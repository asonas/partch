import type { ReactElement } from "react"
import type { ChipProps } from "tscircuit"

export const XIAO_RP2350_PIN_LABELS = {
  pin1: ["D0", "GPIO26"],
  pin2: ["D1", "GPIO27"],
  pin3: ["D2", "GPIO28"],
  pin4: ["D3", "GPIO5"],
  pin5: ["D4", "GPIO6", "SDA"],
  pin6: ["D5", "GPIO7", "SCL"],
  pin7: ["D6", "GPIO0", "TX"],
  pin8: ["D7", "GPIO1", "RX"],
  pin9: ["D8", "GPIO2"],
  pin10: ["D9", "GPIO4"],
  pin11: ["D10", "GPIO3"],
  pin12: ["V3V3", "VCC_3V3"],
  pin13: ["GND"],
  pin14: ["V5", "VBUS"],
  pin15: ["BAT"],
  pin16: ["BAT_GND"],
} as const

// Rotated from Seeed's official XIAO-RP2350-DIP footprint so USB faces +Y.
export const XIAO_RP2350_BAT_CONTACTS = {
  BAT: { x: 1, y: -6.33 },
  BAT_GND: { x: -1, y: -6.33 },
} as const

export function XiaoRp2350Socket(
  props: ChipProps<typeof XIAO_RP2350_PIN_LABELS>,
): ReactElement {
  return (
    <chip
      {...props}
      manufacturerPartNumber="Seeed Studio XIAO RP2350"
      pinLabels={XIAO_RP2350_PIN_LABELS}
      footprint={
        <footprint>
          {Array.from({ length: 7 }, (_, index) => (
            <platedhole
              // @ts-ignore tscircuit's custom JSX types omit React's key prop.
              key={`left-${index}`}
              shape={index === 0 ? "circular_hole_with_rect_pad" : "circle"}
              rectPadWidth={index === 0 ? "1.7mm" : undefined}
              rectPadHeight={index === 0 ? "1.7mm" : undefined}
              holeDiameter="1mm"
              outerDiameter="1.7mm"
              pcbX={-8.89}
              pcbY={7.62 - index * 2.54}
              portHints={[`pin${index + 1}`]}
            />
          ))}
          {Array.from({ length: 7 }, (_, index) => (
            <platedhole
              // @ts-ignore tscircuit's custom JSX types omit React's key prop.
              key={`right-${index}`}
              shape="circle"
              holeDiameter="1mm"
              outerDiameter="1.7mm"
              pcbX={8.89}
              pcbY={-7.62 + index * 2.54}
              portHints={[`pin${index + 8}`]}
            />
          ))}
          <smtpad shape="rect" width="1.1mm" height="1.6mm" pcbX={XIAO_RP2350_BAT_CONTACTS.BAT.x} pcbY={XIAO_RP2350_BAT_CONTACTS.BAT.y} portHints={["pin15"]} />
          <smtpad shape="rect" width="1.1mm" height="1.6mm" pcbX={XIAO_RP2350_BAT_CONTACTS.BAT_GND.x} pcbY={XIAO_RP2350_BAT_CONTACTS.BAT_GND.y} portHints={["pin16"]} />
          <silkscreenrect width="21mm" height="17.5mm" />
          <silkscreentext text="XIAO RP2350 ONLY" pcbX={0} pcbY={10.2} fontSize={1} />
          <silkscreentext text="USB" pcbX={0} pcbY={7.4} fontSize={0.8} />
          <silkscreentext text="BAT" pcbX={1} pcbY={-4.8} fontSize={0.65} />
          <silkscreentext text="GND" pcbX={-1} pcbY={-4.8} fontSize={0.65} />
        </footprint>
      }
    />
  )
}
