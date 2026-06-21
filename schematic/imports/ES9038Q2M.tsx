import type { ChipProps } from "@tscircuit/props"

const pinLabels = {
  pin1: ["AVCC_R"],
  pin2: ["DACRB"],
  pin3: ["DACR"],
  pin4: ["BIAS"],
  pin5: ["SW"],
  pin6: ["FSYNC"],
  pin7: ["HPSDb"],
  pin8: ["DACL"],
  pin9: ["DACLB"],
  pin10: ["AVCC_L"],
  pin11: ["AGND_L"],
  pin12: ["VCCA1"],
  pin13: ["DVCC"],
  pin14: ["DGND"],
  pin15: ["DVDD"],
  pin16: ["GPIO2"],
  pin17: ["GPIO1"],
  pin18: ["DATA2"],
  pin19: ["DATA1"],
  pin20: ["DATA_CLK"],
  pin21: ["RESETB"],
  pin22: ["RT1"],
  pin23: ["SCL"],
  pin24: ["SDA"],
  pin25: ["ADDR"],
  pin26: ["NC"],
  pin27: ["VCCA2"],
  pin28: ["XOUT"],
  pin29: ["XI"],
  pin30: ["AGND_R"],
  pin31: ["EP"]
} as const

export const ES9038Q2M = (props: ChipProps<typeof pinLabels>) => {
  return (
    <chip
      pinLabels={pinLabels}
      supplierPartNumbers={{
  "jlcpcb": [
    "C2682306"
  ]
}}
      manufacturerPartNumber="ES9038Q2M"
      footprint={<footprint>
        <smtpad portHints={["pin1"]} pcbX="-1.800098mm" pcbY="-1.417574mm" width="0.2100072mm" height="0.6800088mm" radius="0.1050036mm" shape="pill" />
<smtpad portHints={["pin2"]} pcbX="-1.400048mm" pcbY="-1.417574mm" width="0.2100072mm" height="0.6800088mm" radius="0.1050036mm" shape="pill" />
<smtpad portHints={["pin3"]} pcbX="-0.999998mm" pcbY="-1.417574mm" width="0.2100072mm" height="0.6800088mm" radius="0.1050036mm" shape="pill" />
<smtpad portHints={["pin4"]} pcbX="-0.599948mm" pcbY="-1.417574mm" width="0.2100072mm" height="0.6800088mm" radius="0.1050036mm" shape="pill" />
<smtpad portHints={["pin5"]} pcbX="-0.199898mm" pcbY="-1.417574mm" width="0.2100072mm" height="0.6800088mm" radius="0.1050036mm" shape="pill" />
<smtpad portHints={["pin6"]} pcbX="0.199898mm" pcbY="-1.417574mm" width="0.2100072mm" height="0.6800088mm" radius="0.1050036mm" shape="pill" />
<smtpad portHints={["pin7"]} pcbX="0.599948mm" pcbY="-1.417574mm" width="0.2100072mm" height="0.6800088mm" radius="0.1050036mm" shape="pill" />
<smtpad portHints={["pin8"]} pcbX="0.999998mm" pcbY="-1.417574mm" width="0.2100072mm" height="0.6800088mm" radius="0.1050036mm" shape="pill" />
<smtpad portHints={["pin9"]} pcbX="1.400048mm" pcbY="-1.417574mm" width="0.2100072mm" height="0.6800088mm" radius="0.1050036mm" shape="pill" />
<smtpad portHints={["pin10"]} pcbX="1.800098mm" pcbY="-1.417574mm" width="0.2100072mm" height="0.6800088mm" radius="0.1050036mm" shape="pill" />
<smtpad portHints={["pin11"]} pcbX="2.417572mm" pcbY="-0.8001mm" width="0.6800088mm" height="0.2100072mm" radius="0.1050036mm" shape="pill" />
<smtpad portHints={["pin12"]} pcbX="2.417572mm" pcbY="-0.40005mm" width="0.6800088mm" height="0.2100072mm" radius="0.1050036mm" shape="pill" />
<smtpad portHints={["pin13"]} pcbX="2.417572mm" pcbY="-0mm" width="0.6800088mm" height="0.2100072mm" radius="0.1050036mm" shape="pill" />
<smtpad portHints={["pin14"]} pcbX="2.417572mm" pcbY="0.40005mm" width="0.6800088mm" height="0.2100072mm" radius="0.1050036mm" shape="pill" />
<smtpad portHints={["pin15"]} pcbX="2.417572mm" pcbY="0.8001mm" width="0.6800088mm" height="0.2100072mm" radius="0.1050036mm" shape="pill" />
<smtpad portHints={["pin16"]} pcbX="1.800098mm" pcbY="1.417574mm" width="0.2100072mm" height="0.6800088mm" radius="0.1050036mm" shape="pill" />
<smtpad portHints={["pin17"]} pcbX="1.400048mm" pcbY="1.417574mm" width="0.2100072mm" height="0.6800088mm" radius="0.1050036mm" shape="pill" />
<smtpad portHints={["pin18"]} pcbX="0.999998mm" pcbY="1.417574mm" width="0.2100072mm" height="0.6800088mm" radius="0.1050036mm" shape="pill" />
<smtpad portHints={["pin19"]} pcbX="0.599948mm" pcbY="1.417574mm" width="0.2100072mm" height="0.6800088mm" radius="0.1050036mm" shape="pill" />
<smtpad portHints={["pin20"]} pcbX="0.199898mm" pcbY="1.417574mm" width="0.2100072mm" height="0.6800088mm" radius="0.1050036mm" shape="pill" />
<smtpad portHints={["pin21"]} pcbX="-0.199898mm" pcbY="1.417574mm" width="0.2100072mm" height="0.6800088mm" radius="0.1050036mm" shape="pill" />
<smtpad portHints={["pin22"]} pcbX="-0.599948mm" pcbY="1.417574mm" width="0.2100072mm" height="0.6800088mm" radius="0.1050036mm" shape="pill" />
<smtpad portHints={["pin23"]} pcbX="-0.999998mm" pcbY="1.417574mm" width="0.2100072mm" height="0.6800088mm" radius="0.1050036mm" shape="pill" />
<smtpad portHints={["pin24"]} pcbX="-1.400048mm" pcbY="1.417574mm" width="0.2100072mm" height="0.6800088mm" radius="0.1050036mm" shape="pill" />
<smtpad portHints={["pin25"]} pcbX="-1.800098mm" pcbY="1.417574mm" width="0.2100072mm" height="0.6800088mm" radius="0.1050036mm" shape="pill" />
<smtpad portHints={["pin26"]} pcbX="-2.417572mm" pcbY="0.8001mm" width="0.6800088mm" height="0.2100072mm" radius="0.1050036mm" shape="pill" />
<smtpad portHints={["pin27"]} pcbX="-2.417572mm" pcbY="0.40005mm" width="0.6800088mm" height="0.2100072mm" radius="0.1050036mm" shape="pill" />
<smtpad portHints={["pin28"]} pcbX="-2.417572mm" pcbY="-0mm" width="0.6800088mm" height="0.2100072mm" radius="0.1050036mm" shape="pill" />
<smtpad portHints={["pin29"]} pcbX="-2.417572mm" pcbY="-0.40005mm" width="0.6800088mm" height="0.2100072mm" radius="0.1050036mm" shape="pill" />
<smtpad portHints={["pin30"]} pcbX="-2.417572mm" pcbY="-0.8001mm" width="0.6800088mm" height="0.2100072mm" radius="0.1050036mm" shape="pill" />
<smtpad portHints={["pin31"]} pcbX="0mm" pcbY="-0mm" width="3.7999924mm" height="1.7999964mm" shape="rect" />
<silkscreenpath route={[{"x":-2.0643850000000015,"y":-1.5761970000000076},{"x":-2.5761949999999985,"y":-1.5761970000000076},{"x":-2.5761949999999985,"y":-1.0643870000000106}]} />
<silkscreenpath route={[{"x":-2.0643850000000015,"y":1.5761969999999792},{"x":-2.5761949999999985,"y":1.5761969999999792},{"x":-2.5761949999999985,"y":1.0643869999999822}]} />
<silkscreenpath route={[{"x":2.0643850000000015,"y":1.5761969999999792},{"x":2.5761949999999985,"y":1.5761969999999792},{"x":2.5761949999999985,"y":1.0643869999999822}]} />
<silkscreenpath route={[{"x":2.0643850000000015,"y":-1.5761970000000076},{"x":2.5761949999999985,"y":-1.5761970000000076},{"x":2.5761949999999985,"y":-1.0643870000000106}]} />
<silkscreenpath route={[{"x":-2.4399239999999907,"y":-2.0320000000000107},{"x":-2.443334007008289,"y":-2.057901574757693},{"x":-2.453331641690866,"y":-2.0820380000000114},{"x":-2.469235581765986,"y":-2.102764418234031},{"x":-2.4899619999999913,"y":-2.1186683583091366},{"x":-2.5140984252423095,"y":-2.1286659929916993},{"x":-2.5400000000000063,"y":-2.132076000000012},{"x":-2.5659015747576746,"y":-2.1286659929916993},{"x":-2.5900379999999927,"y":-2.1186683583091366},{"x":-2.6107644182340124,"y":-2.102764418234031},{"x":-2.626668358309132,"y":-2.0820380000000114},{"x":-2.636665992991709,"y":-2.057901574757693},{"x":-2.6400760000000076,"y":-2.0320000000000107},{"x":-2.636665992991709,"y":-2.006098425242328},{"x":-2.626668358309132,"y":-1.98196200000001},{"x":-2.6107644182340124,"y":-1.9612355817659903},{"x":-2.5900379999999927,"y":-1.9453316416908848},{"x":-2.5659015747576746,"y":-1.9353340070083078},{"x":-2.5400000000000063,"y":-1.9319240000000093},{"x":-2.5140984252423095,"y":-1.9353340070083078},{"x":-2.4899619999999913,"y":-1.9453316416908848},{"x":-2.469235581765986,"y":-1.9612355817659903},{"x":-2.453331641690866,"y":-1.98196200000001},{"x":-2.443334007008289,"y":-2.006098425242328},{"x":-2.4399239999999907,"y":-2.0320000000000107}]} />
<silkscreentext text="{NAME}" pcbX="-0.0127mm" pcbY="2.7526mm" anchorAlignment="center" fontSize="1mm" />
<courtyardoutline outline={[{"x":-3.018599999999992,"y":2.002599999999987},{"x":2.9932000000000016,"y":2.002599999999987},{"x":2.9932000000000016,"y":-2.3836000000000155},{"x":-3.018599999999992,"y":-2.3836000000000155},{"x":-3.018599999999992,"y":2.002599999999987}]} />
      </footprint>}
      cadModel={{
        objUrl: "https://modelcdn.tscircuit.com/easyeda_models/assets/C2682306.obj?uuid=17465a91eb834b5890fb5e4dbf486e11",
        stepUrl: "https://modelcdn.tscircuit.com/easyeda_models/assets/C2682306.step?uuid=17465a91eb834b5890fb5e4dbf486e11",
        pcbRotationOffset: 0,
        modelOriginPosition: { x: 0, y: 0, z: -0.02 },
      }}
      {...props}
    />
  )
}