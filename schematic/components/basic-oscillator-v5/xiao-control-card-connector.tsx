import type { ReactElement } from "react"
import type { ChipProps } from "tscircuit"
import contract from "../../contracts/basic-oscillator-v5-xiao-control-card.json"

export const XIAO_CONTROL_CARD_PINS = contract.pins

const pinLabels = {
  pin1: "RACK_5V_A",
  pin2: "RACK_5V_B",
  pin3: "DGND_A",
  pin4: "DGND_B",
  pin5: "XIAO_TX",
  pin6: "XIAO_RX",
} as const

export type XiaoControlCardConnectorProps = ChipProps &
  Required<Pick<ChipProps, "name" | "layer" | "pcbX" | "pcbY">> & {
    gender: "female" | "male"
  }

export function XiaoControlCardConnector({
  gender,
  ...props
}: XiaoControlCardConnectorProps): ReactElement {
  const pitch = contract.interfaceSocket.pitchMm

  return (
    <chip
      {...props}
      pinLabels={pinLabels}
      footprint={
        <footprint>
          {contract.pins.map(({ pin }) => {
            const row = Math.floor((pin - 1) / 3)
            const column = (pin - 1) % 3

            return (
              <platedhole
                // @ts-ignore tscircuit's custom JSX types omit React's key prop.
                key={pin}
                shape={pin === 1 ? "circular_hole_with_rect_pad" : "circle"}
                rectPadWidth={pin === 1 ? "1.8mm" : undefined}
                rectPadHeight={pin === 1 ? "1.8mm" : undefined}
                holeDiameter={gender === "female" ? "1mm" : "1.1mm"}
                outerDiameter="1.8mm"
                pcbX={(column - 1) * pitch}
                pcbY={(0.5 - row) * pitch}
                portHints={[`pin${pin}`]}
              />
            )
          })}
          <silkscreenrect width="8.6mm" height="5.6mm" />
          <silkscreentext text="1" pcbX={-3.9} pcbY={2.4} fontSize={0.8} />
          <silkscreentext text="PANEL" pcbX={0} pcbY={-3.6} fontSize={0.8} />
        </footprint>
      }
      schPinArrangement={{
        leftSide: { direction: "top-to-bottom", pins: ["pin1", "pin3", "pin5"] },
        rightSide: { direction: "top-to-bottom", pins: ["pin2", "pin4", "pin6"] },
      }}
    />
  )
}
