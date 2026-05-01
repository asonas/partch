import type { ChipProps } from "@tscircuit/props"

const pinLabels = {
  pin1: ["pin1"],
  pin2: ["pin2"],
  pin3: ["pin3"],
  pin4: ["EH1"],
  pin5: ["EH2"]
} as const

export const RK09K1130AAU = (props: ChipProps<typeof pinLabels>) => {
  return (
    <chip
      pinLabels={pinLabels}
      supplierPartNumbers={{
  "jlcpcb": [
    "C202373"
  ]
}}
      manufacturerPartNumber="RK09K1130AAU"
      footprint={<footprint>
        <platedhole  portHints={["pin1"]} pcbX="-2.499868mm" pcbY="-3.09999385mm" outerDiameter="1.6999966mm" holeDiameter="1.1000232mm" shape="circle" />
<platedhole  portHints={["pin2"]} pcbX="0mm" pcbY="-3.09999385mm" outerDiameter="1.6999966mm" holeDiameter="1.1000232mm" shape="circle" />
<platedhole  portHints={["pin3"]} pcbX="2.500122mm" pcbY="-3.09999385mm" outerDiameter="1.6999966mm" holeDiameter="1.1000232mm" shape="circle" />
<platedhole  portHints={["pin4"]} pcbX="4.99999mm" pcbY="3.89999215mm" holeWidth="1.999996mm" holeHeight="2.2999954mm" outerWidth="2.999994mm" outerHeight="3.2999934mm" shape="pill" />
<platedhole  portHints={["pin5"]} pcbX="-4.99999mm" pcbY="3.89999215mm" holeWidth="1.999996mm" holeHeight="2.2999954mm" outerWidth="2.999994mm" outerHeight="3.2999934mm" shape="pill" />
<silkscreenpath route={[{"x":4.859985199999983,"y":-2.6500074499999755},{"x":3.4582353999999214,"y":-2.6500074499999755}]} />
<silkscreenpath route={[{"x":4.899990199999934,"y":2.0218907500002388},{"x":4.899990199999934,"y":-2.5998678499997823}]} />
<silkscreenpath route={[{"x":-4.8999902000000475,"y":9.400158950000105},{"x":4.899990199999934,"y":9.400133550000078}]} />
<silkscreenpath route={[{"x":4.899990199999934,"y":9.400133550000078},{"x":4.899990199999934,"y":5.778372950000062}]} />
<silkscreenpath route={[{"x":-4.8999902000000475,"y":9.400133550000078},{"x":-4.8999902000000475,"y":5.778372950000062}]} />
<silkscreenpath route={[{"x":-4.8999902000000475,"y":2.0218907500002388},{"x":-4.8999902000000475,"y":-2.5998678499997823}]} />
<silkscreenpath route={[{"x":-4.8999902000000475,"y":-2.5998678499997823},{"x":-3.498240399999986,"y":-2.5998678499997823}]} />
<silkscreenpath route={[{"x":-1.5817596000001686,"y":-2.5998678499997823},{"x":-0.9582404000000224,"y":-2.5998678499997823}]} />
<silkscreenpath route={[{"x":0.9582403999999087,"y":-2.5998678499997823},{"x":1.5817596000000549,"y":-2.5998678499997823}]} />
<silkscreenpath route={[{"x":-0.2540000000001328,"y":6.877126150000095},{"x":-0.2540000000001328,"y":5.353126150000094},{"x":0.2540000000000191,"y":5.353126150000094},{"x":0.2540000000000191,"y":6.877126150000095}]} />
<silkscreentext text="{NAME}" pcbX="0.0127mm" pcbY="10.41814215mm" anchorAlignment="center" fontSize="1mm" />
<courtyardoutline outline={[{"x":-5.939600000000155,"y":9.668142150000108},{"x":5.964999999999918,"y":9.668142150000108},{"x":5.964999999999918,"y":-4.243057850000014},{"x":-5.939600000000155,"y":-4.243057850000014},{"x":-5.939600000000155,"y":9.668142150000108}]} />
      </footprint>}
      cadModel={{
        objUrl: "https://modelcdn.tscircuit.com/easyeda_models/assets/C202373.obj?uuid=79487e1c3ed7449a9e8514c173d4ad60",
        stepUrl: "https://modelcdn.tscircuit.com/easyeda_models/assets/C202373.step?uuid=79487e1c3ed7449a9e8514c173d4ad60",
        pcbRotationOffset: 0,
        modelOriginPosition: { x: -0.00002799999999991698, y: -3.5104991999999666, z: -0.10000739999999952 },
      }}
      {...props}
    />
  )
}