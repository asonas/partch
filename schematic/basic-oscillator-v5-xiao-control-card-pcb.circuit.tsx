import type { ReactElement } from "react"
import { XiaoBatPower } from "./components/basic-oscillator-v5/xiao-bat-power"
import { XiaoControlCardConnector } from "./components/basic-oscillator-v5/xiao-control-card-connector"
import { XiaoRp2350Socket } from "./components/basic-oscillator-v5/xiao-rp2350-socket"

const TestPoint = ({ name, net, pcbX }: { name: string; net: string; pcbX: number }): ReactElement => (
  <group>
    <testpoint name={name} footprintVariant="pad" padShape="circle" padDiameter="1mm" pcbX={pcbX} pcbY={-14} layer="top" />
    <trace from={`.${name} > .pin1`} to={`net.${net}`} />
  </group>
)

export default function BasicOscillatorV5XiaoControlCard(): ReactElement {
  return (
    <board width="38mm" height="34mm" layers={2}>
      <net name="RACK_5V" />
      <net name="DGND" />
      <net name="XIAO_TX" />
      <net name="XIAO_RX" />
      <net name="BAT_3V6" />
      <net name="XIAO_BAT" />
      <XiaoControlCardConnector name="J_MAIN" gender="male" layer="bottom" pcbX={0} pcbY={14} />
      <XiaoRp2350Socket name="U_XIAO" layer="top" pcbX={0} pcbY={0} />
      <XiaoBatPower />
      <trace from=".J_MAIN > .RACK_5V_A" to="net.RACK_5V" />
      <trace from=".J_MAIN > .RACK_5V_B" to="net.RACK_5V" />
      <trace from=".J_MAIN > .DGND_A" to="net.DGND" />
      <trace from=".J_MAIN > .DGND_B" to="net.DGND" />
      <trace from=".J_MAIN > .XIAO_TX" to="net.XIAO_TX" />
      <trace from=".J_MAIN > .XIAO_RX" to="net.XIAO_RX" />
      <trace from=".U_XIAO > .TX" to="net.XIAO_TX" />
      <trace from=".U_XIAO > .RX" to="net.XIAO_RX" />
      <trace from=".U_XIAO > .GND" to="net.DGND" />
      <trace from=".U_XIAO > .BAT_GND" to="net.DGND" />
      <trace from=".U_XIAO > .BAT" to="net.XIAO_BAT" />
      <TestPoint name="TP_TX" net="XIAO_TX" pcbX={-9} />
      <TestPoint name="TP_RX" net="XIAO_RX" pcbX={-3} />
      <TestPoint name="TP_BAT" net="XIAO_BAT" pcbX={3} />
      <TestPoint name="TP_DGND" net="DGND" pcbX={9} />
      <silkscreentext text="BASIC OSCILLATOR V5 XIAO CONTROL" pcbX={0} pcbY={-16} fontSize={0.8} />
      <silkscreentext text="PANEL" pcbX={0} pcbY={16} fontSize={0.8} />
    </board>
  )
}
