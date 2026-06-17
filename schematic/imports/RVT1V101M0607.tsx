import type { ChipProps } from "@tscircuit/props"

const pinLabels = {
  pin1: ["pin1"],
  pin2: ["pin2"]
} as const

export const RVT1V101M0607 = (props: ChipProps<typeof pinLabels>) => {
  return (
    <chip
      pinLabels={pinLabels}
      supplierPartNumbers={{
  "jlcpcb": [
    "C72478"
  ]
}}
      manufacturerPartNumber="RVT1V101M0607"
      footprint={<footprint>
        <smtpad portHints={["pin1"]} pcbX="-2.669921mm" pcbY="0mm" width="3.499993mm" height="1.1999976mm" shape="rect" />
<smtpad portHints={["pin2"]} pcbX="2.669921mm" pcbY="0mm" width="3.499993mm" height="1.1999976mm" shape="rect" />
<silkscreenpath route={[{"x":3.3555431999999428,"y":-0.7393432000001212},{"x":3.3756345999998985,"y":-3.375710799999979},{"x":-1.981250799999998,"y":-3.375710799999979},{"x":-3.3757107999998652,"y":-1.9812508000001117},{"x":-3.3623757999998816,"y":-0.6858254000001125}]} />
<silkscreenpath route={[{"x":3.3694370000000617,"y":0.707644000000073},{"x":3.376142600000094,"y":3.3761171999999533},{"x":-1.980056999999988,"y":3.3761171999999533},{"x":-3.37619339999992,"y":1.9799807999999075},{"x":-3.37619339999992,"y":0.6857491999999183}]} />
<silkscreentext text="{NAME}" pcbX="-0.008763mm" pcbY="4.374644mm" anchorAlignment="center" fontSize="1mm" />
<courtyardoutline outline={[{"x":-4.678362999999877,"y":3.6246439999999893},{"x":4.660837000000242,"y":3.6246439999999893},{"x":4.660837000000242,"y":-3.6317559999999958},{"x":-4.678362999999877,"y":-3.6317559999999958},{"x":-4.678362999999877,"y":3.6246439999999893}]} />
      </footprint>}
      cadModel={{
        objUrl: "https://modelcdn.tscircuit.com/easyeda_models/assets/C72478.obj?uuid=644b78ce0cd64ac4a97304a2c79953d0",
        stepUrl: "https://modelcdn.tscircuit.com/easyeda_models/assets/C72478.step?uuid=644b78ce0cd64ac4a97304a2c79953d0",
        pcbRotationOffset: 0,
        modelOriginPosition: { x: 0, y: 0, z: -0.001 },
      }}
      {...props}
    />
  )
}