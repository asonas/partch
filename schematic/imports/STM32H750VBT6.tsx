import type { ChipProps } from "@tscircuit/props"

const pinLabels = {
  pin1: ["PE2"],
  pin2: ["PE3"],
  pin3: ["PE4"],
  pin4: ["PE5"],
  pin5: ["PE6"],
  pin6: ["VBAT"],
  pin7: ["PC13"],
  pin8: ["PC14-OSC32_IN"],
  pin9: ["PC15-OSC32_OUT"],
  pin10: ["VSS5"],
  pin11: ["VDD5"],
  pin12: ["PH0-OSC_IN"],
  pin13: ["PH1-OSC_OUT"],
  pin14: ["NRST"],
  pin15: ["PC0"],
  pin16: ["PC1"],
  pin17: ["PC2_C"],
  pin18: ["PC3_C"],
  pin19: ["VSSA"],
  pin20: ["VREF_POS"],
  pin21: ["VDDA"],
  pin22: ["PA0"],
  pin23: ["PA1"],
  pin24: ["PA2"],
  pin25: ["PA3"],
  pin26: ["VSS4"],
  pin27: ["VDD4"],
  pin28: ["PA4"],
  pin29: ["PA5"],
  pin30: ["PA6"],
  pin31: ["PA7"],
  pin32: ["PC4"],
  pin33: ["PC5"],
  pin34: ["PB0"],
  pin35: ["PB1"],
  pin36: ["PB2"],
  pin37: ["PE7"],
  pin38: ["PE8"],
  pin39: ["PE9"],
  pin40: ["PE10"],
  pin41: ["PE11"],
  pin42: ["PE12"],
  pin43: ["PE13"],
  pin44: ["PE14"],
  pin45: ["PE15"],
  pin46: ["PB10"],
  pin47: ["PB11"],
  pin48: ["VCAP2"],
  pin49: ["VSS3"],
  pin50: ["VDD3"],
  pin51: ["PB12"],
  pin52: ["PB13"],
  pin53: ["PB14"],
  pin54: ["PB15"],
  pin55: ["PD8"],
  pin56: ["PD9"],
  pin57: ["PD10"],
  pin58: ["PD11"],
  pin59: ["PD12"],
  pin60: ["PD13"],
  pin61: ["PD14"],
  pin62: ["PD15"],
  pin63: ["PC6"],
  pin64: ["PC7"],
  pin65: ["PC8"],
  pin66: ["PC9"],
  pin67: ["PA8"],
  pin68: ["PA9"],
  pin69: ["PA10"],
  pin70: ["PA11"],
  pin71: ["PA12"],
  pin72: ["PA13"],
  pin73: ["VCAP1"],
  pin74: ["VSS2"],
  pin75: ["VDD2"],
  pin76: ["PA14"],
  pin77: ["PA15"],
  pin78: ["PC10"],
  pin79: ["PC11"],
  pin80: ["PC12"],
  pin81: ["PD0"],
  pin82: ["PD1"],
  pin83: ["PD2"],
  pin84: ["PD3"],
  pin85: ["PD4"],
  pin86: ["PD5"],
  pin87: ["PD6"],
  pin88: ["PD7"],
  pin89: ["PB3"],
  pin90: ["PB4"],
  pin91: ["PB5"],
  pin92: ["PB6"],
  pin93: ["PB7"],
  pin94: ["BOOT0"],
  pin95: ["PB8"],
  pin96: ["PB9"],
  pin97: ["PE0"],
  pin98: ["PE1"],
  pin99: ["VSS1"],
  pin100: ["VDD1"]
} as const

export const STM32H750VBT6 = (props: ChipProps<typeof pinLabels>) => {
  return (
    <chip
      pinLabels={pinLabels}
      supplierPartNumbers={{
  "jlcpcb": [
    "C404010"
  ]
}}
      manufacturerPartNumber="STM32H750VBT6"
      footprint={<footprint>
        <smtpad portHints={["pin100"]} pcbX="-7.549896mm" pcbY="-5.999988mm" width="1.5999968mm" height="0.2999994mm" radius="0.1499997mm" shape="pill" />
<smtpad portHints={["pin99"]} pcbX="-7.549896mm" pcbY="-5.500116mm" width="1.5999968mm" height="0.2999994mm" radius="0.1499997mm" shape="pill" />
<smtpad portHints={["pin98"]} pcbX="-7.549896mm" pcbY="-4.99999mm" width="1.5999968mm" height="0.2999994mm" radius="0.1499997mm" shape="pill" />
<smtpad portHints={["pin97"]} pcbX="-7.549896mm" pcbY="-4.500118mm" width="1.5999968mm" height="0.2999994mm" radius="0.1499997mm" shape="pill" />
<smtpad portHints={["pin96"]} pcbX="-7.549896mm" pcbY="-3.999992mm" width="1.5999968mm" height="0.2999994mm" radius="0.1499997mm" shape="pill" />
<smtpad portHints={["pin95"]} pcbX="-7.549896mm" pcbY="-3.50012mm" width="1.5999968mm" height="0.2999994mm" radius="0.1499997mm" shape="pill" />
<smtpad portHints={["pin94"]} pcbX="-7.549896mm" pcbY="-2.999994mm" width="1.5999968mm" height="0.2999994mm" radius="0.1499997mm" shape="pill" />
<smtpad portHints={["pin93"]} pcbX="-7.549896mm" pcbY="-2.500122mm" width="1.5999968mm" height="0.2999994mm" radius="0.1499997mm" shape="pill" />
<smtpad portHints={["pin92"]} pcbX="-7.549896mm" pcbY="-1.999996mm" width="1.5999968mm" height="0.2999994mm" radius="0.1499997mm" shape="pill" />
<smtpad portHints={["pin91"]} pcbX="-7.549896mm" pcbY="-1.500124mm" width="1.5999968mm" height="0.2999994mm" radius="0.1499997mm" shape="pill" />
<smtpad portHints={["pin90"]} pcbX="-7.549896mm" pcbY="-0.999998mm" width="1.5999968mm" height="0.2999994mm" radius="0.1499997mm" shape="pill" />
<smtpad portHints={["pin89"]} pcbX="-7.549896mm" pcbY="-0.499872mm" width="1.5999968mm" height="0.2999994mm" radius="0.1499997mm" shape="pill" />
<smtpad portHints={["pin88"]} pcbX="-7.549896mm" pcbY="0mm" width="1.5999968mm" height="0.2999994mm" radius="0.1499997mm" shape="pill" />
<smtpad portHints={["pin87"]} pcbX="-7.549896mm" pcbY="0.500126mm" width="1.5999968mm" height="0.2999994mm" radius="0.1499997mm" shape="pill" />
<smtpad portHints={["pin86"]} pcbX="-7.549896mm" pcbY="0.999998mm" width="1.5999968mm" height="0.2999994mm" radius="0.1499997mm" shape="pill" />
<smtpad portHints={["pin85"]} pcbX="-7.549896mm" pcbY="1.500124mm" width="1.5999968mm" height="0.2999994mm" radius="0.1499997mm" shape="pill" />
<smtpad portHints={["pin84"]} pcbX="-7.549896mm" pcbY="1.999996mm" width="1.5999968mm" height="0.2999994mm" radius="0.1499997mm" shape="pill" />
<smtpad portHints={["pin83"]} pcbX="-7.549896mm" pcbY="2.500122mm" width="1.5999968mm" height="0.2999994mm" radius="0.1499997mm" shape="pill" />
<smtpad portHints={["pin82"]} pcbX="-7.549896mm" pcbY="2.999994mm" width="1.5999968mm" height="0.2999994mm" radius="0.1499997mm" shape="pill" />
<smtpad portHints={["pin81"]} pcbX="-7.549896mm" pcbY="3.50012mm" width="1.5999968mm" height="0.2999994mm" radius="0.1499997mm" shape="pill" />
<smtpad portHints={["pin80"]} pcbX="-7.549896mm" pcbY="3.999992mm" width="1.5999968mm" height="0.2999994mm" radius="0.1499997mm" shape="pill" />
<smtpad portHints={["pin79"]} pcbX="-7.549896mm" pcbY="4.500118mm" width="1.5999968mm" height="0.2999994mm" radius="0.1499997mm" shape="pill" />
<smtpad portHints={["pin78"]} pcbX="-7.549896mm" pcbY="4.99999mm" width="1.5999968mm" height="0.2999994mm" radius="0.1499997mm" shape="pill" />
<smtpad portHints={["pin77"]} pcbX="-7.549896mm" pcbY="5.500116mm" width="1.5999968mm" height="0.2999994mm" radius="0.1499997mm" shape="pill" />
<smtpad portHints={["pin76"]} pcbX="-7.549896mm" pcbY="5.999988mm" width="1.5999968mm" height="0.2999994mm" radius="0.1499997mm" shape="pill" />
<smtpad portHints={["pin75"]} pcbX="-5.999988mm" pcbY="7.549896mm" width="0.2999994mm" height="1.5999968mm" radius="0.1499997mm" shape="pill" />
<smtpad portHints={["pin74"]} pcbX="-5.500116mm" pcbY="7.549896mm" width="0.2999994mm" height="1.5999968mm" radius="0.1499997mm" shape="pill" />
<smtpad portHints={["pin73"]} pcbX="-4.99999mm" pcbY="7.549896mm" width="0.2999994mm" height="1.5999968mm" radius="0.1499997mm" shape="pill" />
<smtpad portHints={["pin72"]} pcbX="-4.500118mm" pcbY="7.549896mm" width="0.2999994mm" height="1.5999968mm" radius="0.1499997mm" shape="pill" />
<smtpad portHints={["pin71"]} pcbX="-3.999992mm" pcbY="7.549896mm" width="0.2999994mm" height="1.5999968mm" radius="0.1499997mm" shape="pill" />
<smtpad portHints={["pin70"]} pcbX="-3.50012mm" pcbY="7.549896mm" width="0.2999994mm" height="1.5999968mm" radius="0.1499997mm" shape="pill" />
<smtpad portHints={["pin69"]} pcbX="-2.999994mm" pcbY="7.549896mm" width="0.2999994mm" height="1.5999968mm" radius="0.1499997mm" shape="pill" />
<smtpad portHints={["pin68"]} pcbX="-2.500122mm" pcbY="7.549896mm" width="0.2999994mm" height="1.5999968mm" radius="0.1499997mm" shape="pill" />
<smtpad portHints={["pin67"]} pcbX="-1.999996mm" pcbY="7.549896mm" width="0.2999994mm" height="1.5999968mm" radius="0.1499997mm" shape="pill" />
<smtpad portHints={["pin66"]} pcbX="-1.500124mm" pcbY="7.549896mm" width="0.2999994mm" height="1.5999968mm" radius="0.1499997mm" shape="pill" />
<smtpad portHints={["pin65"]} pcbX="-0.999998mm" pcbY="7.549896mm" width="0.2999994mm" height="1.5999968mm" radius="0.1499997mm" shape="pill" />
<smtpad portHints={["pin64"]} pcbX="-0.499872mm" pcbY="7.549896mm" width="0.2999994mm" height="1.5999968mm" radius="0.1499997mm" shape="pill" />
<smtpad portHints={["pin63"]} pcbX="0mm" pcbY="7.549896mm" width="0.2999994mm" height="1.5999968mm" radius="0.1499997mm" shape="pill" />
<smtpad portHints={["pin62"]} pcbX="0.500126mm" pcbY="7.549896mm" width="0.2999994mm" height="1.5999968mm" radius="0.1499997mm" shape="pill" />
<smtpad portHints={["pin61"]} pcbX="0.999998mm" pcbY="7.549896mm" width="0.2999994mm" height="1.5999968mm" radius="0.1499997mm" shape="pill" />
<smtpad portHints={["pin60"]} pcbX="1.500124mm" pcbY="7.549896mm" width="0.2999994mm" height="1.5999968mm" radius="0.1499997mm" shape="pill" />
<smtpad portHints={["pin59"]} pcbX="1.999996mm" pcbY="7.549896mm" width="0.2999994mm" height="1.5999968mm" radius="0.1499997mm" shape="pill" />
<smtpad portHints={["pin58"]} pcbX="2.500122mm" pcbY="7.549896mm" width="0.2999994mm" height="1.5999968mm" radius="0.1499997mm" shape="pill" />
<smtpad portHints={["pin57"]} pcbX="2.999994mm" pcbY="7.549896mm" width="0.2999994mm" height="1.5999968mm" radius="0.1499997mm" shape="pill" />
<smtpad portHints={["pin56"]} pcbX="3.50012mm" pcbY="7.549896mm" width="0.2999994mm" height="1.5999968mm" radius="0.1499997mm" shape="pill" />
<smtpad portHints={["pin55"]} pcbX="3.999992mm" pcbY="7.549896mm" width="0.2999994mm" height="1.5999968mm" radius="0.1499997mm" shape="pill" />
<smtpad portHints={["pin54"]} pcbX="4.500118mm" pcbY="7.549896mm" width="0.2999994mm" height="1.5999968mm" radius="0.1499997mm" shape="pill" />
<smtpad portHints={["pin53"]} pcbX="4.99999mm" pcbY="7.549896mm" width="0.2999994mm" height="1.5999968mm" radius="0.1499997mm" shape="pill" />
<smtpad portHints={["pin52"]} pcbX="5.500116mm" pcbY="7.549896mm" width="0.2999994mm" height="1.5999968mm" radius="0.1499997mm" shape="pill" />
<smtpad portHints={["pin51"]} pcbX="5.999988mm" pcbY="7.549896mm" width="0.2999994mm" height="1.5999968mm" radius="0.1499997mm" shape="pill" />
<smtpad portHints={["pin50"]} pcbX="7.549896mm" pcbY="5.999988mm" width="1.5999968mm" height="0.2999994mm" radius="0.1499997mm" shape="pill" />
<smtpad portHints={["pin49"]} pcbX="7.549896mm" pcbY="5.500116mm" width="1.5999968mm" height="0.2999994mm" radius="0.1499997mm" shape="pill" />
<smtpad portHints={["pin48"]} pcbX="7.549896mm" pcbY="4.99999mm" width="1.5999968mm" height="0.2999994mm" radius="0.1499997mm" shape="pill" />
<smtpad portHints={["pin47"]} pcbX="7.549896mm" pcbY="4.500118mm" width="1.5999968mm" height="0.2999994mm" radius="0.1499997mm" shape="pill" />
<smtpad portHints={["pin46"]} pcbX="7.549896mm" pcbY="3.999992mm" width="1.5999968mm" height="0.2999994mm" radius="0.1499997mm" shape="pill" />
<smtpad portHints={["pin45"]} pcbX="7.549896mm" pcbY="3.50012mm" width="1.5999968mm" height="0.2999994mm" radius="0.1499997mm" shape="pill" />
<smtpad portHints={["pin44"]} pcbX="7.549896mm" pcbY="2.999994mm" width="1.5999968mm" height="0.2999994mm" radius="0.1499997mm" shape="pill" />
<smtpad portHints={["pin43"]} pcbX="7.549896mm" pcbY="2.500122mm" width="1.5999968mm" height="0.2999994mm" radius="0.1499997mm" shape="pill" />
<smtpad portHints={["pin42"]} pcbX="7.549896mm" pcbY="1.999996mm" width="1.5999968mm" height="0.2999994mm" radius="0.1499997mm" shape="pill" />
<smtpad portHints={["pin41"]} pcbX="7.549896mm" pcbY="1.500124mm" width="1.5999968mm" height="0.2999994mm" radius="0.1499997mm" shape="pill" />
<smtpad portHints={["pin40"]} pcbX="7.549896mm" pcbY="0.999998mm" width="1.5999968mm" height="0.2999994mm" radius="0.1499997mm" shape="pill" />
<smtpad portHints={["pin39"]} pcbX="7.549896mm" pcbY="0.500126mm" width="1.5999968mm" height="0.2999994mm" radius="0.1499997mm" shape="pill" />
<smtpad portHints={["pin38"]} pcbX="7.549896mm" pcbY="0mm" width="1.5999968mm" height="0.2999994mm" radius="0.1499997mm" shape="pill" />
<smtpad portHints={["pin37"]} pcbX="7.549896mm" pcbY="-0.499872mm" width="1.5999968mm" height="0.2999994mm" radius="0.1499997mm" shape="pill" />
<smtpad portHints={["pin36"]} pcbX="7.549896mm" pcbY="-0.999998mm" width="1.5999968mm" height="0.2999994mm" radius="0.1499997mm" shape="pill" />
<smtpad portHints={["pin35"]} pcbX="7.549896mm" pcbY="-1.500124mm" width="1.5999968mm" height="0.2999994mm" radius="0.1499997mm" shape="pill" />
<smtpad portHints={["pin34"]} pcbX="7.549896mm" pcbY="-1.999996mm" width="1.5999968mm" height="0.2999994mm" radius="0.1499997mm" shape="pill" />
<smtpad portHints={["pin33"]} pcbX="7.549896mm" pcbY="-2.500122mm" width="1.5999968mm" height="0.2999994mm" radius="0.1499997mm" shape="pill" />
<smtpad portHints={["pin32"]} pcbX="7.549896mm" pcbY="-2.999994mm" width="1.5999968mm" height="0.2999994mm" radius="0.1499997mm" shape="pill" />
<smtpad portHints={["pin31"]} pcbX="7.549896mm" pcbY="-3.50012mm" width="1.5999968mm" height="0.2999994mm" radius="0.1499997mm" shape="pill" />
<smtpad portHints={["pin30"]} pcbX="7.549896mm" pcbY="-3.999992mm" width="1.5999968mm" height="0.2999994mm" radius="0.1499997mm" shape="pill" />
<smtpad portHints={["pin29"]} pcbX="7.549896mm" pcbY="-4.500118mm" width="1.5999968mm" height="0.2999994mm" radius="0.1499997mm" shape="pill" />
<smtpad portHints={["pin28"]} pcbX="7.549896mm" pcbY="-4.99999mm" width="1.5999968mm" height="0.2999994mm" radius="0.1499997mm" shape="pill" />
<smtpad portHints={["pin27"]} pcbX="7.549896mm" pcbY="-5.500116mm" width="1.5999968mm" height="0.2999994mm" radius="0.1499997mm" shape="pill" />
<smtpad portHints={["pin26"]} pcbX="7.549896mm" pcbY="-5.999988mm" width="1.5999968mm" height="0.2999994mm" radius="0.1499997mm" shape="pill" />
<smtpad portHints={["pin25"]} pcbX="5.999988mm" pcbY="-7.549896mm" width="0.2999994mm" height="1.5999968mm" radius="0.1499997mm" shape="pill" />
<smtpad portHints={["pin24"]} pcbX="5.500116mm" pcbY="-7.549896mm" width="0.2999994mm" height="1.5999968mm" radius="0.1499997mm" shape="pill" />
<smtpad portHints={["pin23"]} pcbX="4.99999mm" pcbY="-7.549896mm" width="0.2999994mm" height="1.5999968mm" radius="0.1499997mm" shape="pill" />
<smtpad portHints={["pin22"]} pcbX="4.500118mm" pcbY="-7.549896mm" width="0.2999994mm" height="1.5999968mm" radius="0.1499997mm" shape="pill" />
<smtpad portHints={["pin21"]} pcbX="3.999992mm" pcbY="-7.549896mm" width="0.2999994mm" height="1.5999968mm" radius="0.1499997mm" shape="pill" />
<smtpad portHints={["pin20"]} pcbX="3.50012mm" pcbY="-7.549896mm" width="0.2999994mm" height="1.5999968mm" radius="0.1499997mm" shape="pill" />
<smtpad portHints={["pin19"]} pcbX="2.999994mm" pcbY="-7.549896mm" width="0.2999994mm" height="1.5999968mm" radius="0.1499997mm" shape="pill" />
<smtpad portHints={["pin18"]} pcbX="2.500122mm" pcbY="-7.549896mm" width="0.2999994mm" height="1.5999968mm" radius="0.1499997mm" shape="pill" />
<smtpad portHints={["pin17"]} pcbX="1.999996mm" pcbY="-7.549896mm" width="0.2999994mm" height="1.5999968mm" radius="0.1499997mm" shape="pill" />
<smtpad portHints={["pin16"]} pcbX="1.500124mm" pcbY="-7.549896mm" width="0.2999994mm" height="1.5999968mm" radius="0.1499997mm" shape="pill" />
<smtpad portHints={["pin15"]} pcbX="0.999998mm" pcbY="-7.549896mm" width="0.2999994mm" height="1.5999968mm" radius="0.1499997mm" shape="pill" />
<smtpad portHints={["pin14"]} pcbX="0.500126mm" pcbY="-7.549896mm" width="0.2999994mm" height="1.5999968mm" radius="0.1499997mm" shape="pill" />
<smtpad portHints={["pin13"]} pcbX="0mm" pcbY="-7.549896mm" width="0.2999994mm" height="1.5999968mm" radius="0.1499997mm" shape="pill" />
<smtpad portHints={["pin12"]} pcbX="-0.499872mm" pcbY="-7.549896mm" width="0.2999994mm" height="1.5999968mm" radius="0.1499997mm" shape="pill" />
<smtpad portHints={["pin11"]} pcbX="-0.999998mm" pcbY="-7.549896mm" width="0.2999994mm" height="1.5999968mm" radius="0.1499997mm" shape="pill" />
<smtpad portHints={["pin10"]} pcbX="-1.500124mm" pcbY="-7.549896mm" width="0.2999994mm" height="1.5999968mm" radius="0.1499997mm" shape="pill" />
<smtpad portHints={["pin9"]} pcbX="-1.999996mm" pcbY="-7.549896mm" width="0.2999994mm" height="1.5999968mm" radius="0.1499997mm" shape="pill" />
<smtpad portHints={["pin8"]} pcbX="-2.500122mm" pcbY="-7.549896mm" width="0.2999994mm" height="1.5999968mm" radius="0.1499997mm" shape="pill" />
<smtpad portHints={["pin7"]} pcbX="-2.999994mm" pcbY="-7.549896mm" width="0.2999994mm" height="1.5999968mm" radius="0.1499997mm" shape="pill" />
<smtpad portHints={["pin6"]} pcbX="-3.50012mm" pcbY="-7.549896mm" width="0.2999994mm" height="1.5999968mm" radius="0.1499997mm" shape="pill" />
<smtpad portHints={["pin5"]} pcbX="-3.999992mm" pcbY="-7.549896mm" width="0.2999994mm" height="1.5999968mm" radius="0.1499997mm" shape="pill" />
<smtpad portHints={["pin4"]} pcbX="-4.500118mm" pcbY="-7.549896mm" width="0.2999994mm" height="1.5999968mm" radius="0.1499997mm" shape="pill" />
<smtpad portHints={["pin3"]} pcbX="-4.99999mm" pcbY="-7.549896mm" width="0.2999994mm" height="1.5999968mm" radius="0.1499997mm" shape="pill" />
<smtpad portHints={["pin2"]} pcbX="-5.500116mm" pcbY="-7.549896mm" width="0.2999994mm" height="1.5999968mm" radius="0.1499997mm" shape="pill" />
<smtpad portHints={["pin1"]} pcbX="-5.999988mm" pcbY="-7.549896mm" width="0.2999994mm" height="1.5999968mm" radius="0.1499997mm" shape="pill" />
<silkscreenpath route={[{"x":-6.250000200000002,"y":6.250000200000002},{"x":-6.250000200000002,"y":-6.250000199999988},{"x":6.250000200000002,"y":-6.250000199999988},{"x":6.250000200000002,"y":6.250000200000002},{"x":-6.250000200000002,"y":6.250000200000002}]} />
<silkscreenpath route={[{"x":-5.25018,"y":-4.9504599999999925},{"x":-5.461114378607903,"y":-4.86125164057006},{"x":-5.547636711767737,"y":-4.6492013415005715},{"x":-5.459322117039065,"y":-4.437891200170839},{"x":-5.247640000000004,"y":-4.350471952880881},{"x":-5.035957882960936,"y":-4.437891200170839},{"x":-4.947643288232264,"y":-4.6492013415005715},{"x":-5.0341656213921055,"y":-4.86125164057006},{"x":-5.245100000000001,"y":-4.9504599999999925}]} />
<silkscreenpath route={[{"x":-6.883400000000002,"y":-7.69619999999999},{"x":-7.032141055997663,"y":-7.545557970296059},{"x":-6.882130000000004,"y":-7.396180575985255},{"x":-6.7321189440023375,"y":-7.545557970296059},{"x":-6.880859999999998,"y":-7.69619999999999}]} />
<silkscreentext text="{NAME}" pcbX="0mm" pcbY="9.2042mm" anchorAlignment="center" fontSize="1mm" />
<courtyardoutline outline={[{"x":-8.4542,"y":8.454200000000014},{"x":8.4542,"y":8.454200000000014},{"x":8.4542,"y":-8.936799999999991},{"x":-8.4542,"y":-8.936799999999991},{"x":-8.4542,"y":8.454200000000014}]} />
      </footprint>}
      cadModel={{
        objUrl: "https://modelcdn.tscircuit.com/easyeda_models/assets/C404010.obj?uuid=dcc1c7ac602c4975b215b1407bde4684",
        stepUrl: "https://modelcdn.tscircuit.com/easyeda_models/assets/C404010.step?uuid=dcc1c7ac602c4975b215b1407bde4684",
        pcbRotationOffset: 0,
        modelOriginPosition: { x: 0, y: 0, z: 0 },
      }}
      {...props}
    />
  )
}