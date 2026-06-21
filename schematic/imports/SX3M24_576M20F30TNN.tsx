import type { ChipProps } from "@tscircuit/props"

const pinLabels = {
  pin1: ["TRI_STATE"],
  pin2: ["GND"],
  pin3: ["OUT"],
  pin4: ["VDD"]
} as const

export const SX3M24_576M20F30TNN = (props: ChipProps<typeof pinLabels>) => {
  return (
    <chip
      pinLabels={pinLabels}
      supplierPartNumbers={{
  "jlcpcb": [
    "C2901574"
  ]
}}
      manufacturerPartNumber="SX3M24_576M20F30TNN"
      footprint={<footprint>
        <smtpad portHints={["pin1"]} pcbX="-1.100074mm" pcbY="-0.87503mm" width="1.3999972mm" height="1.1999976mm" shape="rect" />
<smtpad portHints={["pin2"]} pcbX="1.100074mm" pcbY="-0.87503mm" width="1.3999972mm" height="1.1999976mm" shape="rect" />
<smtpad portHints={["pin3"]} pcbX="1.100074mm" pcbY="0.87503mm" width="1.3999972mm" height="1.1999976mm" shape="rect" />
<smtpad portHints={["pin4"]} pcbX="-1.100074mm" pcbY="0.87503mm" width="1.3999972mm" height="1.1999976mm" shape="rect" />
<silkscreenpath route={[{"x":-2.029459999999972,"y":1.7213071999999556},{"x":-2.029459999999972,"y":-1.6786859999999706},{"x":2.070531800000026,"y":-1.6786859999999706},{"x":2.070531800000026,"y":1.7213071999999556},{"x":-2.029459999999972,"y":1.7213071999999556}]} />
<silkscreenpath route={[{"x":-2.286000000000058,"y":-1.396872999999914},{"x":-2.286000000000058,"y":-1.9048729999999523},{"x":-1.7780000000001337,"y":-1.9048729999999523}]} />
<silkscreentext text="{NAME}" pcbX="-0.1016mm" pcbY="2.727454mm" anchorAlignment="center" fontSize="1mm" />
<courtyardoutline outline={[{"x":-2.536000000000058,"y":1.9774540000000798},{"x":2.3327999999999065,"y":1.9774540000000798},{"x":2.3327999999999065,"y":-2.154745999999932},{"x":-2.536000000000058,"y":-2.154745999999932},{"x":-2.536000000000058,"y":1.9774540000000798}]} />
      </footprint>}
      cadModel={{
        objUrl: "https://modelcdn.tscircuit.com/easyeda_models/assets/C2901574.obj?uuid=3d8e5f33629249f9a4089449c02742d4",
        stepUrl: "https://modelcdn.tscircuit.com/easyeda_models/assets/C2901574.step?uuid=3d8e5f33629249f9a4089449c02742d4",
        pcbRotationOffset: 0,
        modelOriginPosition: { x: 0, y: -0.000012700000070253736, z: -0.01 },
      }}
      {...props}
    />
  )
}