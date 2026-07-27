import type { ReactElement } from "react"
import type { ChipProps } from "tscircuit"

export const DAISY_SEED3_PIN_LABELS = {
  pin1: "D0",
  pin2: "D1",
  pin3: "D2",
  pin4: "D3",
  pin5: "D4",
  pin6: "D5",
  pin7: "D6",
  pin8: "D7",
  pin9: "D8",
  pin10: "D9",
  pin11: "D10",
  pin12: ["D11", "I2C1_SCL", "UART4_RX"],
  pin13: ["D12", "I2C1_SDA", "UART4_TX"],
  pin14: ["D13", "USART1_TX"],
  pin15: ["D14", "USART1_RX"],
  pin16: "AUDIO_IN_L",
  pin17: "AUDIO_IN_R",
  pin18: "AUDIO_OUT_L",
  pin19: "AUDIO_OUT_R",
  pin20: "AGND",
  pin21: "V3V3A",
  pin22: ["A0", "D15"],
  pin23: ["A1", "D16"],
  pin24: ["A2", "D17"],
  pin25: ["A3", "D18"],
  pin26: ["A4", "D19"],
  pin27: ["A5", "D20"],
  pin28: ["A6", "D21"],
  pin29: ["A7", "D22"],
  pin30: ["A8", "D23"],
  pin31: ["A9", "D24"],
  pin32: ["A10", "D25"],
  pin33: "D26",
  pin34: "D27",
  pin35: ["A11", "D28"],
  pin36: "D29",
  pin37: "D30",
  pin38: "V3V3D",
  pin39: "VIN",
  // The official PDF calls this DGND; the companion CSV calls the same pin GND.
  pin40: ["DGND", "GND"],
} as const satisfies Readonly<Record<string, string | readonly string[]>>

export type DaisySeed3SocketProps = ChipProps<typeof DAISY_SEED3_PIN_LABELS>

const ROW_SPACING = 15.24
const PIN_PITCH = 2.54

function DaisySeed3SocketFootprint(): ReactElement {
  return (
    <footprint>
      {Array.from({ length: 20 }, (_, index) => (
        <platedhole
          // @ts-ignore tscircuit's custom JSX types omit React's key prop.
          key={`left-${index}`}
          shape="circle"
          holeDiameter="1mm"
          outerDiameter="1.7mm"
          pcbX={-ROW_SPACING / 2}
          pcbY={(19 / 2 - index) * PIN_PITCH}
          portHints={[`pin${index + 1}`]}
        />
      ))}
      {Array.from({ length: 20 }, (_, index) => (
        <platedhole
          // @ts-ignore tscircuit's custom JSX types omit React's key prop.
          key={`right-${index}`}
          shape="circle"
          holeDiameter="1mm"
          outerDiameter="1.7mm"
          pcbX={ROW_SPACING / 2}
          pcbY={(-19 / 2 + index) * PIN_PITCH}
          portHints={[`pin${index + 21}`]}
        />
      ))}
      <silkscreenrect pcbX={0} pcbY={0} width="18mm" height="51mm" />
      <silkscreentext text="DAISY SEED3" pcbX={0} pcbY={0} fontSize={1.5} />
      <silkscreentext
        text="1"
        pcbX={-ROW_SPACING / 2 - 2}
        pcbY={(19 / 2) * PIN_PITCH}
        fontSize={1}
      />
      <silkscreentext text="USB" pcbX={0} pcbY={24} fontSize={1} />
    </footprint>
  )
}

export function DaisySeed3Socket(
  props: DaisySeed3SocketProps,
): ReactElement {
  return (
    <chip
      {...props}
      pinLabels={DAISY_SEED3_PIN_LABELS}
      pinAttributes={{
        VIN: { requiresPower: true },
        AGND: { requiresGround: true },
        DGND: { requiresGround: true },
      }}
      footprint={<DaisySeed3SocketFootprint />}
      schWidth={4}
      schPinArrangement={{
        leftSide: {
          direction: "top-to-bottom",
          pins: Array.from({ length: 20 }, (_, index) => `pin${index + 1}`),
        },
        rightSide: {
          direction: "top-to-bottom",
          pins: Array.from({ length: 20 }, (_, index) => `pin${40 - index}`),
        },
      }}
    />
  )
}
