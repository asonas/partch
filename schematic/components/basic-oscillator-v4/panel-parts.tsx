import type { ReactElement } from "react"
import type { ChipProps } from "tscircuit"

const potPinLabels = {
  pin1: "CCW",
  pin2: "WIPER",
  pin3: "CW",
  pin4: "FRAME1",
  pin5: "FRAME2",
} as const

export type PotRK09Props = ChipProps<typeof potPinLabels>

export function PotRK09(props: PotRK09Props): ReactElement {
  return (
    <chip
      {...props}
      manufacturerPartNumber="RK09D1130C1B"
      pinLabels={potPinLabels}
      footprint={
        <footprint>
          <platedhole
            shape="circle"
            holeDiameter="1mm"
            outerDiameter="1.8mm"
            pcbX={-7.5}
            pcbY={-2.5}
            portHints={["pin1"]}
          />
          <platedhole
            shape="circle"
            holeDiameter="1mm"
            outerDiameter="1.8mm"
            pcbX={-7.5}
            pcbY={0}
            portHints={["pin2"]}
          />
          <platedhole
            shape="circle"
            holeDiameter="1mm"
            outerDiameter="1.8mm"
            pcbX={-7.5}
            pcbY={2.5}
            portHints={["pin3"]}
          />
          <platedhole
            shape="pill"
            holeWidth="1.8mm"
            holeHeight="2.1mm"
            outerWidth="2.6mm"
            outerHeight="2.9mm"
            pcbX={-0.5}
            pcbY={-4.4}
            portHints={["pin4"]}
          />
          <platedhole
            shape="pill"
            holeWidth="1.8mm"
            holeHeight="2.1mm"
            outerWidth="2.6mm"
            outerHeight="2.9mm"
            pcbX={-0.5}
            pcbY={4.4}
            portHints={["pin5"]}
          />
          <silkscreenrect pcbX={-2} pcbY={0} width="11mm" height="9.8mm" />
        </footprint>
      }
      schPinArrangement={{
        leftSide: { direction: "top-to-bottom", pins: ["pin3", "pin2", "pin1"] },
        rightSide: { direction: "top-to-bottom", pins: ["pin4", "pin5"] },
      }}
    />
  )
}

const jackPinLabels = {
  pin1: "T",
  pin2: "R",
  pin3: "S",
} as const

export type ThonkiconnProps = ChipProps<typeof jackPinLabels> & {
  label?: string
}

export function Thonkiconn({ label, ...props }: ThonkiconnProps): ReactElement {
  return (
    <chip
      {...props}
      manufacturerPartNumber="PJ366ST"
      pinLabels={jackPinLabels}
      footprint={
        <footprint>
          <platedhole
            shape="pill"
            holeWidth="1.6mm"
            holeHeight="0.7mm"
            outerWidth="2.6mm"
            outerHeight="2.6mm"
            pcbX={0}
            pcbY={-4.92}
            portHints={["pin1"]}
          />
          <platedhole
            shape="pill"
            holeWidth="1.6mm"
            holeHeight="0.7mm"
            outerWidth="2.6mm"
            outerHeight="2.6mm"
            pcbX={0}
            pcbY={3.38}
            portHints={["pin2"]}
          />
          <platedhole
            shape="pill"
            holeWidth="1.6mm"
            holeHeight="0.7mm"
            outerWidth="3.1mm"
            outerHeight="2.1mm"
            pcbX={0}
            pcbY={6.48}
            portHints={["pin3"]}
          />
          <silkscreenrect pcbX={0} pcbY={-0.75} width="9mm" height="10.5mm" />
          <silkscreencircle pcbX={0} pcbY={0} radius="1.8mm" />
          {label ? <silkscreentext text={label} pcbX={0} pcbY={-7.6} fontSize={1.2} /> : null}
        </footprint>
      }
      schPinArrangement={{
        leftSide: { direction: "top-to-bottom", pins: ["pin1", "pin2", "pin3"] },
      }}
    />
  )
}

const statusLedPinLabels = {
  pin1: "ANODE",
  pin2: "CATHODE",
} as const

export type StatusLed3mmProps = ChipProps<typeof statusLedPinLabels>

export function StatusLed3mm(props: StatusLed3mmProps): ReactElement {
  return (
    <chip
      {...props}
      pinLabels={statusLedPinLabels}
      footprint={
        <footprint>
          <platedhole
            shape="circle"
            holeDiameter="0.9mm"
            outerDiameter="1.8mm"
            pcbX={-1.27}
            pcbY={0}
            portHints={["pin1"]}
          />
          <platedhole
            shape="circle"
            holeDiameter="0.9mm"
            outerDiameter="1.8mm"
            pcbX={1.27}
            pcbY={0}
            portHints={["pin2"]}
          />
          <silkscreencircle pcbX={0} pcbY={0} radius="1.5mm" />
          <silkscreentext text="+" pcbX={-2.2} pcbY={1.7} fontSize={1.2} />
        </footprint>
      }
      schPinArrangement={{
        leftSide: { direction: "top-to-bottom", pins: ["pin1", "pin2"] },
      }}
    />
  )
}
