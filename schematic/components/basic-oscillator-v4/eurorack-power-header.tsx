import type { ReactElement } from "react"
import type { ChipProps } from "tscircuit"

const EURORACK_POWER_PIN_LABELS = {
  pin1: "M12V_A",
  pin2: "M12V_B",
  pin3: "DGND_A",
  pin4: "DGND_B",
  pin5: "DGND_C",
  pin6: "DGND_D",
  pin7: "DGND_E",
  pin8: "DGND_F",
  pin9: "P12V_A",
  pin10: "P12V_B",
} as const

export type EurorackPowerHeaderProps = ChipProps<
  typeof EURORACK_POWER_PIN_LABELS
>

export function EurorackPowerHeader(
  props: EurorackPowerHeaderProps,
): ReactElement {
  return (
    <chip
      {...props}
      pinLabels={EURORACK_POWER_PIN_LABELS}
      pinAttributes={{
        M12V_A: { providesPower: true },
        P12V_A: { providesPower: true },
        DGND_A: { requiresGround: true },
      }}
      footprint={
        <footprint>
          {Array.from({ length: 5 }, (_, index) => (
            <platedhole
              // @ts-ignore tscircuit's custom JSX types omit React's key prop.
              key={`odd-${index}`}
              shape="circle"
              holeDiameter="1mm"
              outerDiameter="1.7mm"
              pcbX={-5.08 + index * 2.54}
              pcbY={-1.27}
              portHints={[`pin${index * 2 + 1}`]}
            />
          ))}
          {Array.from({ length: 5 }, (_, index) => (
            <platedhole
              // @ts-ignore tscircuit's custom JSX types omit React's key prop.
              key={`even-${index}`}
              shape="circle"
              holeDiameter="1mm"
              outerDiameter="1.7mm"
              pcbX={-5.08 + index * 2.54}
              pcbY={1.27}
              portHints={[`pin${index * 2 + 2}`]}
            />
          ))}
          <silkscreenrect pcbX={0} pcbY={0} width="13.5mm" height="6.5mm" />
          {/* IDC shroud keying notch: centered on the odd-pin row side
              (KiCad IDC-Header convention), so a standard Eurorack ribbon
              lands its red -12V stripe on the pin1/pin2 column. */}
          <silkscreenrect pcbX={0} pcbY={-3.65} width="4mm" height="0.8mm" />
          <silkscreentext text="-12V" pcbX={-5.08} pcbY={-4.5} fontSize={1} />
          <silkscreentext text="+12V" pcbX={5.08} pcbY={-4.5} fontSize={1} />
          <silkscreentext text="GND" pcbX={0} pcbY={4.5} fontSize={1} />
        </footprint>
      }
      schPinArrangement={{
        leftSide: {
          direction: "top-to-bottom",
          pins: ["pin9", "pin10", "pin1", "pin2"],
        },
        rightSide: {
          direction: "top-to-bottom",
          pins: ["pin3", "pin4", "pin5", "pin6", "pin7", "pin8"],
        },
      }}
    />
  )
}
