import type { ChipProps } from "@tscircuit/props"

const pinLabels = {
  pin1: ["EN"],
  pin2: ["FB"],
  pin3: ["AGND"],
  pin4: ["NC"],
  pin5: ["PGND"],
  pin6: ["SW"],
  pin7: ["VIN"],
  pin8: ["PG"]
} as const

export const TPS62823DLCR = (props: ChipProps<typeof pinLabels>) => {
  return (
    <chip
      pinLabels={pinLabels}
      supplierPartNumbers={{
  "jlcpcb": [
    "C2693497"
  ]
}}
      manufacturerPartNumber="TPS62823DLCR"
      footprint={<footprint>
        <smtpad portHints={["pin1"]} pcbX="-0.750062mm" pcbY="-0.675132mm" width="0.2500122mm" height="0.5500116mm" shape="rect" />
<smtpad portHints={["pin2"]} pcbX="-0.249936mm" pcbY="-0.675132mm" width="0.2500122mm" height="0.5500116mm" shape="rect" />
<smtpad portHints={["pin3"]} pcbX="0.249936mm" pcbY="-0.675132mm" width="0.2500122mm" height="0.5500116mm" shape="rect" />
<smtpad portHints={["pin4"]} pcbX="0.750062mm" pcbY="-0.675132mm" width="0.2500122mm" height="0.5500116mm" shape="rect" />
<smtpad portHints={["pin5"]} pcbX="0.750062mm" pcbY="0.675132mm" width="0.2500122mm" height="0.5500116mm" shape="rect" />
<smtpad portHints={["pin6"]} pcbX="0.249936mm" pcbY="0.675132mm" width="0.2500122mm" height="0.5500116mm" shape="rect" />
<smtpad portHints={["pin7"]} pcbX="-0.249936mm" pcbY="0.675132mm" width="0.2500122mm" height="0.5500116mm" shape="rect" />
<smtpad portHints={["pin8"]} pcbX="-0.750062mm" pcbY="0.675132mm" width="0.2500122mm" height="0.5500116mm" shape="rect" />
<silkscreenpath route={[{"x":-1.1000232000001233,"y":0.750036600000044},{"x":-1.0999977999999828,"y":-0.7500365999999303}]} />
<silkscreenpath route={[{"x":1.1000232000000096,"y":0.750036600000044},{"x":1.0999977999998691,"y":-0.7500365999999303}]} />
<silkscreenpath route={[{"x":-0.637794000000099,"y":-1.2999719999999115},{"x":-0.6412732457293941,"y":-1.3263994950572169},{"x":-0.6514738780704192,"y":-1.3510260000000471},{"x":-0.6677007407866995,"y":-1.3721732592132412},{"x":-0.6888480000000072,"y":-1.3884001219296351},{"x":-0.7134745049427238,"y":-1.3986007542706602},{"x":-0.7399020000000291,"y":-1.4020799999998417},{"x":-0.7663294950573345,"y":-1.3986007542706602},{"x":-0.7909560000000511,"y":-1.3884001219296351},{"x":-0.8121032592133588,"y":-1.3721732592132412},{"x":-0.8283301219296391,"y":-1.3510260000000471},{"x":-0.8385307542707778,"y":-1.3263994950572169},{"x":-0.8420099999999593,"y":-1.2999719999999115},{"x":-0.8385307542707778,"y":-1.2735445049427199},{"x":-0.8283301219296391,"y":-1.2489179999998896},{"x":-0.8121032592133588,"y":-1.2277707407865819},{"x":-0.7909560000000511,"y":-1.2115438780703016},{"x":-0.7663294950573345,"y":-1.2013432457292765},{"x":-0.7399020000000291,"y":-1.1978639999999814},{"x":-0.7134745049427238,"y":-1.2013432457292765},{"x":-0.6888480000000072,"y":-1.2115438780703016},{"x":-0.6677007407866995,"y":-1.2277707407865819},{"x":-0.6514738780704192,"y":-1.2489179999998896},{"x":-0.6412732457293941,"y":-1.2735445049427199},{"x":-0.637794000000099,"y":-1.2999719999999115}]} />
<silkscreentext text="{NAME}" pcbX="0.0127mm" pcbY="1.9398mm" anchorAlignment="center" fontSize="1mm" />
<courtyardoutline outline={[{"x":-1.3422000000001617,"y":1.189799999999991},{"x":1.3675999999998112,"y":1.189799999999991},{"x":1.3675999999998112,"y":-1.6724000000000387},{"x":-1.3422000000001617,"y":-1.6724000000000387},{"x":-1.3422000000001617,"y":1.189799999999991}]} />
      </footprint>}
      cadModel={{
        objUrl: "https://modelcdn.tscircuit.com/easyeda_models/assets/C2693497.obj?uuid=2a9c0ec790e848cea22868c54671a1cb",
        stepUrl: "https://modelcdn.tscircuit.com/easyeda_models/assets/C2693497.step?uuid=2a9c0ec790e848cea22868c54671a1cb",
        pcbRotationOffset: 270,
        modelOriginPosition: { x: 0, y: 0, z: 0 },
      }}
      {...props}
    />
  )
}