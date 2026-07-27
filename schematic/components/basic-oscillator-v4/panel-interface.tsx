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

const connectorPitch = Number.parseFloat(
  contract.connector.split("-").at(-1)!,
)

type PanelInterfaceBoard =
  (typeof contract.physicalMapping.boards)[keyof typeof contract.physicalMapping.boards]

function createFootprint(board: PanelInterfaceBoard): ReactElement {
  const rowCount = Math.max(...board.pads.map(({ row }) => row))
  const columnCount = Math.max(...board.pads.map(({ column }) => column))

  return (
    <footprint>
      {board.pads.map(({ pad, logicalPin, row, column }) => (
        <platedhole
          // @ts-ignore tscircuit's custom JSX types omit React's key prop.
          key={pad}
          shape="circle"
          holeDiameter="1mm"
          outerDiameter="1.7mm"
          pcbX={(column - (columnCount + 1) / 2) * connectorPitch}
          pcbY={((rowCount - 1) / 2 - (row - 1)) * connectorPitch}
          portHints={[`pin${logicalPin}`]}
        />
      ))}
      <silkscreentext text="{NAME}" pcbX={0} pcbY={-16} fontSize={1} />
    </footprint>
  )
}

const footprintsByGender = {
  female: createFootprint(contract.physicalMapping.boards.tht),
  male: createFootprint(contract.physicalMapping.boards.smd),
} as const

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
      footprint={footprintsByGender[gender]}
    />
  )
}
