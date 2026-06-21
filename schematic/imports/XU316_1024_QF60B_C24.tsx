import type { ChipProps } from "@tscircuit/props"

const pinLabels = {
  pin1: ["X0D05"],
  pin2: ["X0D07"],
  pin3: ["X0D01"],
  pin4: ["VDD8"],
  pin5: ["X0D10"],
  pin6: ["X0D00"],
  pin7: ["X0D11"],
  pin8: ["VDDIOL"],
  pin9: ["X1D00"],
  pin10: ["X1D01"],
  pin11: ["X1D09"],
  pin12: ["VDD7"],
  pin13: ["X1D10"],
  pin14: ["X1D11"],
  pin15: ["XOUT"],
  pin16: ["XIN"],
  pin17: ["VDDIOB182"],
  pin18: ["TDI"],
  pin19: ["VDD6"],
  pin20: ["TDO"],
  pin21: ["RST_N"],
  pin22: ["PLL_AVDD"],
  pin23: ["TMS"],
  pin24: ["TCK"],
  pin25: ["NC"],
  pin26: ["VDDIOB181"],
  pin27: ["VDD5"],
  pin28: ["USB_DM"],
  pin29: ["USB_DP"],
  pin30: ["USB_VDD33"],
  pin31: ["USB_VDD18"],
  pin32: ["X1D13"],
  pin33: ["X1D16"],
  pin34: ["VDD4"],
  pin35: ["X1D17"],
  pin36: ["X1D18"],
  pin37: ["X1D19"],
  pin38: ["VDDIOR"],
  pin39: ["X1D22"],
  pin40: ["X0D29"],
  pin41: ["X0D35"],
  pin42: ["VDD3"],
  pin43: ["X0D36"],
  pin44: ["X0D37"],
  pin45: ["X0D38"],
  pin46: ["X0D40"],
  pin47: ["X0D39"],
  pin48: ["X0D42"],
  pin49: ["VDD2"],
  pin50: ["X0D41"],
  pin51: ["X0D43"],
  pin52: ["VDDIOT"],
  pin53: ["X1D34"],
  pin54: ["X0D30"],
  pin55: ["X0D31"],
  pin56: ["X0D32"],
  pin57: ["VDD1"],
  pin58: ["X0D33"],
  pin59: ["X0D04"],
  pin60: ["X0D06"],
  pin61: ["VDD11"],
  pin62: ["VDD10"],
  pin63: ["VDD12"],
  pin64: ["VDD9"],
  pin65: ["VSS"]
} as const

export const XU316_1024_QF60B_C24 = (props: ChipProps<typeof pinLabels>) => {
  return (
    <chip
      pinLabels={pinLabels}
      supplierPartNumbers={{
  "jlcpcb": [
    "C6617472"
  ]
}}
      manufacturerPartNumber="XU316_1024_QF60B_C24"
      footprint={<footprint>
        <smtpad portHints={["pin65"]} pcbX="0.000127mm" pcbY="0.000127mm" width="3.5999928mm" height="3.5999928mm" shape="rect" />
<smtpad portHints={["pin60"]} pcbX="-2.799715mm" pcbY="3.499993mm" width="0.1999996mm" height="0.7999984mm" shape="rect" />
<smtpad portHints={["pin59"]} pcbX="-2.399919mm" pcbY="3.499993mm" width="0.1999996mm" height="0.7999984mm" shape="rect" />
<smtpad portHints={["pin58"]} pcbX="-1.999869mm" pcbY="3.499993mm" width="0.1999996mm" height="0.7999984mm" shape="rect" />
<smtpad portHints={["pin57"]} pcbX="-1.599819mm" pcbY="3.499993mm" width="0.1999996mm" height="0.7999984mm" shape="rect" />
<smtpad portHints={["pin56"]} pcbX="-1.199769mm" pcbY="3.499993mm" width="0.1999996mm" height="0.7999984mm" shape="rect" />
<smtpad portHints={["pin55"]} pcbX="-0.799719mm" pcbY="3.499993mm" width="0.1999996mm" height="0.7999984mm" shape="rect" />
<smtpad portHints={["pin54"]} pcbX="-0.399923mm" pcbY="3.499993mm" width="0.1999996mm" height="0.7999984mm" shape="rect" />
<smtpad portHints={["pin53"]} pcbX="0.000127mm" pcbY="3.499993mm" width="0.1999996mm" height="0.7999984mm" shape="rect" />
<smtpad portHints={["pin52"]} pcbX="0.400177mm" pcbY="3.499993mm" width="0.1999996mm" height="0.7999984mm" shape="rect" />
<smtpad portHints={["pin51"]} pcbX="0.800227mm" pcbY="3.499993mm" width="0.1999996mm" height="0.7999984mm" shape="rect" />
<smtpad portHints={["pin50"]} pcbX="1.200277mm" pcbY="3.499993mm" width="0.1999996mm" height="0.7999984mm" shape="rect" />
<smtpad portHints={["pin49"]} pcbX="1.600073mm" pcbY="3.499993mm" width="0.1999996mm" height="0.7999984mm" shape="rect" />
<smtpad portHints={["pin48"]} pcbX="2.000123mm" pcbY="3.499993mm" width="0.1999996mm" height="0.7999984mm" shape="rect" />
<smtpad portHints={["pin47"]} pcbX="2.400173mm" pcbY="3.499993mm" width="0.1999996mm" height="0.7999984mm" shape="rect" />
<smtpad portHints={["pin46"]} pcbX="2.800223mm" pcbY="3.499993mm" width="0.1999996mm" height="0.7999984mm" shape="rect" />
<smtpad portHints={["pin45"]} pcbX="3.499993mm" pcbY="2.800223mm" width="0.7999984mm" height="0.1999996mm" shape="rect" />
<smtpad portHints={["pin44"]} pcbX="3.499993mm" pcbY="2.400173mm" width="0.7999984mm" height="0.1999996mm" shape="rect" />
<smtpad portHints={["pin43"]} pcbX="3.499993mm" pcbY="2.000123mm" width="0.7999984mm" height="0.1999996mm" shape="rect" />
<smtpad portHints={["pin42"]} pcbX="3.499993mm" pcbY="1.600327mm" width="0.7999984mm" height="0.1999996mm" shape="rect" />
<smtpad portHints={["pin41"]} pcbX="3.499993mm" pcbY="1.200277mm" width="0.7999984mm" height="0.1999996mm" shape="rect" />
<smtpad portHints={["pin40"]} pcbX="3.499993mm" pcbY="0.800227mm" width="0.7999984mm" height="0.1999996mm" shape="rect" />
<smtpad portHints={["pin39"]} pcbX="3.499993mm" pcbY="0.400177mm" width="0.7999984mm" height="0.1999996mm" shape="rect" />
<smtpad portHints={["pin38"]} pcbX="3.499993mm" pcbY="0.000127mm" width="0.7999984mm" height="0.1999996mm" shape="rect" />
<smtpad portHints={["pin37"]} pcbX="3.499993mm" pcbY="-0.399669mm" width="0.7999984mm" height="0.1999996mm" shape="rect" />
<smtpad portHints={["pin36"]} pcbX="3.499993mm" pcbY="-0.799719mm" width="0.7999984mm" height="0.1999996mm" shape="rect" />
<smtpad portHints={["pin35"]} pcbX="3.499993mm" pcbY="-1.199769mm" width="0.7999984mm" height="0.1999996mm" shape="rect" />
<smtpad portHints={["pin34"]} pcbX="3.499993mm" pcbY="-1.599819mm" width="0.7999984mm" height="0.1999996mm" shape="rect" />
<smtpad portHints={["pin33"]} pcbX="3.499993mm" pcbY="-1.999869mm" width="0.7999984mm" height="0.1999996mm" shape="rect" />
<smtpad portHints={["pin32"]} pcbX="3.499993mm" pcbY="-2.399665mm" width="0.7999984mm" height="0.1999996mm" shape="rect" />
<smtpad portHints={["pin31"]} pcbX="3.499993mm" pcbY="-2.799715mm" width="0.7999984mm" height="0.1999996mm" shape="rect" />
<smtpad portHints={["pin30"]} pcbX="2.800223mm" pcbY="-3.499993mm" width="0.1999996mm" height="0.7999984mm" shape="rect" />
<smtpad portHints={["pin29"]} pcbX="2.400173mm" pcbY="-3.499993mm" width="0.1999996mm" height="0.7999984mm" shape="rect" />
<smtpad portHints={["pin28"]} pcbX="2.000123mm" pcbY="-3.499993mm" width="0.1999996mm" height="0.7999984mm" shape="rect" />
<smtpad portHints={["pin27"]} pcbX="1.600073mm" pcbY="-3.499993mm" width="0.1999996mm" height="0.7999984mm" shape="rect" />
<smtpad portHints={["pin26"]} pcbX="1.200277mm" pcbY="-3.499993mm" width="0.1999996mm" height="0.7999984mm" shape="rect" />
<smtpad portHints={["pin25"]} pcbX="0.800227mm" pcbY="-3.499993mm" width="0.1999996mm" height="0.7999984mm" shape="rect" />
<smtpad portHints={["pin24"]} pcbX="0.400177mm" pcbY="-3.499993mm" width="0.1999996mm" height="0.7999984mm" shape="rect" />
<smtpad portHints={["pin23"]} pcbX="0.000127mm" pcbY="-3.499993mm" width="0.1999996mm" height="0.7999984mm" shape="rect" />
<smtpad portHints={["pin22"]} pcbX="-0.399923mm" pcbY="-3.499993mm" width="0.1999996mm" height="0.7999984mm" shape="rect" />
<smtpad portHints={["pin21"]} pcbX="-0.799719mm" pcbY="-3.499993mm" width="0.1999996mm" height="0.7999984mm" shape="rect" />
<smtpad portHints={["pin20"]} pcbX="-1.199769mm" pcbY="-3.499993mm" width="0.1999996mm" height="0.7999984mm" shape="rect" />
<smtpad portHints={["pin19"]} pcbX="-1.599819mm" pcbY="-3.499993mm" width="0.1999996mm" height="0.7999984mm" shape="rect" />
<smtpad portHints={["pin18"]} pcbX="-1.999869mm" pcbY="-3.499993mm" width="0.1999996mm" height="0.7999984mm" shape="rect" />
<smtpad portHints={["pin17"]} pcbX="-2.399919mm" pcbY="-3.499993mm" width="0.1999996mm" height="0.7999984mm" shape="rect" />
<smtpad portHints={["pin16"]} pcbX="-2.799715mm" pcbY="-3.499993mm" width="0.1999996mm" height="0.7999984mm" shape="rect" />
<smtpad portHints={["pin15"]} pcbX="-3.499993mm" pcbY="-2.799715mm" width="0.7999984mm" height="0.1999996mm" shape="rect" />
<smtpad portHints={["pin14"]} pcbX="-3.499993mm" pcbY="-2.399665mm" width="0.7999984mm" height="0.1999996mm" shape="rect" />
<smtpad portHints={["pin13"]} pcbX="-3.499993mm" pcbY="-1.999869mm" width="0.7999984mm" height="0.1999996mm" shape="rect" />
<smtpad portHints={["pin12"]} pcbX="-3.499993mm" pcbY="-1.599819mm" width="0.7999984mm" height="0.1999996mm" shape="rect" />
<smtpad portHints={["pin11"]} pcbX="-3.499993mm" pcbY="-1.199769mm" width="0.7999984mm" height="0.1999996mm" shape="rect" />
<smtpad portHints={["pin10"]} pcbX="-3.499993mm" pcbY="-0.799719mm" width="0.7999984mm" height="0.1999996mm" shape="rect" />
<smtpad portHints={["pin9"]} pcbX="-3.499993mm" pcbY="-0.399669mm" width="0.7999984mm" height="0.1999996mm" shape="rect" />
<smtpad portHints={["pin8"]} pcbX="-3.499993mm" pcbY="0.000127mm" width="0.7999984mm" height="0.1999996mm" shape="rect" />
<smtpad portHints={["pin7"]} pcbX="-3.499993mm" pcbY="0.400177mm" width="0.7999984mm" height="0.1999996mm" shape="rect" />
<smtpad portHints={["pin6"]} pcbX="-3.499993mm" pcbY="0.800227mm" width="0.7999984mm" height="0.1999996mm" shape="rect" />
<smtpad portHints={["pin5"]} pcbX="-3.499993mm" pcbY="1.200277mm" width="0.7999984mm" height="0.1999996mm" shape="rect" />
<smtpad portHints={["pin4"]} pcbX="-3.499993mm" pcbY="1.600327mm" width="0.7999984mm" height="0.1999996mm" shape="rect" />
<smtpad portHints={["pin3"]} pcbX="-3.499993mm" pcbY="2.000123mm" width="0.7999984mm" height="0.1999996mm" shape="rect" />
<smtpad portHints={["pin2"]} pcbX="-3.499993mm" pcbY="2.400173mm" width="0.7999984mm" height="0.1999996mm" shape="rect" />
<smtpad portHints={["pin1"]} pcbX="-3.499993mm" pcbY="2.800223mm" width="0.7999984mm" height="0.1999996mm" shape="rect" />
<smtpad portHints={["pin64"]} pcbX="0.000127mm" pcbY="2.499995mm" width="3.5999928mm" height="0.5999988mm" shape="rect" />
<smtpad portHints={["pin62"]} pcbX="0.000127mm" pcbY="-2.499995mm" width="3.5999928mm" height="0.5999988mm" shape="rect" />
<smtpad portHints={["pin61"]} pcbX="-2.499995mm" pcbY="0.000127mm" width="0.5999988mm" height="3.5999928mm" shape="rect" />
<smtpad portHints={["pin63"]} pcbX="2.499995mm" pcbY="0.000127mm" width="0.5999988mm" height="3.5999928mm" shape="rect" />
<silkscreenpath route={[{"x":-3.1997903999999835,"y":3.5000691999998708},{"x":-3.4998913999999104,"y":3.5000691999998708},{"x":-3.4998659999998836,"y":3.131337399999893}]} />
<silkscreenpath route={[{"x":3.500069200000098,"y":3.131337399999893},{"x":3.500069200000098,"y":3.5000691999998708},{"x":3.1312866000000668,"y":3.5000945999998976}]} />
<silkscreenpath route={[{"x":3.1312866000000668,"y":-3.499866000000111},{"x":3.500094600000125,"y":-3.499866000000111},{"x":3.500069200000098,"y":-3.130905600000119}]} />
<silkscreenpath route={[{"x":-3.4998913999999104,"y":-3.130905600000119},{"x":-3.4998659999998836,"y":-3.499866000000111},{"x":-3.130956400000059,"y":-3.499866000000111}]} />
<silkscreenpath route={[{"x":-4.134993000000009,"y":2.80022299999996},{"x":-4.139320420061267,"y":2.76735298127187},{"x":-4.152007773719333,"y":2.7367229999999836},{"x":-4.172190438789357,"y":2.7104204387891286},{"x":-4.198492999999985,"y":2.690237773719332},{"x":-4.229122981271985,"y":2.677550420061266},{"x":-4.261992999999961,"y":2.6732230000000072},{"x":-4.294863018727938,"y":2.677550420061266},{"x":-4.325493000000051,"y":2.690237773719332},{"x":-4.351795561210679,"y":2.7104204387891286},{"x":-4.371978226280476,"y":2.7367229999999836},{"x":-4.384665579938769,"y":2.76735298127187},{"x":-4.388993000000028,"y":2.80022299999996},{"x":-4.384665579938769,"y":2.83309301872805},{"x":-4.371978226280476,"y":2.8637229999999363},{"x":-4.351795561210679,"y":2.890025561210564},{"x":-4.325493000000051,"y":2.9102082262804743},{"x":-4.294863018727938,"y":2.922895579938654},{"x":-4.261992999999961,"y":2.9272229999999126},{"x":-4.229122981271985,"y":2.922895579938654},{"x":-4.198492999999985,"y":2.9102082262804743},{"x":-4.172190438789357,"y":2.890025561210564},{"x":-4.152007773719333,"y":2.8637229999999363},{"x":-4.139320420061267,"y":2.83309301872805},{"x":-4.134993000000009,"y":2.80022299999996}]} />
<silkscreentext text="{NAME}" pcbX="-0.253873mm" pcbY="4.911727mm" anchorAlignment="center" fontSize="1mm" />
<courtyardoutline outline={[{"x":-4.644072999999935,"y":4.161726999999928},{"x":4.136327000000051,"y":4.161726999999928},{"x":4.136327000000051,"y":-4.136072999999897},{"x":-4.644072999999935,"y":-4.136072999999897},{"x":-4.644072999999935,"y":4.161726999999928}]} />
      </footprint>}
      cadModel={{
        objUrl: "https://modelcdn.tscircuit.com/easyeda_models/assets/C6617472.obj?uuid=6bd8323f080146bbaea0bdd4bfbbedaa",
        stepUrl: "https://modelcdn.tscircuit.com/easyeda_models/assets/C6617472.step?uuid=6bd8323f080146bbaea0bdd4bfbbedaa",
        pcbRotationOffset: 0,
        modelOriginPosition: { x: -0.00010160000010728254, y: -0.0001015999999935957, z: -0.01 },
      }}
      {...props}
    />
  )
}