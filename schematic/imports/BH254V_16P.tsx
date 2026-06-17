import type { ChipProps } from "@tscircuit/props"

const pinLabels = {
  pin1: ["pin1"],
  pin2: ["pin2"],
  pin3: ["pin3"],
  pin4: ["pin4"],
  pin5: ["pin5"],
  pin6: ["pin6"],
  pin7: ["pin7"],
  pin8: ["pin8"],
  pin9: ["pin9"],
  pin10: ["pin10"],
  pin11: ["pin11"],
  pin12: ["pin12"],
  pin13: ["pin13"],
  pin14: ["pin14"],
  pin15: ["pin15"],
  pin16: ["pin16"]
} as const

export const BH254V_16P = (props: ChipProps<typeof pinLabels>) => {
  return (
    <chip
      pinLabels={pinLabels}
      supplierPartNumbers={{
  "jlcpcb": [
    "C492443"
  ]
}}
      manufacturerPartNumber="BH254V_16P"
      footprint={<footprint>
        <platedhole  portHints={["pin1"]} pcbX="-8.89mm" pcbY="-1.27mm" outerDiameter="1.7999964mm" holeDiameter="1.1000232mm" shape="circle" />
<platedhole  portHints={["pin2"]} pcbX="-8.89mm" pcbY="1.27mm" outerDiameter="1.7999964mm" holeDiameter="1.1000232mm" shape="circle" />
<platedhole  portHints={["pin3"]} pcbX="-6.35mm" pcbY="-1.27mm" outerDiameter="1.7999964mm" holeDiameter="1.1000232mm" shape="circle" />
<platedhole  portHints={["pin4"]} pcbX="-6.35mm" pcbY="1.27mm" outerDiameter="1.7999964mm" holeDiameter="1.1000232mm" shape="circle" />
<platedhole  portHints={["pin5"]} pcbX="-3.81mm" pcbY="-1.27mm" outerDiameter="1.7999964mm" holeDiameter="1.1000232mm" shape="circle" />
<platedhole  portHints={["pin6"]} pcbX="-3.81mm" pcbY="1.27mm" outerDiameter="1.7999964mm" holeDiameter="1.1000232mm" shape="circle" />
<platedhole  portHints={["pin7"]} pcbX="-1.27mm" pcbY="-1.27mm" outerDiameter="1.7999964mm" holeDiameter="1.1000232mm" shape="circle" />
<platedhole  portHints={["pin8"]} pcbX="-1.27mm" pcbY="1.27mm" outerDiameter="1.7999964mm" holeDiameter="1.1000232mm" shape="circle" />
<platedhole  portHints={["pin9"]} pcbX="1.27mm" pcbY="-1.27mm" outerDiameter="1.7999964mm" holeDiameter="1.1000232mm" shape="circle" />
<platedhole  portHints={["pin10"]} pcbX="1.27mm" pcbY="1.27mm" outerDiameter="1.7999964mm" holeDiameter="1.1000232mm" shape="circle" />
<platedhole  portHints={["pin11"]} pcbX="3.81mm" pcbY="-1.27mm" outerDiameter="1.7999964mm" holeDiameter="1.1000232mm" shape="circle" />
<platedhole  portHints={["pin12"]} pcbX="3.81mm" pcbY="1.27mm" outerDiameter="1.7999964mm" holeDiameter="1.1000232mm" shape="circle" />
<platedhole  portHints={["pin13"]} pcbX="6.35mm" pcbY="-1.27mm" outerDiameter="1.7999964mm" holeDiameter="1.1000232mm" shape="circle" />
<platedhole  portHints={["pin14"]} pcbX="6.35mm" pcbY="1.27mm" outerDiameter="1.7999964mm" holeDiameter="1.1000232mm" shape="circle" />
<platedhole  portHints={["pin15"]} pcbX="8.89mm" pcbY="-1.27mm" outerDiameter="1.7999964mm" holeDiameter="1.1000232mm" shape="circle" />
<platedhole  portHints={["pin16"]} pcbX="8.89mm" pcbY="1.27mm" outerDiameter="1.7999964mm" holeDiameter="1.1000232mm" shape="circle" />
<silkscreenpath route={[{"x":-2.6121867999999893,"y":-3.2765999999999877},{"x":-2.6121867999999893,"y":-4.4957999999999885}]} />
<silkscreenpath route={[{"x":-12.826999999999998,"y":-3.2765999999999877},{"x":-2.6121867999999893,"y":-3.2765999999999877}]} />
<silkscreenpath route={[{"x":2.6924000000000206,"y":-3.267963999999992},{"x":2.6924000000000206,"y":-4.4957999999999885}]} />
<silkscreenpath route={[{"x":14.221002800000008,"y":4.504182000000014},{"x":14.221002800000008,"y":-4.4957999999999885}]} />
<silkscreenpath route={[{"x":12.81800840000001,"y":3.3020000000000067},{"x":12.81800840000001,"y":-3.267963999999992}]} />
<silkscreenpath route={[{"x":-14.221459999999993,"y":4.521200000000007},{"x":14.221002800000008,"y":4.521200000000007}]} />
<silkscreenpath route={[{"x":-14.249399999999994,"y":-4.478781999999981},{"x":-14.249399999999994,"y":4.521200000000007}]} />
<silkscreenpath route={[{"x":-12.826999999999998,"y":-3.2765999999999877},{"x":-12.826999999999998,"y":3.293364000000011}]} />
<silkscreenpath route={[{"x":-14.196060000000003,"y":-4.4957999999999885},{"x":14.221002800000008,"y":-4.4957999999999885}]} />
<silkscreenpath route={[{"x":-12.818363999999988,"y":3.3020000000000067},{"x":12.81800840000001,"y":3.3020000000000067}]} />
<silkscreenpath route={[{"x":-11.785599999999988,"y":-3.174999999999983},{"x":-11.150599999999983,"y":-2.539999999999992},{"x":-10.464799999999983,"y":-3.2257999999999925},{"x":-10.464799999999983,"y":-3.251199999999997}]} />
<silkscreenpath route={[{"x":12.81800840000001,"y":-3.267963999999992},{"x":2.6924000000000206,"y":-3.267963999999992}]} />
<silkscreentext text="{NAME}" pcbX="-0.0127mm" pcbY="5.5212mm" anchorAlignment="center" fontSize="1mm" />
<courtyardoutline outline={[{"x":-14.499399999999994,"y":4.771200000000007},{"x":14.474000000000004,"y":4.771200000000007},{"x":14.474000000000004,"y":-4.7457999999999885},{"x":-14.499399999999994,"y":-4.7457999999999885},{"x":-14.499399999999994,"y":4.771200000000007}]} />
      </footprint>}
      cadModel={{
        objUrl: "https://modelcdn.tscircuit.com/easyeda_models/assets/C492443.obj?uuid=20dc7cf4168b42d3ab78a2412575e9e9",
        stepUrl: "https://modelcdn.tscircuit.com/easyeda_models/assets/C492443.step?uuid=20dc7cf4168b42d3ab78a2412575e9e9",
        pcbRotationOffset: 0,
        modelOriginPosition: { x: 11.420013199999985, y: 4.499987299999987, z: -0.000006999999999646178 },
      }}
      {...props}
    />
  )
}