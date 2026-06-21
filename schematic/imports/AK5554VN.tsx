import type { ChipProps } from "@tscircuit/props"

const pinLabels = {
  pin1: ["NC1"],
  pin2: ["VREFL1"],
  pin3: ["VREFH1"],
  pin4: ["AIN2N"],
  pin5: ["AIN2P"],
  pin6: ["AVDD"],
  pin7: ["AVSS"],
  pin8: ["AIN3P"],
  pin9: ["AIN3N"],
  pin10: ["VREFH2"],
  pin11: ["VREFL2"],
  pin12: ["NC2"],
  pin13: ["AIN4N"],
  pin14: ["AIN4P"],
  pin15: ["TEST"],
  pin16: ["MCLK"],
  pin17: ["TVDD"],
  pin18: ["DVSS"],
  pin19: ["VDD18"],
  pin20: ["PDN"],
  pin21: ["PW0"],
  pin22: ["PW1"],
  pin23: ["PW2"],
  pin24: ["MSN"],
  pin25: ["pin25"],
  pin26: ["pin26"],
  pin27: ["pin27"],
  pin28: ["pin28"],
  pin29: ["pin29"],
  pin30: ["OVF"],
  pin31: ["pin31"],
  pin32: ["pin32"],
  pin33: ["pin33"],
  pin34: ["pin34"],
  pin35: ["pin35"],
  pin36: ["pin36"],
  pin37: ["pin37"],
  pin38: ["pin38"],
  pin39: ["TDM0"],
  pin40: ["TDM1"],
  pin41: ["pin41"],
  pin42: ["I2C"],
  pin43: ["DP"],
  pin44: ["pin44"],
  pin45: ["LDOE"],
  pin46: ["ODP"],
  pin47: ["AIN1P"],
  pin48: ["AIN1N"],
  pin49: ["EP"]
} as const

export const AK5554VN = (props: ChipProps<typeof pinLabels>) => {
  return (
    <chip
      pinLabels={pinLabels}
      supplierPartNumbers={{
  "jlcpcb": [
    "C2651627"
  ]
}}
      manufacturerPartNumber="AK5554VN"
      footprint={<footprint>
        <smtpad portHints={["pin1"]} pcbX="-2.750058mm" pcbY="-3.427476mm" width="0.2800096mm" height="0.6999986mm" shape="rect" />
<smtpad portHints={["pin2"]} pcbX="-2.249932mm" pcbY="-3.427476mm" width="0.2800096mm" height="0.6999986mm" shape="rect" />
<smtpad portHints={["pin3"]} pcbX="-1.75006mm" pcbY="-3.427476mm" width="0.2800096mm" height="0.6999986mm" shape="rect" />
<smtpad portHints={["pin4"]} pcbX="-1.249934mm" pcbY="-3.427476mm" width="0.2800096mm" height="0.6999986mm" shape="rect" />
<smtpad portHints={["pin5"]} pcbX="-0.750062mm" pcbY="-3.427476mm" width="0.2800096mm" height="0.6999986mm" shape="rect" />
<smtpad portHints={["pin6"]} pcbX="-0.249936mm" pcbY="-3.427476mm" width="0.2800096mm" height="0.6999986mm" shape="rect" />
<smtpad portHints={["pin7"]} pcbX="0.249936mm" pcbY="-3.427476mm" width="0.2800096mm" height="0.6999986mm" shape="rect" />
<smtpad portHints={["pin8"]} pcbX="0.750062mm" pcbY="-3.427476mm" width="0.2800096mm" height="0.6999986mm" shape="rect" />
<smtpad portHints={["pin9"]} pcbX="1.249934mm" pcbY="-3.427476mm" width="0.2800096mm" height="0.6999986mm" shape="rect" />
<smtpad portHints={["pin10"]} pcbX="1.75006mm" pcbY="-3.427476mm" width="0.2800096mm" height="0.6999986mm" shape="rect" />
<smtpad portHints={["pin11"]} pcbX="2.249932mm" pcbY="-3.427476mm" width="0.2800096mm" height="0.6999986mm" shape="rect" />
<smtpad portHints={["pin12"]} pcbX="2.750058mm" pcbY="-3.427476mm" width="0.2800096mm" height="0.6999986mm" shape="rect" />
<smtpad portHints={["pin13"]} pcbX="3.427476mm" pcbY="-2.750058mm" width="0.6999986mm" height="0.2800096mm" shape="rect" />
<smtpad portHints={["pin14"]} pcbX="3.427476mm" pcbY="-2.249932mm" width="0.6999986mm" height="0.2800096mm" shape="rect" />
<smtpad portHints={["pin15"]} pcbX="3.427476mm" pcbY="-1.75006mm" width="0.6999986mm" height="0.2800096mm" shape="rect" />
<smtpad portHints={["pin16"]} pcbX="3.427476mm" pcbY="-1.249934mm" width="0.6999986mm" height="0.2800096mm" shape="rect" />
<smtpad portHints={["pin17"]} pcbX="3.427476mm" pcbY="-0.750062mm" width="0.6999986mm" height="0.2800096mm" shape="rect" />
<smtpad portHints={["pin18"]} pcbX="3.427476mm" pcbY="-0.249936mm" width="0.6999986mm" height="0.2800096mm" shape="rect" />
<smtpad portHints={["pin19"]} pcbX="3.427476mm" pcbY="0.249936mm" width="0.6999986mm" height="0.2800096mm" shape="rect" />
<smtpad portHints={["pin20"]} pcbX="3.427476mm" pcbY="0.750062mm" width="0.6999986mm" height="0.2800096mm" shape="rect" />
<smtpad portHints={["pin21"]} pcbX="3.427476mm" pcbY="1.249934mm" width="0.6999986mm" height="0.2800096mm" shape="rect" />
<smtpad portHints={["pin22"]} pcbX="3.427476mm" pcbY="1.75006mm" width="0.6999986mm" height="0.2800096mm" shape="rect" />
<smtpad portHints={["pin23"]} pcbX="3.427476mm" pcbY="2.249932mm" width="0.6999986mm" height="0.2800096mm" shape="rect" />
<smtpad portHints={["pin24"]} pcbX="3.427476mm" pcbY="2.750058mm" width="0.6999986mm" height="0.2800096mm" shape="rect" />
<smtpad portHints={["pin25"]} pcbX="2.750058mm" pcbY="3.427476mm" width="0.2800096mm" height="0.6999986mm" shape="rect" />
<smtpad portHints={["pin26"]} pcbX="2.249932mm" pcbY="3.427476mm" width="0.2800096mm" height="0.6999986mm" shape="rect" />
<smtpad portHints={["pin27"]} pcbX="1.75006mm" pcbY="3.427476mm" width="0.2800096mm" height="0.6999986mm" shape="rect" />
<smtpad portHints={["pin28"]} pcbX="1.249934mm" pcbY="3.427476mm" width="0.2800096mm" height="0.6999986mm" shape="rect" />
<smtpad portHints={["pin29"]} pcbX="0.750062mm" pcbY="3.427476mm" width="0.2800096mm" height="0.6999986mm" shape="rect" />
<smtpad portHints={["pin30"]} pcbX="0.249936mm" pcbY="3.427476mm" width="0.2800096mm" height="0.6999986mm" shape="rect" />
<smtpad portHints={["pin31"]} pcbX="-0.249936mm" pcbY="3.427476mm" width="0.2800096mm" height="0.6999986mm" shape="rect" />
<smtpad portHints={["pin32"]} pcbX="-0.750062mm" pcbY="3.427476mm" width="0.2800096mm" height="0.6999986mm" shape="rect" />
<smtpad portHints={["pin33"]} pcbX="-1.249934mm" pcbY="3.427476mm" width="0.2800096mm" height="0.6999986mm" shape="rect" />
<smtpad portHints={["pin34"]} pcbX="-1.75006mm" pcbY="3.427476mm" width="0.2800096mm" height="0.6999986mm" shape="rect" />
<smtpad portHints={["pin35"]} pcbX="-2.249932mm" pcbY="3.427476mm" width="0.2800096mm" height="0.6999986mm" shape="rect" />
<smtpad portHints={["pin36"]} pcbX="-2.750058mm" pcbY="3.427476mm" width="0.2800096mm" height="0.6999986mm" shape="rect" />
<smtpad portHints={["pin37"]} pcbX="-3.427476mm" pcbY="2.750058mm" width="0.6999986mm" height="0.2800096mm" shape="rect" />
<smtpad portHints={["pin38"]} pcbX="-3.427476mm" pcbY="2.249932mm" width="0.6999986mm" height="0.2800096mm" shape="rect" />
<smtpad portHints={["pin39"]} pcbX="-3.427476mm" pcbY="1.75006mm" width="0.6999986mm" height="0.2800096mm" shape="rect" />
<smtpad portHints={["pin40"]} pcbX="-3.427476mm" pcbY="1.249934mm" width="0.6999986mm" height="0.2800096mm" shape="rect" />
<smtpad portHints={["pin41"]} pcbX="-3.427476mm" pcbY="0.750062mm" width="0.6999986mm" height="0.2800096mm" shape="rect" />
<smtpad portHints={["pin42"]} pcbX="-3.427476mm" pcbY="0.249936mm" width="0.6999986mm" height="0.2800096mm" shape="rect" />
<smtpad portHints={["pin43"]} pcbX="-3.427476mm" pcbY="-0.249936mm" width="0.6999986mm" height="0.2800096mm" shape="rect" />
<smtpad portHints={["pin44"]} pcbX="-3.427476mm" pcbY="-0.750062mm" width="0.6999986mm" height="0.2800096mm" shape="rect" />
<smtpad portHints={["pin45"]} pcbX="-3.427476mm" pcbY="-1.249934mm" width="0.6999986mm" height="0.2800096mm" shape="rect" />
<smtpad portHints={["pin46"]} pcbX="-3.427476mm" pcbY="-1.75006mm" width="0.6999986mm" height="0.2800096mm" shape="rect" />
<smtpad portHints={["pin47"]} pcbX="-3.427476mm" pcbY="-2.249932mm" width="0.6999986mm" height="0.2800096mm" shape="rect" />
<smtpad portHints={["pin48"]} pcbX="-3.427476mm" pcbY="-2.750058mm" width="0.6999986mm" height="0.2800096mm" shape="rect" />
<smtpad portHints={["pin49"]} pcbX="0mm" pcbY="0mm" width="5.0999898mm" height="5.0999898mm" shape="rect" />
<silkscreenpath route={[{"x":-3.5761929999999893,"y":3.080511999999999},{"x":-3.5761929999999893,"y":3.5761929999998756},{"x":-3.0805120000001125,"y":3.5761929999998756}]} />
<silkscreenpath route={[{"x":3.5761929999998756,"y":3.080511999999999},{"x":3.5761929999998756,"y":3.5761929999998756},{"x":3.080511999999999,"y":3.5761929999998756}]} />
<silkscreenpath route={[{"x":-3.5761929999999893,"y":-3.080511999999999},{"x":-3.5761929999999893,"y":-3.5761929999999893},{"x":-3.0805120000001125,"y":-3.5761929999999893}]} />
<silkscreenpath route={[{"x":3.5761929999998756,"y":-3.080511999999999},{"x":3.5761929999998756,"y":-3.5761929999999893},{"x":3.080511999999999,"y":-3.5761929999999893}]} />
<silkscreenpath route={[{"x":-2.675128000000086,"y":-4.040123999999992},{"x":-2.6776811778362344,"y":-4.05951731104949},{"x":-2.685166716494564,"y":-4.077588999999989},{"x":-2.697074488885846,"y":-4.093107511114226},{"x":-2.71259299999997,"y":-4.105015283505509},{"x":-2.730664688950583,"y":-4.112500822163838},{"x":-2.750058000000081,"y":-4.1150539999999864},{"x":-2.769451311049579,"y":-4.112500822163838},{"x":-2.787523000000192,"y":-4.105015283505509},{"x":-2.8030415111144293,"y":-4.093107511114226},{"x":-2.814949283505598,"y":-4.077588999999989},{"x":-2.8224348221639275,"y":-4.05951731104949},{"x":-2.8249880000000758,"y":-4.040123999999992},{"x":-2.8224348221639275,"y":-4.0207306889504935},{"x":-2.814949283505598,"y":-4.002658999999994},{"x":-2.8030415111144293,"y":-3.987140488885643},{"x":-2.787523000000192,"y":-3.975232716494361},{"x":-2.769451311049579,"y":-3.9677471778360314},{"x":-2.750058000000081,"y":-3.965193999999883},{"x":-2.730664688950583,"y":-3.9677471778360314},{"x":-2.71259299999997,"y":-3.975232716494361},{"x":-2.697074488885846,"y":-3.987140488885643},{"x":-2.685166716494564,"y":-4.002658999999994},{"x":-2.6776811778362344,"y":-4.0207306889504935},{"x":-2.675128000000086,"y":-4.040123999999992}]} />
<silkscreentext text="{NAME}" pcbX="-0.0127mm" pcbY="4.7846mm" anchorAlignment="center" fontSize="1mm" />
<courtyardoutline outline={[{"x":-4.034600000000069,"y":4.034599999999955},{"x":4.009199999999851,"y":4.034599999999955},{"x":4.009199999999851,"y":-4.364799999999832},{"x":-4.034600000000069,"y":-4.364799999999832},{"x":-4.034600000000069,"y":4.034599999999955}]} />
      </footprint>}
      cadModel={{
        objUrl: "https://modelcdn.tscircuit.com/easyeda_models/assets/C2651627.obj?uuid=876fe459a35948028168c233cb2fe390",
        stepUrl: "https://modelcdn.tscircuit.com/easyeda_models/assets/C2651627.step?uuid=876fe459a35948028168c233cb2fe390",
        pcbRotationOffset: 90,
        modelOriginPosition: { x: 0.000012699999956566899, y: -0.000012700000070253736, z: 0.01 },
      }}
      {...props}
    />
  )
}