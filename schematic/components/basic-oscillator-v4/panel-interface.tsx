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

type AffineMatrix = readonly [
  readonly [number, number, number],
  readonly [number, number, number],
  readonly [number, number, number],
]

function isAffineMatrix(matrix: readonly (readonly number[])[]): matrix is AffineMatrix {
  return (
    matrix.length === 3 &&
    matrix.every(
      (row) => row.length === 3 && row.every((value) => Number.isFinite(value)),
    )
  )
}

function getCommonFrontViewMatrix(board: PanelInterfaceBoard): AffineMatrix {
  const { coordinateSystem, matrixDirection } = contract.physicalMapping

  if (coordinateSystem !== "common-front-view") {
    throw new Error(`Unsupported panel interface coordinate system: ${coordinateSystem}`)
  }

  if (matrixDirection !== "board-pad-to-common-front-view") {
    throw new Error(`Unsupported panel interface matrix direction: ${matrixDirection}`)
  }

  if (!isAffineMatrix(board.toCommonFrontView)) {
    throw new Error("Panel interface transform must be a 3x3 affine matrix")
  }

  const [, , homogeneousRow] = board.toCommonFrontView
  if (
    homogeneousRow[0] !== 0 ||
    homogeneousRow[1] !== 0 ||
    homogeneousRow[2] !== 1
  ) {
    throw new Error("Panel interface transform must preserve affine coordinates")
  }

  return board.toCommonFrontView
}

function createFootprint(board: PanelInterfaceBoard): ReactElement {
  const rowCount = Math.max(...board.pads.map(({ row }) => row))
  const columnCount = Math.max(...board.pads.map(({ column }) => column))
  const [xTransform, yTransform] = getCommonFrontViewMatrix(board)

  return (
    <footprint>
      {board.pads.map(({ pad, logicalPin, row, column }) => {
        const localX = (column - (columnCount + 1) / 2) * connectorPitch
        const localY = ((rowCount - 1) / 2 - (row - 1)) * connectorPitch

        return (
          <platedhole
            // @ts-ignore tscircuit's custom JSX types omit React's key prop.
            key={pad}
            shape="circle"
            holeDiameter="1mm"
            outerDiameter="1.7mm"
            pcbX={xTransform[0] * localX + xTransform[1] * localY + xTransform[2]}
            pcbY={yTransform[0] * localX + yTransform[1] * localY + yTransform[2]}
            portHints={[`pin${logicalPin}`]}
          />
        )
      })}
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
