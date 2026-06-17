import type { ChipProps } from "@tscircuit/props"

const pinLabels = {
  pin1: ["pin1"],
  pin2: ["pin2"]
} as const

export const SWPA8040S330MT = (props: ChipProps<typeof pinLabels>) => {
  return (
    <chip
      pinLabels={pinLabels}
      supplierPartNumbers={{
  "jlcpcb": [
    "C83467"
  ]
}}
      manufacturerPartNumber="SWPA8040S330MT"
      footprint={<footprint>
        <smtpad portHints={["pin1"]} pcbX="-2.900045mm" pcbY="0mm" width="4.1999916mm" height="8.200009mm" shape="rect" />
<smtpad portHints={["pin2"]} pcbX="2.900045mm" pcbY="0mm" width="4.1999916mm" height="8.200009mm" shape="rect" />
<silkscreenpath route={[{"x":-4.150004399999943,"y":4.450029200000017},{"x":4.150004399999943,"y":4.450003799999877}]} />
<silkscreenpath route={[{"x":-4.150004399999943,"y":-4.45000379999999},{"x":4.150004399999943,"y":-4.450029200000017}]} />
<silkscreenpath route={[{"x":-4.150004399999943,"y":4.450029200000017},{"x":-4.150004399999943,"y":4.331131800000094}]} />
<silkscreenpath route={[{"x":-4.150004399999943,"y":-4.33113179999998},{"x":-4.150004399999943,"y":-4.45000379999999}]} />
<silkscreenpath route={[{"x":4.150004399999943,"y":-4.450029200000017},{"x":4.150004399999943,"y":-4.33113179999998}]} />
<silkscreenpath route={[{"x":4.150004399999943,"y":4.331131800000094},{"x":4.150004399999943,"y":4.450003799999877}]} />
<silkscreentext text="{NAME}" pcbX="-0.001397mm" pcbY="5.445mm" anchorAlignment="center" fontSize="1mm" />
<courtyardoutline outline={[{"x":-5.255196999999953,"y":4.69500000000005},{"x":5.252402999999958,"y":4.69500000000005},{"x":5.252402999999958,"y":-4.694999999999936},{"x":-5.255196999999953,"y":-4.694999999999936},{"x":-5.255196999999953,"y":4.69500000000005}]} />
      </footprint>}
      cadModel={{
        objUrl: "https://modelcdn.tscircuit.com/easyeda_models/assets/C83467.obj?uuid=6dd7f26bae554279b6f5912a8916ae99",
        stepUrl: "https://modelcdn.tscircuit.com/easyeda_models/assets/C83467.step?uuid=6dd7f26bae554279b6f5912a8916ae99",
        pcbRotationOffset: 0,
        modelOriginPosition: { x: 0, y: 0.00004999999999988347, z: 0 },
      }}
      {...props}
    />
  )
}