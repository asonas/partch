import type { ChipProps } from "@tscircuit/props"

const pinLabels = {
  pin1: ["PGOOD"],
  pin2: ["FB_POS"],
  pin3: ["VIN"],
  pin4: ["GND"],
  pin5: ["CP"],
  pin6: ["pin6"],
  pin7: ["pin7"],
  pin8: ["pin8"],
  pin9: ["pin9"],
  pin10: ["C1_POS"],
  pin11: ["OUT_POS"],
  pin12: ["EN_POS"],
  pin13: ["EP"]
} as const

export const LM27762DSSR = (props: ChipProps<typeof pinLabels>) => {
  return (
    <chip
      pinLabels={pinLabels}
      supplierPartNumbers={{
  "jlcpcb": [
    "C473398"
  ]
}}
      manufacturerPartNumber="LM27762DSSR"
      footprint={<footprint>
        <smtpad portHints={["pin1"]} pcbX="-1.249934mm" pcbY="-0.9398mm" width="0.2794mm" height="0.50038mm" shape="rect" />
<smtpad portHints={["pin2"]} pcbX="-0.750062mm" pcbY="-0.9398mm" width="0.2794mm" height="0.50038mm" shape="rect" />
<smtpad portHints={["pin3"]} pcbX="-0.249936mm" pcbY="-0.9398mm" width="0.2794mm" height="0.50038mm" shape="rect" />
<smtpad portHints={["pin4"]} pcbX="0.249936mm" pcbY="-0.9398mm" width="0.2794mm" height="0.50038mm" shape="rect" />
<smtpad portHints={["pin5"]} pcbX="0.750062mm" pcbY="-0.9398mm" width="0.2794mm" height="0.50038mm" shape="rect" />
<smtpad portHints={["pin6"]} pcbX="1.249934mm" pcbY="-0.9398mm" width="0.2794mm" height="0.50038mm" shape="rect" />
<smtpad portHints={["pin12"]} pcbX="-1.249934mm" pcbY="0.9398mm" width="0.2794mm" height="0.50038mm" shape="rect" />
<smtpad portHints={["pin11"]} pcbX="-0.750062mm" pcbY="0.9398mm" width="0.2794mm" height="0.50038mm" shape="rect" />
<smtpad portHints={["pin10"]} pcbX="-0.249936mm" pcbY="0.9398mm" width="0.2794mm" height="0.50038mm" shape="rect" />
<smtpad portHints={["pin9"]} pcbX="0.249936mm" pcbY="0.9398mm" width="0.2794mm" height="0.50038mm" shape="rect" />
<smtpad portHints={["pin8"]} pcbX="0.750062mm" pcbY="0.9398mm" width="0.2794mm" height="0.50038mm" shape="rect" />
<smtpad portHints={["pin7"]} pcbX="1.249934mm" pcbY="0.9398mm" width="0.2794mm" height="0.50038mm" shape="rect" />
<smtpad portHints={["pin13"]} points={[{x: "-1.0499852mm", y: "0.4499864mm"}, {x: "-1.0499852mm", y: "0.2999994mm"}, {x: "-1.6999966mm", y: "0.2999994mm"}, {x: "-1.6999966mm", y: "0.0999998mm"}, {x: "-1.6999966mm", y: "0.0999998mm"}, {x: "-1.0499852mm", y: "0.0999998mm"}, {x: "-1.0499852mm", y: "-0.0999998mm"}, {x: "-1.6999966mm", y: "-0.0999998mm"}, {x: "-1.6999966mm", y: "-0.2999994mm"}, {x: "-1.0499852mm", y: "-0.2999994mm"}, {x: "-1.0499852mm", y: "-0.4500118mm"}, {x: "1.0500106mm", y: "-0.4500118mm"}, {x: "1.0500106mm", y: "-0.2999994mm"}, {x: "1.6999966mm", y: "-0.2999994mm"}, {x: "1.6999966mm", y: "-0.0999998mm"}, {x: "1.0500106mm", y: "-0.0999998mm"}, {x: "1.0500106mm", y: "0.0999998mm"}, {x: "1.6999966mm", y: "0.0999998mm"}, {x: "1.6999966mm", y: "0.2999994mm"}, {x: "1.0500106mm", y: "0.2999994mm"}, {x: "1.0500106mm", y: "0.4499864mm"}]} shape="polygon" />
<silkscreenpath route={[{"x":1.5494000000000057,"y":-0.5722112000000124},{"x":1.5494000000000057,"y":-1.3970000000000056},{"x":-1.5494000000000057,"y":-1.3970000000000056},{"x":-1.5494000000000057,"y":-0.5722112000000124}]} />
<silkscreenpath route={[{"x":-1.5494000000000057,"y":0.5722111999999839},{"x":-1.5494000000000057,"y":1.3715999999999866}]} />
<silkscreenpath route={[{"x":1.5494000000000057,"y":0.5722111999999839},{"x":1.5494000000000057,"y":1.3715999999999866}]} />
<silkscreenpath route={[{"x":1.5494000000000057,"y":1.3715999999999866},{"x":-1.5494000000000057,"y":1.3715999999999866}]} />
<silkscreenpath route={[{"x":-1.600200000000001,"y":-1.4732000000000056},{"x":-1.6027964520367703,"y":-1.4929220112368142},{"x":-1.6104088642316299,"y":-1.5113000000000056},{"x":-1.6225184632735932,"y":-1.5270815367264277},{"x":-1.6383000000000152,"y":-1.539191135768391},{"x":-1.6566779887631924,"y":-1.5468035479632363},{"x":-1.676400000000001,"y":-1.5494000000000057},{"x":-1.6961220112368096,"y":-1.5468035479632363},{"x":-1.7144999999999868,"y":-1.539191135768391},{"x":-1.730281536726423,"y":-1.5270815367264277},{"x":-1.7423911357683721,"y":-1.5113000000000056},{"x":-1.7500035479632459,"y":-1.4929220112368142},{"x":-1.752600000000001,"y":-1.4732000000000056},{"x":-1.7500035479632459,"y":-1.453477988763197},{"x":-1.7423911357683721,"y":-1.4351000000000056},{"x":-1.730281536726423,"y":-1.4193184632735978},{"x":-1.7144999999999868,"y":-1.4072088642316345},{"x":-1.6961220112368096,"y":-1.3995964520367892},{"x":-1.676400000000001,"y":-1.3970000000000056},{"x":-1.6566779887631924,"y":-1.3995964520367892},{"x":-1.6383000000000152,"y":-1.4072088642316345},{"x":-1.6225184632735932,"y":-1.4193184632735978},{"x":-1.6104088642316299,"y":-1.4351000000000056},{"x":-1.6027964520367703,"y":-1.453477988763197},{"x":-1.600200000000001,"y":-1.4732000000000056}]} />
<silkscreentext text="{NAME}" pcbX="-0.0254mm" pcbY="2.3716mm" anchorAlignment="center" fontSize="1mm" />
<courtyardoutline outline={[{"x":-2.002599999999987,"y":1.6215999999999866},{"x":1.9518000000000058,"y":1.6215999999999866},{"x":1.9518000000000058,"y":-1.7994000000000057},{"x":-2.002599999999987,"y":-1.7994000000000057},{"x":-2.002599999999987,"y":1.6215999999999866}]} />
      </footprint>}
      cadModel={{
        objUrl: "https://modelcdn.tscircuit.com/easyeda_models/assets/C473398.obj?uuid=7935202aa6c140ae82f5644aa48b910c",
        stepUrl: "https://modelcdn.tscircuit.com/easyeda_models/assets/C473398.step?uuid=7935202aa6c140ae82f5644aa48b910c",
        pcbRotationOffset: 90,
        modelOriginPosition: { x: 0.000012700000013410317, y: -0.000012699999999199463, z: 0 },
      }}
      {...props}
    />
  )
}