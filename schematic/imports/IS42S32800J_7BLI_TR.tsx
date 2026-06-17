import type { ChipProps } from "@tscircuit/props"

const pinLabels = {
  pin1: ["A11"],
  pin2: ["B1"],
  pin3: ["C1"],
  pin4: ["D1"],
  pin5: ["E1"],
  pin6: ["F1"],
  pin7: ["G1"],
  pin8: ["H1"],
  pin9: ["J1"],
  pin10: ["K1"],
  pin11: ["L1"],
  pin12: ["M1"],
  pin13: ["N1"],
  pin14: ["P1"],
  pin15: ["R1"],
  pin16: ["A21"],
  pin17: ["B2"],
  pin18: ["C2"],
  pin19: ["D2"],
  pin20: ["E2"],
  pin21: ["F2"],
  pin22: ["G2"],
  pin23: ["H2"],
  pin24: ["J2"],
  pin25: ["K2"],
  pin26: ["L2"],
  pin27: ["M2"],
  pin28: ["N2"],
  pin29: ["P2"],
  pin30: ["R2"],
  pin31: ["A31"],
  pin32: ["B3"],
  pin33: ["C3"],
  pin34: ["D3"],
  pin35: ["E3"],
  pin36: ["F3"],
  pin37: ["G3"],
  pin38: ["H3"],
  pin39: ["J3"],
  pin40: ["K3"],
  pin41: ["L3"],
  pin42: ["M3"],
  pin43: ["N3"],
  pin44: ["P3"],
  pin45: ["R3"],
  pin46: ["A72"],
  pin47: ["B7"],
  pin48: ["C7"],
  pin49: ["D7"],
  pin50: ["E7"],
  pin51: ["F7"],
  pin52: ["G7"],
  pin53: ["H7"],
  pin54: ["J7"],
  pin55: ["K7"],
  pin56: ["L7"],
  pin57: ["M7"],
  pin58: ["N7"],
  pin59: ["P7"],
  pin60: ["R7"],
  pin61: ["A82"],
  pin62: ["B8"],
  pin63: ["C8"],
  pin64: ["D8"],
  pin65: ["E8"],
  pin66: ["F8"],
  pin67: ["G8"],
  pin68: ["H8"],
  pin69: ["J8"],
  pin70: ["K8"],
  pin71: ["L8"],
  pin72: ["M8"],
  pin73: ["N8"],
  pin74: ["P8"],
  pin75: ["R8"],
  pin76: ["A92"],
  pin77: ["B9"],
  pin78: ["C9"],
  pin79: ["D9"],
  pin80: ["E9"],
  pin81: ["F9"],
  pin82: ["G9"],
  pin83: ["H9"],
  pin84: ["J9"],
  pin85: ["K9"],
  pin86: ["L9"],
  pin87: ["M9"],
  pin88: ["N9"],
  pin89: ["P9"],
  pin90: ["R9"]
} as const

export const IS42S32800J_7BLI_TR = (props: ChipProps<typeof pinLabels>) => {
  return (
    <chip
      pinLabels={pinLabels}
      supplierPartNumbers={{
  "jlcpcb": [
    "C2065206"
  ]
}}
      manufacturerPartNumber="IS42S32800J_7BLI_TR"
      footprint={<footprint>
        <smtpad portHints={["pin1"]} pcbX="-3.199892mm" pcbY="5.599938mm" width="0.350012mm" height="0.350012mm" shape="rect" />
<smtpad portHints={["pin2"]} pcbX="-3.199892mm" pcbY="4.799838mm" width="0.350012mm" height="0.350012mm" shape="rect" />
<smtpad portHints={["pin3"]} pcbX="-3.199892mm" pcbY="3.999992mm" width="0.350012mm" height="0.350012mm" shape="rect" />
<smtpad portHints={["pin4"]} pcbX="-3.199892mm" pcbY="3.199892mm" width="0.350012mm" height="0.350012mm" shape="rect" />
<smtpad portHints={["pin5"]} pcbX="-3.199892mm" pcbY="2.400046mm" width="0.350012mm" height="0.350012mm" shape="rect" />
<smtpad portHints={["pin6"]} pcbX="-3.199892mm" pcbY="1.599946mm" width="0.350012mm" height="0.350012mm" shape="rect" />
<smtpad portHints={["pin7"]} pcbX="-3.199892mm" pcbY="0.799846mm" width="0.350012mm" height="0.350012mm" shape="rect" />
<smtpad portHints={["pin8"]} pcbX="-3.199892mm" pcbY="0mm" width="0.350012mm" height="0.350012mm" shape="rect" />
<smtpad portHints={["pin9"]} pcbX="-3.199892mm" pcbY="-0.8001mm" width="0.350012mm" height="0.350012mm" shape="rect" />
<smtpad portHints={["pin10"]} pcbX="-3.199892mm" pcbY="-1.599946mm" width="0.350012mm" height="0.350012mm" shape="rect" />
<smtpad portHints={["pin11"]} pcbX="-3.199892mm" pcbY="-2.400046mm" width="0.350012mm" height="0.350012mm" shape="rect" />
<smtpad portHints={["pin12"]} pcbX="-3.199892mm" pcbY="-3.200146mm" width="0.350012mm" height="0.350012mm" shape="rect" />
<smtpad portHints={["pin13"]} pcbX="-3.199892mm" pcbY="-3.999992mm" width="0.350012mm" height="0.350012mm" shape="rect" />
<smtpad portHints={["pin14"]} pcbX="-3.199892mm" pcbY="-4.800092mm" width="0.350012mm" height="0.350012mm" shape="rect" />
<smtpad portHints={["pin15"]} pcbX="-3.199892mm" pcbY="-5.599938mm" width="0.350012mm" height="0.350012mm" shape="rect" />
<smtpad portHints={["pin16"]} pcbX="-2.400046mm" pcbY="5.599938mm" width="0.350012mm" height="0.350012mm" shape="rect" />
<smtpad portHints={["pin17"]} pcbX="-2.400046mm" pcbY="4.799838mm" width="0.350012mm" height="0.350012mm" shape="rect" />
<smtpad portHints={["pin18"]} pcbX="-2.400046mm" pcbY="3.999992mm" width="0.350012mm" height="0.350012mm" shape="rect" />
<smtpad portHints={["pin19"]} pcbX="-2.400046mm" pcbY="3.199892mm" width="0.350012mm" height="0.350012mm" shape="rect" />
<smtpad portHints={["pin20"]} pcbX="-2.400046mm" pcbY="2.400046mm" width="0.350012mm" height="0.350012mm" shape="rect" />
<smtpad portHints={["pin21"]} pcbX="-2.400046mm" pcbY="1.599946mm" width="0.350012mm" height="0.350012mm" shape="rect" />
<smtpad portHints={["pin22"]} pcbX="-2.400046mm" pcbY="0.799846mm" width="0.350012mm" height="0.350012mm" shape="rect" />
<smtpad portHints={["pin23"]} pcbX="-2.400046mm" pcbY="0mm" width="0.350012mm" height="0.350012mm" shape="rect" />
<smtpad portHints={["pin24"]} pcbX="-2.400046mm" pcbY="-0.8001mm" width="0.350012mm" height="0.350012mm" shape="rect" />
<smtpad portHints={["pin25"]} pcbX="-2.400046mm" pcbY="-1.599946mm" width="0.350012mm" height="0.350012mm" shape="rect" />
<smtpad portHints={["pin26"]} pcbX="-2.400046mm" pcbY="-2.400046mm" width="0.350012mm" height="0.350012mm" shape="rect" />
<smtpad portHints={["pin27"]} pcbX="-2.400046mm" pcbY="-3.200146mm" width="0.350012mm" height="0.350012mm" shape="rect" />
<smtpad portHints={["pin28"]} pcbX="-2.400046mm" pcbY="-3.999992mm" width="0.350012mm" height="0.350012mm" shape="rect" />
<smtpad portHints={["pin29"]} pcbX="-2.400046mm" pcbY="-4.800092mm" width="0.350012mm" height="0.350012mm" shape="rect" />
<smtpad portHints={["pin30"]} pcbX="-2.400046mm" pcbY="-5.599938mm" width="0.350012mm" height="0.350012mm" shape="rect" />
<smtpad portHints={["pin31"]} pcbX="-1.599946mm" pcbY="5.599938mm" width="0.350012mm" height="0.350012mm" shape="rect" />
<smtpad portHints={["pin32"]} pcbX="-1.599946mm" pcbY="4.799838mm" width="0.350012mm" height="0.350012mm" shape="rect" />
<smtpad portHints={["pin33"]} pcbX="-1.599946mm" pcbY="3.999992mm" width="0.350012mm" height="0.350012mm" shape="rect" />
<smtpad portHints={["pin34"]} pcbX="-1.599946mm" pcbY="3.199892mm" width="0.350012mm" height="0.350012mm" shape="rect" />
<smtpad portHints={["pin35"]} pcbX="-1.599946mm" pcbY="2.400046mm" width="0.350012mm" height="0.350012mm" shape="rect" />
<smtpad portHints={["pin36"]} pcbX="-1.599946mm" pcbY="1.599946mm" width="0.350012mm" height="0.350012mm" shape="rect" />
<smtpad portHints={["pin37"]} pcbX="-1.599946mm" pcbY="0.799846mm" width="0.350012mm" height="0.350012mm" shape="rect" />
<smtpad portHints={["pin38"]} pcbX="-1.599946mm" pcbY="0mm" width="0.350012mm" height="0.350012mm" shape="rect" />
<smtpad portHints={["pin39"]} pcbX="-1.599946mm" pcbY="-0.8001mm" width="0.350012mm" height="0.350012mm" shape="rect" />
<smtpad portHints={["pin40"]} pcbX="-1.599946mm" pcbY="-1.599946mm" width="0.350012mm" height="0.350012mm" shape="rect" />
<smtpad portHints={["pin41"]} pcbX="-1.599946mm" pcbY="-2.400046mm" width="0.350012mm" height="0.350012mm" shape="rect" />
<smtpad portHints={["pin42"]} pcbX="-1.599946mm" pcbY="-3.200146mm" width="0.350012mm" height="0.350012mm" shape="rect" />
<smtpad portHints={["pin43"]} pcbX="-1.599946mm" pcbY="-3.999992mm" width="0.350012mm" height="0.350012mm" shape="rect" />
<smtpad portHints={["pin44"]} pcbX="-1.599946mm" pcbY="-4.800092mm" width="0.350012mm" height="0.350012mm" shape="rect" />
<smtpad portHints={["pin45"]} pcbX="-1.599946mm" pcbY="-5.599938mm" width="0.350012mm" height="0.350012mm" shape="rect" />
<smtpad portHints={["pin46"]} pcbX="1.599946mm" pcbY="5.599938mm" width="0.350012mm" height="0.350012mm" shape="rect" />
<smtpad portHints={["pin47"]} pcbX="1.599946mm" pcbY="4.799838mm" width="0.350012mm" height="0.350012mm" shape="rect" />
<smtpad portHints={["pin48"]} pcbX="1.599946mm" pcbY="3.999992mm" width="0.350012mm" height="0.350012mm" shape="rect" />
<smtpad portHints={["pin49"]} pcbX="1.599946mm" pcbY="3.199892mm" width="0.350012mm" height="0.350012mm" shape="rect" />
<smtpad portHints={["pin50"]} pcbX="1.599946mm" pcbY="2.400046mm" width="0.350012mm" height="0.350012mm" shape="rect" />
<smtpad portHints={["pin51"]} pcbX="1.599946mm" pcbY="1.599946mm" width="0.350012mm" height="0.350012mm" shape="rect" />
<smtpad portHints={["pin52"]} pcbX="1.599946mm" pcbY="0.799846mm" width="0.350012mm" height="0.350012mm" shape="rect" />
<smtpad portHints={["pin53"]} pcbX="1.599946mm" pcbY="0mm" width="0.350012mm" height="0.350012mm" shape="rect" />
<smtpad portHints={["pin54"]} pcbX="1.599946mm" pcbY="-0.8001mm" width="0.350012mm" height="0.350012mm" shape="rect" />
<smtpad portHints={["pin55"]} pcbX="1.599946mm" pcbY="-1.599946mm" width="0.350012mm" height="0.350012mm" shape="rect" />
<smtpad portHints={["pin56"]} pcbX="1.599946mm" pcbY="-2.400046mm" width="0.350012mm" height="0.350012mm" shape="rect" />
<smtpad portHints={["pin57"]} pcbX="1.599946mm" pcbY="-3.200146mm" width="0.350012mm" height="0.350012mm" shape="rect" />
<smtpad portHints={["pin58"]} pcbX="1.599946mm" pcbY="-3.999992mm" width="0.350012mm" height="0.350012mm" shape="rect" />
<smtpad portHints={["pin59"]} pcbX="1.599946mm" pcbY="-4.800092mm" width="0.350012mm" height="0.350012mm" shape="rect" />
<smtpad portHints={["pin60"]} pcbX="1.599946mm" pcbY="-5.599938mm" width="0.350012mm" height="0.350012mm" shape="rect" />
<smtpad portHints={["pin61"]} pcbX="2.400046mm" pcbY="5.599938mm" width="0.350012mm" height="0.350012mm" shape="rect" />
<smtpad portHints={["pin62"]} pcbX="2.400046mm" pcbY="4.799838mm" width="0.350012mm" height="0.350012mm" shape="rect" />
<smtpad portHints={["pin63"]} pcbX="2.400046mm" pcbY="3.999992mm" width="0.350012mm" height="0.350012mm" shape="rect" />
<smtpad portHints={["pin64"]} pcbX="2.400046mm" pcbY="3.199892mm" width="0.350012mm" height="0.350012mm" shape="rect" />
<smtpad portHints={["pin65"]} pcbX="2.400046mm" pcbY="2.400046mm" width="0.350012mm" height="0.350012mm" shape="rect" />
<smtpad portHints={["pin66"]} pcbX="2.400046mm" pcbY="1.599946mm" width="0.350012mm" height="0.350012mm" shape="rect" />
<smtpad portHints={["pin67"]} pcbX="2.400046mm" pcbY="0.799846mm" width="0.350012mm" height="0.350012mm" shape="rect" />
<smtpad portHints={["pin68"]} pcbX="2.400046mm" pcbY="0mm" width="0.350012mm" height="0.350012mm" shape="rect" />
<smtpad portHints={["pin69"]} pcbX="2.400046mm" pcbY="-0.8001mm" width="0.350012mm" height="0.350012mm" shape="rect" />
<smtpad portHints={["pin70"]} pcbX="2.400046mm" pcbY="-1.599946mm" width="0.350012mm" height="0.350012mm" shape="rect" />
<smtpad portHints={["pin71"]} pcbX="2.400046mm" pcbY="-2.400046mm" width="0.350012mm" height="0.350012mm" shape="rect" />
<smtpad portHints={["pin72"]} pcbX="2.400046mm" pcbY="-3.200146mm" width="0.350012mm" height="0.350012mm" shape="rect" />
<smtpad portHints={["pin73"]} pcbX="2.400046mm" pcbY="-3.999992mm" width="0.350012mm" height="0.350012mm" shape="rect" />
<smtpad portHints={["pin74"]} pcbX="2.400046mm" pcbY="-4.800092mm" width="0.350012mm" height="0.350012mm" shape="rect" />
<smtpad portHints={["pin75"]} pcbX="2.400046mm" pcbY="-5.599938mm" width="0.350012mm" height="0.350012mm" shape="rect" />
<smtpad portHints={["pin76"]} pcbX="3.199892mm" pcbY="5.599938mm" width="0.350012mm" height="0.350012mm" shape="rect" />
<smtpad portHints={["pin77"]} pcbX="3.199892mm" pcbY="4.799838mm" width="0.350012mm" height="0.350012mm" shape="rect" />
<smtpad portHints={["pin78"]} pcbX="3.199892mm" pcbY="3.999992mm" width="0.350012mm" height="0.350012mm" shape="rect" />
<smtpad portHints={["pin79"]} pcbX="3.199892mm" pcbY="3.199892mm" width="0.350012mm" height="0.350012mm" shape="rect" />
<smtpad portHints={["pin80"]} pcbX="3.199892mm" pcbY="2.400046mm" width="0.350012mm" height="0.350012mm" shape="rect" />
<smtpad portHints={["pin81"]} pcbX="3.199892mm" pcbY="1.599946mm" width="0.350012mm" height="0.350012mm" shape="rect" />
<smtpad portHints={["pin82"]} pcbX="3.199892mm" pcbY="0.799846mm" width="0.350012mm" height="0.350012mm" shape="rect" />
<smtpad portHints={["pin83"]} pcbX="3.199892mm" pcbY="0mm" width="0.350012mm" height="0.350012mm" shape="rect" />
<smtpad portHints={["pin84"]} pcbX="3.199892mm" pcbY="-0.8001mm" width="0.350012mm" height="0.350012mm" shape="rect" />
<smtpad portHints={["pin85"]} pcbX="3.199892mm" pcbY="-1.599946mm" width="0.350012mm" height="0.350012mm" shape="rect" />
<smtpad portHints={["pin86"]} pcbX="3.199892mm" pcbY="-2.400046mm" width="0.350012mm" height="0.350012mm" shape="rect" />
<smtpad portHints={["pin87"]} pcbX="3.199892mm" pcbY="-3.200146mm" width="0.350012mm" height="0.350012mm" shape="rect" />
<smtpad portHints={["pin88"]} pcbX="3.199892mm" pcbY="-3.999992mm" width="0.350012mm" height="0.350012mm" shape="rect" />
<smtpad portHints={["pin89"]} pcbX="3.199892mm" pcbY="-4.800092mm" width="0.350012mm" height="0.350012mm" shape="rect" />
<smtpad portHints={["pin90"]} pcbX="3.199892mm" pcbY="-5.599938mm" width="0.350012mm" height="0.350012mm" shape="rect" />
<silkscreenpath route={[{"x":-3.676446800000008,"y":6.804787000000033},{"x":-4.3050459999999475,"y":6.804787000000033},{"x":-4.3050459999999475,"y":6.176187800000093}]} />
<silkscreenpath route={[{"x":3.9997379999999794,"y":6.50001240000006},{"x":-4.000271399999974,"y":6.50001240000006}]} />
<silkscreenpath route={[{"x":3.9997379999999794,"y":6.50001240000006},{"x":3.9997379999999794,"y":-6.5000632}]} />
<silkscreenpath route={[{"x":-4.000271399999974,"y":6.50001240000006},{"x":-4.000271399999974,"y":-6.5000632}]} />
<silkscreenpath route={[{"x":3.9997379999999794,"y":-6.5000632},{"x":-4.000271399999974,"y":-6.5000632}]} />
<silkscreenpath route={[{"x":-4.317999999999984,"y":5.715000000000032},{"x":-4.322327420061242,"y":5.682129981272055},{"x":-4.335014773719308,"y":5.6515000000000555},{"x":-4.355197438789332,"y":5.625197438789314},{"x":-4.38149999999996,"y":5.6050147737195175},{"x":-4.41212998127196,"y":5.592327420061338},{"x":-4.444999999999936,"y":5.587999999999965},{"x":-4.4778700187280265,"y":5.592327420061338},{"x":-4.508500000000026,"y":5.6050147737195175},{"x":-4.534802561210768,"y":5.625197438789314},{"x":-4.554985226280564,"y":5.6515000000000555},{"x":-4.567672579938744,"y":5.682129981272055},{"x":-4.572000000000003,"y":5.715000000000032},{"x":-4.567672579938744,"y":5.747870018728008},{"x":-4.554985226280564,"y":5.778500000000008},{"x":-4.534802561210768,"y":5.804802561210636},{"x":-4.508500000000026,"y":5.82498522628066},{"x":-4.4778700187280265,"y":5.837672579938726},{"x":-4.444999999999936,"y":5.8419999999999845},{"x":-4.41212998127196,"y":5.837672579938726},{"x":-4.38149999999996,"y":5.82498522628066},{"x":-4.355197438789332,"y":5.804802561210636},{"x":-4.335014773719308,"y":5.778500000000008},{"x":-4.322327420061242,"y":5.747870018728008},{"x":-4.317999999999984,"y":5.715000000000032}]} />
<silkscreentext text="{NAME}" pcbX="-0.292354mm" pcbY="7.8072mm" anchorAlignment="center" fontSize="1mm" />
<courtyardoutline outline={[{"x":-4.822254000000044,"y":7.0572000000001935},{"x":4.237545999999838,"y":7.0572000000001935},{"x":4.237545999999838,"y":-6.752399999999852},{"x":-4.822254000000044,"y":-6.752399999999852},{"x":-4.822254000000044,"y":7.0572000000001935}]} />
      </footprint>}
      cadModel={{
        objUrl: "https://modelcdn.tscircuit.com/easyeda_models/assets/C2065206.obj?uuid=d5972999837a46eca82183a114465857",
        stepUrl: "https://modelcdn.tscircuit.com/easyeda_models/assets/C2065206.step?uuid=d5972999837a46eca82183a114465857",
        pcbRotationOffset: 0,
        modelOriginPosition: { x: 0.00012700000002041634, y: 0.00005080000005364127, z: -0.51 },
      }}
      {...props}
    />
  )
}