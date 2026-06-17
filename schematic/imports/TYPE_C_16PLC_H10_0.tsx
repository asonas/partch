import type { ChipProps } from "@tscircuit/props"

const pinLabels = {
  pin1: ["A2"],
  pin2: ["A10"],
  pin3: ["B10"],
  pin4: ["B2"],
  pin5: ["A1"],
  pin6: ["A4"],
  pin7: ["A5"],
  pin8: ["A6"],
  pin9: ["A7"],
  pin10: ["A8"],
  pin11: ["A9"],
  pin12: ["A12"],
  pin13: ["B1"],
  pin14: ["B4"],
  pin15: ["B5"],
  pin16: ["B6"],
  pin17: ["B7"],
  pin18: ["B8"],
  pin19: ["B9"],
  pin20: ["B12"]
} as const

export const TYPE_C_16PLC_H10_0 = (props: ChipProps<typeof pinLabels>) => {
  return (
    <chip
      pinLabels={pinLabels}
      supplierPartNumbers={{
  "jlcpcb": [
    "C3151747"
  ]
}}
      manufacturerPartNumber="TYPE_C_16PLC_H10_0"
      footprint={<footprint>
        <platedhole  portHints={["pin1"]} pcbX="-1.999996mm" pcbY="1.930019mm" holeWidth="1.700022mm" holeHeight="0.700024mm" outerWidth="1.999996mm" outerHeight="0.999998mm" shape="pill" />
<platedhole  portHints={["pin2"]} pcbX="1.999996mm" pcbY="1.930019mm" holeWidth="1.700022mm" holeHeight="0.700024mm" outerWidth="1.999996mm" outerHeight="0.999998mm" shape="pill" />
<platedhole  portHints={["pin3"]} pcbX="-1.999996mm" pcbY="-1.930019mm" holeWidth="1.700022mm" holeHeight="0.700024mm" outerWidth="1.999996mm" outerHeight="0.999998mm" shape="pill" />
<platedhole  portHints={["pin4"]} pcbX="1.999996mm" pcbY="-1.930019mm" holeWidth="1.700022mm" holeHeight="0.700024mm" outerWidth="1.999996mm" outerHeight="0.999998mm" shape="pill" />
<platedhole  portHints={["pin5"]} pcbX="-3.250184mm" pcbY="0.699897mm" outerDiameter="0.6999986mm" holeDiameter="0.5000244mm" shape="circle" />
<platedhole  portHints={["pin6"]} pcbX="-2.29997mm" pcbY="0.699897mm" outerDiameter="0.6999986mm" holeDiameter="0.5000244mm" shape="circle" />
<platedhole  portHints={["pin7"]} pcbX="-1.350264mm" pcbY="0.699897mm" outerDiameter="0.6999986mm" holeDiameter="0.5000244mm" shape="circle" />
<platedhole  portHints={["pin8"]} pcbX="-0.450088mm" pcbY="0.699897mm" outerDiameter="0.6999986mm" holeDiameter="0.5000244mm" shape="circle" />
<platedhole  portHints={["pin9"]} pcbX="0.450088mm" pcbY="0.699897mm" outerDiameter="0.6999986mm" holeDiameter="0.5000244mm" shape="circle" />
<platedhole  portHints={["pin10"]} pcbX="1.35001mm" pcbY="0.699897mm" outerDiameter="0.6999986mm" holeDiameter="0.5000244mm" shape="circle" />
<platedhole  portHints={["pin11"]} pcbX="2.29997mm" pcbY="0.699897mm" outerDiameter="0.6999986mm" holeDiameter="0.5000244mm" shape="circle" />
<platedhole  portHints={["pin12"]} pcbX="3.250184mm" pcbY="0.699897mm" outerDiameter="0.6999986mm" holeDiameter="0.5000244mm" shape="circle" />
<platedhole  portHints={["pin13"]} pcbX="3.250184mm" pcbY="-0.700151mm" outerDiameter="0.6999986mm" holeDiameter="0.5000244mm" shape="circle" />
<platedhole  portHints={["pin14"]} pcbX="2.29997mm" pcbY="-0.700151mm" outerDiameter="0.6999986mm" holeDiameter="0.5000244mm" shape="circle" />
<platedhole  portHints={["pin15"]} pcbX="1.35001mm" pcbY="-0.700151mm" outerDiameter="0.6999986mm" holeDiameter="0.5000244mm" shape="circle" />
<platedhole  portHints={["pin16"]} pcbX="0.450088mm" pcbY="-0.700151mm" outerDiameter="0.6999986mm" holeDiameter="0.5000244mm" shape="circle" />
<platedhole  portHints={["pin17"]} pcbX="-0.450088mm" pcbY="-0.700151mm" outerDiameter="0.6999986mm" holeDiameter="0.5000244mm" shape="circle" />
<platedhole  portHints={["pin18"]} pcbX="-1.350264mm" pcbY="-0.700151mm" outerDiameter="0.6999986mm" holeDiameter="0.5000244mm" shape="circle" />
<platedhole  portHints={["pin19"]} pcbX="-2.29997mm" pcbY="-0.700151mm" outerDiameter="0.6999986mm" holeDiameter="0.5000244mm" shape="circle" />
<platedhole  portHints={["pin20"]} pcbX="-3.250184mm" pcbY="-0.700151mm" outerDiameter="0.6999986mm" holeDiameter="0.5000244mm" shape="circle" />
<silkscreenpath route={[{"x":3.1784289999998236,"y":-1.8999961999999186},{"x":4.75000319999981,"y":-1.8999961999999186}]} />
<silkscreenpath route={[{"x":-0.8215630000001966,"y":-1.8999961999999186},{"x":0.8215883999998823,"y":-1.8999961999999186}]} />
<silkscreenpath route={[{"x":-3.178403600000138,"y":1.8999962000000323},{"x":-4.749977800000238,"y":1.8999962000000323},{"x":-4.749977800000238,"y":-1.8999961999999186},{"x":-3.178403600000138,"y":-1.8999961999999186}]} />
<silkscreenpath route={[{"x":0.8215883999998823,"y":1.8999962000000323},{"x":-0.8215630000001966,"y":1.8999962000000323}]} />
<silkscreenpath route={[{"x":4.75000319999981,"y":-1.8999961999999186},{"x":4.75000319999981,"y":1.8999962000000323},{"x":3.1784289999998236,"y":1.8999962000000323}]} />
<silkscreentext text="{NAME}" pcbX="-0.018542mm" pcbY="3.102739mm" anchorAlignment="center" fontSize="1mm" />
<courtyardoutline outline={[{"x":-5.031042000000184,"y":2.3527390000000423},{"x":4.993957999999793,"y":2.3527390000000423},{"x":4.993957999999793,"y":-2.3382609999999886},{"x":-5.031042000000184,"y":-2.3382609999999886},{"x":-5.031042000000184,"y":2.3527390000000423}]} />
      </footprint>}
      cadModel={{
        objUrl: "https://modelcdn.tscircuit.com/easyeda_models/assets/C3151747.obj?uuid=38b3c9d170164529b6980414f1c5dbe9",
        stepUrl: "https://modelcdn.tscircuit.com/easyeda_models/assets/C3151747.step?uuid=38b3c9d170164529b6980414f1c5dbe9",
        pcbRotationOffset: 0,
        modelOriginPosition: { x: 0.00005080000005364127, y: 0.00006349999989652133, z: -1.0000040000000001 },
      }}
      {...props}
    />
  )
}