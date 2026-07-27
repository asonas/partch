import type { ReactElement } from "react"
import type { ChipProps } from "tscircuit"
import contract from "../../contracts/basic-oscillator-v4-panel-interface.json"

export type PanelInterfacePin = {
  pin: number
  net: string
}

export const PANEL_INTERFACE_PINS: readonly PanelInterfacePin[] = contract.pins.map(
  ({ pin, net }) => ({ pin, net }),
)

const pinLabels = Object.fromEntries(
  PANEL_INTERFACE_PINS.map(({ pin, net }) => [`pin${pin}`, net]),
)

export type PanelInterfaceConnectorProps = ChipProps &
  Required<
    Pick<
      ChipProps,
      "name" | "layer" | "pcbX" | "pcbY" | "pcbRotation" | "schX" | "schY"
    >
  > & {
    gender: "male" | "female"
  }

const footprint = (
  <footprint>
    {PANEL_INTERFACE_PINS.map(({ pin }) => {
      const row = Math.floor((pin - 1) / 2)
      const column = (pin - 1) % 2
      return (
        <platedhole
          // @ts-ignore tscircuit's custom JSX types omit React's key prop.
          key={pin}
          shape="circle"
          holeDiameter="1mm"
          outerDiameter="1.7mm"
          pcbX={(column - 0.5) * 2.54}
          pcbY={13.97 - row * 2.54}
          portHints={[`pin${pin}`]}
        />
      )
    })}
    <silkscreentext text="{NAME}" pcbX={0} pcbY={-16} fontSize={1} />
  </footprint>
)

export function PanelInterfaceConnector({
  gender,
  name,
  ...props
}: PanelInterfaceConnectorProps): ReactElement {
  return (
    <chip
      {...props}
      name={`${name}_${gender}`}
      pinLabels={pinLabels}
      footprint={footprint}
    />
  )
}
