import type { ChipProps } from "@tscircuit/props"

const pinLabels = {
  pin1: ["CE"],
  pin2: ["pin2"],
  pin3: ["pin3"],
  pin4: ["GND"],
  pin5: ["pin5"],
  pin6: ["SCK"],
  pin7: ["pin7"],
  pin8: ["Vcc"],
  pin9: ["EP"]
} as const

export const IS25LP064D_JKLA3_TR = (props: ChipProps<typeof pinLabels>) => {
  return (
    <chip
      pinLabels={pinLabels}
      supplierPartNumbers={{
  "jlcpcb": [
    "C27531352"
  ]
}}
      manufacturerPartNumber="IS25LP064D_JKLA3_TR"
      footprint={<footprint>
        <smtpad portHints={["pin1"]} pcbX="-1.905mm" pcbY="-3.012694mm" width="0.5809996mm" height="1.2755118mm" radius="0.2904998mm" shape="pill" />
<smtpad portHints={["pin2"]} pcbX="-0.635mm" pcbY="-3.012694mm" width="0.5809996mm" height="1.2755118mm" radius="0.2904998mm" shape="pill" />
<smtpad portHints={["pin3"]} pcbX="0.635mm" pcbY="-3.012694mm" width="0.5809996mm" height="1.2755118mm" radius="0.2904998mm" shape="pill" />
<smtpad portHints={["pin4"]} pcbX="1.905mm" pcbY="-3.012694mm" width="0.5809996mm" height="1.2755118mm" radius="0.2904998mm" shape="pill" />
<smtpad portHints={["pin8"]} pcbX="-1.905mm" pcbY="3.012694mm" width="0.5809996mm" height="1.2755118mm" radius="0.2904998mm" shape="pill" />
<smtpad portHints={["pin7"]} pcbX="-0.635mm" pcbY="3.012694mm" width="0.5809996mm" height="1.2755118mm" radius="0.2904998mm" shape="pill" />
<smtpad portHints={["pin6"]} pcbX="0.635mm" pcbY="3.012694mm" width="0.5809996mm" height="1.2755118mm" radius="0.2904998mm" shape="pill" />
<smtpad portHints={["pin5"]} pcbX="1.905mm" pcbY="3.012694mm" width="0.5809996mm" height="1.2755118mm" radius="0.2904998mm" shape="pill" />
<smtpad portHints={["pin9"]} pcbX="0mm" pcbY="0mm" width="4.2999914mm" height="3.3999932mm" shape="rect" />
<silkscreenpath route={[{"x":-2.5761949999999842,"y":-3.0761939999999868},{"x":-2.5761949999999842,"y":3.0761939999999868}]} />
<silkscreenpath route={[{"x":2.5761949999999842,"y":3.0761939999999868},{"x":2.5761949999999842,"y":-3.0761939999999868}]} />
<silkscreenpath route={[{"x":-1.8049240000001419,"y":-3.950462000000016},{"x":-1.8083340070083977,"y":-3.97636357475767},{"x":-1.8183316416909747,"y":-4.000499999999988},{"x":-1.8342355817660518,"y":-4.021226418233937},{"x":-1.8549619999998868,"y":-4.037130358309014},{"x":-1.8790984252424323,"y":-4.047127992991591},{"x":-1.9050000000000864,"y":-4.0505379999999604},{"x":-1.9309015747577405,"y":-4.047127992991591},{"x":-1.9550380000000587,"y":-4.037130358309014},{"x":-1.975764418234121,"y":-4.021226418233937},{"x":-1.991668358309198,"y":-4.000499999999988},{"x":-2.001665992991775,"y":-3.97636357475767},{"x":-2.005076000000031,"y":-3.950462000000016},{"x":-2.001665992991775,"y":-3.924560425242362},{"x":-1.991668358309198,"y":-3.90042399999993},{"x":-1.975764418234121,"y":-3.8796975817659813},{"x":-1.9550380000000587,"y":-3.8637936416909042},{"x":-1.9309015747577405,"y":-3.8537960070083273},{"x":-1.9050000000000864,"y":-3.8503860000000714},{"x":-1.8790984252424323,"y":-3.8537960070083273},{"x":-1.8549619999998868,"y":-3.8637936416909042},{"x":-1.8342355817660518,"y":-3.8796975817659813},{"x":-1.8183316416909747,"y":-3.90042399999993},{"x":-1.8083340070083977,"y":-3.924560425242362},{"x":-1.8049240000001419,"y":-3.950462000000016}]} />
<silkscreentext text="{NAME}" pcbX="0.0127mm" pcbY="4.3528mm" anchorAlignment="center" fontSize="1mm" />
<courtyardoutline outline={[{"x":-2.815400000000068,"y":3.6027999999998883},{"x":2.8408000000000584,"y":3.6027999999998883},{"x":2.8408000000000584,"y":-4.3139999999999645},{"x":-2.815400000000068,"y":-4.3139999999999645},{"x":-2.815400000000068,"y":3.6027999999998883}]} />
      </footprint>}
      cadModel={{
        objUrl: "https://modelcdn.tscircuit.com/easyeda_models/assets/C27531352.obj?uuid=aeccbecea0df4df4a2a68061a89a4c8e",
        stepUrl: "https://modelcdn.tscircuit.com/easyeda_models/assets/C27531352.step?uuid=aeccbecea0df4df4a2a68061a89a4c8e",
        pcbRotationOffset: 90,
        modelOriginPosition: { x: 0, y: 0, z: 0 },
      }}
      {...props}
    />
  )
}