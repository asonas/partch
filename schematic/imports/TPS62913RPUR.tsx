import type { ChipProps } from "@tscircuit/props"

const pinLabels = {
  pin1: ["pin1"],
  pin2: ["SW"],
  pin3: ["VO"],
  pin4: ["PGND"],
  pin5: ["PG"],
  pin6: ["VIN"],
  pin7: ["PSNS"],
  pin8: ["pin8"],
  pin9: ["FB"],
  pin10: ["S-CONF"]
} as const

export const TPS62913RPUR = (props: ChipProps<typeof pinLabels>) => {
  return (
    <chip
      pinLabels={pinLabels}
      supplierPartNumbers={{
  "jlcpcb": [
    "C5189914"
  ]
}}
      manufacturerPartNumber="TPS62913RPUR"
      footprint={<footprint>
        <smtpad portHints={["pin10"]} pcbX="-0.750062mm" pcbY="0.76226035mm" width="0.2500122mm" height="0.5999988mm" shape="rect" />
<smtpad portHints={["pin9"]} pcbX="-0.249936mm" pcbY="0.76226035mm" width="0.2500122mm" height="0.5999988mm" shape="rect" />
<smtpad portHints={["pin8"]} pcbX="0.249936mm" pcbY="0.76226035mm" width="0.2500122mm" height="0.5999988mm" shape="rect" />
<smtpad portHints={["pin7"]} pcbX="0.750062mm" pcbY="0.76226035mm" width="0.2500122mm" height="0.5999988mm" shape="rect" />
<smtpad portHints={["pin6"]} pcbX="0.750062mm" pcbY="0.06274435mm" width="1.0999978mm" height="0.2500122mm" shape="rect" />
<smtpad portHints={["pin5"]} pcbX="0.899922mm" pcbY="-0.43712765mm" width="0.6999986mm" height="0.2500122mm" shape="rect" />
<smtpad portHints={["pin4"]} pcbX="0.750062mm" pcbY="-0.93725365mm" width="1.0999978mm" height="0.2500122mm" shape="rect" />
<smtpad portHints={["pin3"]} pcbX="-0.899922mm" pcbY="-0.93725365mm" width="0.6999986mm" height="0.2500122mm" shape="rect" />
<smtpad portHints={["pin2"]} pcbX="-0.750062mm" pcbY="-0.43712765mm" width="1.0999978mm" height="0.2500122mm" shape="rect" />
<smtpad portHints={["pin1"]} pcbX="-0.899922mm" pcbY="0.06274435mm" width="0.6999986mm" height="0.2500122mm" shape="rect" />
<silkscreenpath route={[{"x":-1.0800334000000475,"y":0.882580149999967},{"x":-1.0800334000000475,"y":0.34196654999993825}]} />
<silkscreenpath route={[{"x":-1.0290810000000192,"y":0.882580149999967},{"x":-1.0800334000000475,"y":0.882580149999967}]} />
<silkscreenpath route={[{"x":1.0699750000001131,"y":0.34196654999993825},{"x":1.0699750000001131,"y":0.882580149999967},{"x":1.0293096000000332,"y":0.882580149999967}]} />
<silkscreenpath route={[{"x":-1.0800334000000475,"y":-1.2163234500000044},{"x":-1.0800334000000475,"y":-1.2974256500000365},{"x":1.0699750000001131,"y":-1.2974256500000365},{"x":1.0699750000001131,"y":-1.2163234500000044}]} />
<silkscreenpath route={[{"x":-1.0800334000000475,"y":-1.2163234500000044},{"x":-1.0800334000000475,"y":-1.2274232499999016}]} />
<silkscreenpath route={[{"x":-1.2567919999999049,"y":0.4826063499999691},{"x":-1.2606520586946317,"y":0.4532862932945818},{"x":-1.271969178157633,"y":0.42596434999995836},{"x":-1.2899721153999053,"y":0.40250246539994805},{"x":-1.313433999999802,"y":0.38449952815767574},{"x":-1.340755943294539,"y":0.37318240869467445},{"x":-1.3700759999998127,"y":0.3693223499999476},{"x":-1.3993960567052,"y":0.37318240869467445},{"x":-1.426717999999937,"y":0.38449952815767574},{"x":-1.4501798845999474,"y":0.40250246539994805},{"x":-1.4681828218422197,"y":0.42596434999995836},{"x":-1.479499941305221,"y":0.4532862932945818},{"x":-1.4833599999999478,"y":0.4826063499999691},{"x":-1.479499941305221,"y":0.5119264067052427},{"x":-1.4681828218422197,"y":0.5392483499999798},{"x":-1.4501798845999474,"y":0.5627102345999901},{"x":-1.426717999999937,"y":0.5807131718422625},{"x":-1.3993960567052,"y":0.5920302913052637},{"x":-1.3700759999998127,"y":0.5958903499999906},{"x":-1.340755943294539,"y":0.5920302913052637},{"x":-1.313433999999802,"y":0.5807131718422625},{"x":-1.2899721153999053,"y":0.5627102345999901},{"x":-1.271969178157633,"y":0.5392483499999798},{"x":-1.2606520586946317,"y":0.5119264067052427},{"x":-1.2567919999999049,"y":0.4826063499999691}]} />
<silkscreentext text="{NAME}" pcbX="-0.08255mm" pcbY="2.05309035mm" anchorAlignment="center" fontSize="1mm" />
<courtyardoutline outline={[{"x":-1.7295499999999038,"y":1.3030903500000477},{"x":1.564450000000079,"y":1.3030903500000477},{"x":1.564450000000079,"y":-1.5591096499999821},{"x":-1.7295499999999038,"y":-1.5591096499999821},{"x":-1.7295499999999038,"y":1.3030903500000477}]} />
      </footprint>}
      cadModel={{
        objUrl: "https://modelcdn.tscircuit.com/easyeda_models/assets/C5189914.obj?uuid=330d97e59ddc4abaaf42ce93e410eac9",
        stepUrl: "https://modelcdn.tscircuit.com/easyeda_models/assets/C5189914.step?uuid=330d97e59ddc4abaaf42ce93e410eac9",
        pcbRotationOffset: 0,
        modelOriginPosition: { x: 0.000012699999956566899, y: 0.18641315000002578, z: -0.02 },
      }}
      {...props}
    />
  )
}