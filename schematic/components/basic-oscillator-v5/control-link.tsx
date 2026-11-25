import { Fragment, type ReactElement } from "react"

// Common front-view coordinates on both boards; mating hardware is not yet selected.
export function ControlLinkConnector({ layer }: { layer: "top" | "bottom" }): ReactElement {
  return <group pcbX={0} pcbY={0} schX={-15} schY={-30}>
    <chip name="J_CONTROL" layer={layer} pcbX={0} pcbY={-43} pcbRotation={0}
      pinLabels={{ pin1: "RACK_5V", pin2: "DGND", pin3: "SEED_RX", pin4: "SEED_TX", pin5: "V3V3D", pin6: "DGND" }}
      footprint={<footprint>
        {[1, 2, 3, 4, 5, 6].map((pin) => <Fragment key={pin}>
          <platedhole portHints={[`pin${pin}`]} pcbX={(pin - 3.5) * 2.54 * (layer === "bottom" ? -1 : 1)} pcbY={0}
            shape="circle" holeDiameter="1mm" outerDiameter="1.7mm" />
        </Fragment>)}
        <silkscreenrect width={15.24} height={2.54} />
        <silkscreentext text="1" pcbX={layer === "bottom" ? 6.35 : -6.35} pcbY={-2} fontSize={0.7} />
        <silkscreentext text="CONTROL" pcbX={0} pcbY={-2} fontSize={0.7} />
      </footprint>} />
    <trace from=".J_CONTROL > .pin6" to="net.DGND" />
    {["RACK_5V", "DGND", "SEED_RX", "SEED_TX", "V3V3D"].map((name) => <Fragment key={name}>
      <net name={name} />
      <trace from={`.J_CONTROL > .${name}`} to={`net.${name}`} />
    </Fragment>)}
  </group>
}
