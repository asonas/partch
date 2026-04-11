import type { ChipProps } from "@tscircuit/props"

const pinLabels = {
  pin2: ["pin2"],
  pin3: ["pin3"],
  pin4: ["pin4"],
  pin5: ["pin5"],
  pin6: ["pin6"],
  pin7: ["pin7"]
} as const

export const PJ_342 = (props: ChipProps<typeof pinLabels>) => {
  return (
    <chip
      pinLabels={pinLabels}
      supplierPartNumbers={{
  "jlcpcb": [
    "C668606"
  ]
}}
      manufacturerPartNumber="PJ_342"
      footprint={<footprint>
        <hole pcbX="2.5500076mm" pcbY="-0mm" diameter="1.5000224mm" />
<hole pcbX="-4.4499784mm" pcbY="-0mm" diameter="1.5000224mm" />
<smtpad portHints={["pin4"]} pcbX="4.649978mm" pcbY="3.2999934mm" width="1.499997mm" height="2.5999948mm" shape="rect" />
<smtpad portHints={["pin7"]} pcbX="4.1500044mm" pcbY="-3.5999928mm" width="1.499997mm" height="1.999996mm" shape="rect" />
<smtpad portHints={["pin3"]} pcbX="2.6500074mm" pcbY="3.5999928mm" width="1.499997mm" height="1.999996mm" shape="rect" />
<smtpad portHints={["pin6"]} pcbX="-1.3499846mm" pcbY="-3.5999928mm" width="1.499997mm" height="1.999996mm" shape="rect" />
<smtpad portHints={["pin2"]} pcbX="-4.649978mm" pcbY="3.5999674mm" width="1.499997mm" height="1.999996mm" shape="rect" />
<smtpad portHints={["pin5"]} pcbX="-4.649978mm" pcbY="-3.5999928mm" width="1.499997mm" height="1.999996mm" shape="rect" />
<silkscreenpath route={[{"x":-8.849969600000009,"y":-2.498547200000189},{"x":-6.849973599999998,"y":-2.498547200000189}]} />
<silkscreenpath route={[{"x":-8.849969600000009,"y":2.5014428000000635},{"x":-6.849973599999998,"y":2.5014428000000635}]} />
<silkscreenpath route={[{"x":-8.849969600000009,"y":2.5014428000000635},{"x":-8.849969600000009,"y":-2.498547200000189}]} />
<silkscreenpath route={[{"x":3.631158600000049,"y":3.201441399999908},{"x":3.6688521999999466,"y":3.201441399999908}]} />
<silkscreenpath route={[{"x":-3.66882679999992,"y":3.201441399999908},{"x":1.6688815999999633,"y":3.201441399999908}]} />
<silkscreenpath route={[{"x":-6.849973599999998,"y":3.201441399999908},{"x":-5.631103800000005,"y":3.201441399999908}]} />
<silkscreenpath route={[{"x":5.13115560000017,"y":-3.1985458000000335},{"x":5.469026400000075,"y":-3.1985458000000335},{"x":5.469026400000075,"y":1.779523999999924}]} />
<silkscreenpath route={[{"x":-0.368833400000085,"y":-3.1985458000000335},{"x":3.1688786000000846,"y":-3.1985458000000335}]} />
<silkscreenpath route={[{"x":-3.66882679999992,"y":-3.1985458000000335},{"x":-2.331110399999943,"y":-3.1985458000000335}]} />
<silkscreenpath route={[{"x":-6.849973599999998,"y":-3.1985458000000335},{"x":-5.631103800000005,"y":-3.1985458000000335}]} />
<silkscreenpath route={[{"x":-6.849973599999998,"y":3.201441399999908},{"x":-6.849973599999998,"y":-3.1985458000000335}]} />
<silkscreenpath route={[{"x":-3.618814200000088,"y":3.2000189999999975},{"x":1.418920200000116,"y":3.2000189999999975}]} />
<silkscreenpath route={[{"x":-3.5188143999999966,"y":-3.199968199999944},{"x":-2.6810970000000225,"y":-3.199968199999944}]} />
<silkscreenpath route={[{"x":-6.849973599999998,"y":3.1764477999998917},{"x":-6.849973599999998,"y":-3.173552200000131}]} />
<silkscreentext text="{NAME}" pcbX="-1.6897858mm" pcbY="5.6112176mm" anchorAlignment="center" fontSize="1mm" />
<courtyardoutline outline={[{"x":-9.102585800000043,"y":4.861217600000032},{"x":5.72301420000008,"y":4.861217600000032},{"x":5.72301420000008,"y":-4.833582399999955},{"x":-9.102585800000043,"y":-4.833582399999955},{"x":-9.102585800000043,"y":4.861217600000032}]} />
      </footprint>}
      
      {...props}
    />
  )
}