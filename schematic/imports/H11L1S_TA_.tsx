import type { ChipProps } from "@tscircuit/props"

const pinLabels = {
  pin1: ["AN"],
  pin2: ["CAT"],
  pin3: ["NC"],
  pin4: ["VO"],
  pin5: ["GND"],
  pin6: ["VCC"]
} as const

export const H11L1S_TA_ = (props: ChipProps<typeof pinLabels>) => {
  return (
    <chip
      pinLabels={pinLabels}
      supplierPartNumbers={{
  "jlcpcb": [
    "C78589"
  ]
}}
      manufacturerPartNumber="H11L1S_TA_"
      footprint={<footprint>
        <smtpad portHints={["pin1"]} pcbX="-2.54mm" pcbY="-4.379976mm" width="1.4224mm" height="2.5999948mm" shape="rect" />
<smtpad portHints={["pin2"]} pcbX="0mm" pcbY="-4.379976mm" width="1.4224mm" height="2.5999948mm" shape="rect" />
<smtpad portHints={["pin3"]} pcbX="2.54mm" pcbY="-4.379976mm" width="1.4224mm" height="2.5999948mm" shape="rect" />
<smtpad portHints={["pin6"]} pcbX="-2.54mm" pcbY="4.379976mm" width="1.4224mm" height="2.5999948mm" shape="rect" />
<smtpad portHints={["pin5"]} pcbX="0mm" pcbY="4.379976mm" width="1.4224mm" height="2.5999948mm" shape="rect" />
<smtpad portHints={["pin4"]} pcbX="2.54mm" pcbY="4.379976mm" width="1.4224mm" height="2.5999948mm" shape="rect" />
<silkscreenpath route={[{"x":-3.646195400000124,"y":-2.8514040000000023},{"x":-3.646195400000124,"y":2.8514040000000023},{"x":3.6461954000000105,"y":2.8514040000000023},{"x":3.6461954000000105,"y":-2.8514040000000023},{"x":-3.646195400000124,"y":-2.8514040000000023}]} />
<silkscreentext text="{NAME}" pcbX="-0.1524mm" pcbY="6.6896mm" anchorAlignment="center" fontSize="1mm" />
<courtyardoutline outline={[{"x":-4.212400000000002,"y":5.939600000000041},{"x":3.907600000000002,"y":5.939600000000041},{"x":3.907600000000002,"y":-5.914199999999937},{"x":-4.212400000000002,"y":-5.914199999999937},{"x":-4.212400000000002,"y":5.939600000000041}]} />
      </footprint>}
      cadModel={{
        objUrl: "https://modelcdn.tscircuit.com/easyeda_models/assets/C78589.obj?uuid=649f7476429f4a0ebd63191266afb308",
        stepUrl: "https://modelcdn.tscircuit.com/easyeda_models/assets/C78589.step?uuid=649f7476429f4a0ebd63191266afb308",
        pcbRotationOffset: 90,
        modelOriginPosition: { x: 0, y: 0, z: -0.106348 },
      }}
      {...props}
    />
  )
}