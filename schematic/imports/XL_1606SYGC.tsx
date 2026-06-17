import type { LedProps } from "@tscircuit/props"

export const XL_1606SYGC = (props: LedProps) => {
  const { name = "LED1", ...restProps } = props

  return (
    <led
      name={name}
      supplierPartNumbers={{
  "jlcpcb": [
    "C965864"
  ]
}}
      manufacturerPartNumber="XL_1606SYGC"
      footprint={<footprint>
        <smtpad portHints={["pin2"]} pcbX="0.750062mm" pcbY="0mm" width="0.5999988mm" height="0.7999984mm" shape="rect" />
<smtpad portHints={["pin1"]} pcbX="-0.750062mm" pcbY="0mm" width="0.5999988mm" height="0.7999984mm" shape="rect" />
<silkscreenpath route={[{"x":-0.3505200000001878,"y":0.29971999999997934},{"x":0.2999993999999333,"y":0.2999993999999333}]} />
<silkscreenpath route={[{"x":0.2500122000000147,"y":-0.2999993999998196},{"x":-0.3299968000001172,"y":-0.2999993999998196}]} />
<silkscreenpath route={[{"x":-0.26923999999996795,"y":-0.29971999999986565},{"x":-0.26923999999996795,"y":0.29971999999997934}]} />
<silkscreenpath route={[{"x":-0.5899911999999858,"y":0.5700013999999101},{"x":-0.5892800000001444,"y":0.8102600000000848},{"x":0.5999987999999803,"y":0.8100059999999303},{"x":0.5999987999999803,"y":0.5400040000000672}]} />
<silkscreentext text="{NAME}" pcbX="0.0127mm" pcbY="1.8128mm" anchorAlignment="center" fontSize="1mm" />
<courtyardoutline outline={[{"x":-1.291400000000067,"y":1.0628000000000384},{"x":1.3168000000000575,"y":1.0628000000000384},{"x":1.3168000000000575,"y":-0.6563999999999623},{"x":-1.291400000000067,"y":-0.6563999999999623},{"x":-1.291400000000067,"y":1.0628000000000384}]} />
      </footprint>}
      cadModel={{
        objUrl: "https://modelcdn.tscircuit.com/easyeda_models/assets/C965864.obj?uuid=bb6a933487f0427981a313e9c6853f9b",
        stepUrl: "https://modelcdn.tscircuit.com/easyeda_models/assets/C965864.step?uuid=bb6a933487f0427981a313e9c6853f9b",
        pcbRotationOffset: 0,
        modelOriginPosition: { x: 0.000012700000070253736, y: 0.335009299999947, z: 0 },
      }}
      {...restProps}
    />
  )
}