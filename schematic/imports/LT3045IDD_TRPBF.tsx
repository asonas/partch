import type { ChipProps } from "@tscircuit/props"

const pinLabels = {
  pin1: ["IN1"],
  pin2: ["IN2"],
  pin3: ["pin3"],
  pin4: ["PG"],
  pin5: ["ILIM"],
  pin6: ["PGFB"],
  pin7: ["SET"],
  pin8: ["GND"],
  pin9: ["OUTS"],
  pin10: ["OUT"],
  pin11: ["EP"]
} as const

export const LT3045IDD_TRPBF = (props: ChipProps<typeof pinLabels>) => {
  return (
    <chip
      pinLabels={pinLabels}
      supplierPartNumbers={{
  "jlcpcb": [
    "C666584"
  ]
}}
      manufacturerPartNumber="LT3045IDD_TRPBF"
      footprint={<footprint>
        <smtpad portHints={["pin1"]} pcbX="-0.999998mm" pcbY="-1.407414mm" width="0.2800096mm" height="0.6649974mm" shape="rect" />
<smtpad portHints={["pin2"]} pcbX="-0.499872mm" pcbY="-1.407414mm" width="0.2800096mm" height="0.6649974mm" shape="rect" />
<smtpad portHints={["pin3"]} pcbX="0mm" pcbY="-1.407414mm" width="0.2800096mm" height="0.6649974mm" shape="rect" />
<smtpad portHints={["pin4"]} pcbX="0.500126mm" pcbY="-1.407414mm" width="0.2800096mm" height="0.6649974mm" shape="rect" />
<smtpad portHints={["pin5"]} pcbX="0.999998mm" pcbY="-1.407414mm" width="0.2800096mm" height="0.6649974mm" shape="rect" />
<smtpad portHints={["pin6"]} pcbX="0.999998mm" pcbY="1.407414mm" width="0.2800096mm" height="0.6649974mm" shape="rect" />
<smtpad portHints={["pin7"]} pcbX="0.500126mm" pcbY="1.407414mm" width="0.2800096mm" height="0.6649974mm" shape="rect" />
<smtpad portHints={["pin8"]} pcbX="0mm" pcbY="1.407414mm" width="0.2800096mm" height="0.6649974mm" shape="rect" />
<smtpad portHints={["pin9"]} pcbX="-0.499872mm" pcbY="1.407414mm" width="0.2800096mm" height="0.6649974mm" shape="rect" />
<smtpad portHints={["pin10"]} pcbX="-0.999998mm" pcbY="1.407414mm" width="0.2800096mm" height="0.6649974mm" shape="rect" />
<smtpad portHints={["pin11"]} pcbX="0mm" pcbY="0mm" width="2.3999952mm" height="1.499997mm" shape="rect" />
<silkscreenpath route={[{"x":-1.3305027999999766,"y":-1.5761969999999792},{"x":-1.5761970000000929,"y":-1.5761969999999792},{"x":-1.5761970000000929,"y":-1.5761969999999792},{"x":-1.5761970000000929,"y":1.5761970000000929},{"x":-1.5761970000000929,"y":1.5761970000000929},{"x":-1.3305027999999766,"y":1.5761970000000929}]} />
<silkscreenpath route={[{"x":1.3305027999998629,"y":-1.5761969999999792},{"x":1.5761969999998655,"y":-1.5761969999999792},{"x":1.5761969999998655,"y":-1.5761969999999792},{"x":1.5761969999998655,"y":1.5761970000000929},{"x":1.5761969999998655,"y":1.5761970000000929},{"x":1.3305027999998629,"y":1.5761970000000929}]} />
<silkscreenpath route={[{"x":-0.9250680000000102,"y":-2.040128000000095},{"x":-0.9276211778361585,"y":-2.0595213110495934},{"x":-0.935106716494488,"y":-2.077592999999979},{"x":-0.9470144888857703,"y":-2.0931115111142162},{"x":-0.9625330000001213,"y":-2.1050192835054986},{"x":-0.9806046889505069,"y":-2.112504822163828},{"x":-0.999998000000005,"y":-2.1150579999999763},{"x":-1.0193913110495032,"y":-2.112504822163828},{"x":-1.0374630000000025,"y":-2.1050192835054986},{"x":-1.0529815111143535,"y":-2.0931115111142162},{"x":-1.0648892835056358,"y":-2.077592999999979},{"x":-1.0723748221639653,"y":-2.0595213110495934},{"x":-1.0749280000001136,"y":-2.040128000000095},{"x":-1.0723748221639653,"y":-2.020734688950597},{"x":-1.0648892835056358,"y":-2.002662999999984},{"x":-1.0529815111143535,"y":-1.987144488885633},{"x":-1.0374630000000025,"y":-1.9752367164944644},{"x":-1.0193913110495032,"y":-1.967751177836135},{"x":-0.999998000000005,"y":-1.965197999999873},{"x":-0.9806046889505069,"y":-1.967751177836135},{"x":-0.9625330000001213,"y":-1.9752367164944644},{"x":-0.9470144888857703,"y":-1.987144488885633},{"x":-0.935106716494488,"y":-2.002662999999984},{"x":-0.9276211778361585,"y":-2.020734688950597},{"x":-0.9250680000000102,"y":-2.040128000000095}]} />
<silkscreentext text="{NAME}" pcbX="0mm" pcbY="2.7526mm" anchorAlignment="center" fontSize="1mm" />
<courtyardoutline outline={[{"x":-1.824799999999982,"y":2.0026000000000295},{"x":1.824799999999982,"y":2.0026000000000295},{"x":1.824799999999982,"y":-2.358199999999897},{"x":-1.824799999999982,"y":-2.358199999999897},{"x":-1.824799999999982,"y":2.0026000000000295}]} />
      </footprint>}
      cadModel={{
        objUrl: "https://modelcdn.tscircuit.com/easyeda_models/assets/C666584.obj?uuid=13841f002d554983a0934f40f62ce569",
        stepUrl: "https://modelcdn.tscircuit.com/easyeda_models/assets/C666584.step?uuid=13841f002d554983a0934f40f62ce569",
        pcbRotationOffset: 0,
        modelOriginPosition: { x: 0.0050000000000000044, y: 0, z: -0.9 },
      }}
      {...props}
    />
  )
}