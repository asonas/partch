import type { ReactElement } from "react"
import { B5819W } from "./imports/B5819W"
import { DaisySeed3Socket } from "./components/basic-oscillator-v4/daisy-seed3-socket"
import { EurorackPowerHeader } from "./components/basic-oscillator-v4/eurorack-power-header"
import { MidiCardSocket } from "./components/basic-oscillator-v4/midi-card-socket"
import { PanelInterfaceConnector } from "./components/basic-oscillator-v4/panel-interface"
import { RackPowerBlock } from "./components/basic-oscillator-v4/power-input"
import { XiaoControlCardConnector } from "./components/basic-oscillator-v5/xiao-control-card-connector"

export default function BasicOscillatorV5InterfaceBoard(): ReactElement {
  return (
    <board width="39mm" height="110mm" layers={4} minTraceWidth="0.15mm" minViaHoleDiameter="0.3mm" minViaPadDiameter="0.6mm">
      <net name="AGND" />
      <net name="DGND" />
      <net name="V3V3A" />
      <net name="V3V3D" />
      <net name="RACK_5V" />
      <net name="SEED_VIN" />
      <net name="P12V" />
      <net name="P12V_PROTECTED" />
      <net name="M12V" />
      <net name="M12V_PROTECTED" />
      <net name="XIAO_TX" />
      <net name="XIAO_RX" />
      <net name="MIDI_IN_TIP" />
      <net name="MIDI_IN_RING" />
      <net name="MIDI_THRU_TIP" />
      <net name="MIDI_THRU_RING" />
      <net name="MIDI_RX" />

      <DaisySeed3Socket name="J_SEED3" layer="bottom" pcbX={0} pcbY={8} />
      <PanelInterfaceConnector name="J_PANEL" gender="male" layer="top" pcbX={15} pcbY={0} pcbRotation={0} schX={0} schY={0} />
      <EurorackPowerHeader name="J_POWER" layer="bottom" pcbX={0} pcbY={48} />
      <MidiCardSocket name="J_MIDI_CARD" layer="bottom" pcbX={5} pcbY={-20} pcbRotation={-90} schX={-14} schY={-6} />
      <XiaoControlCardConnector name="J_XIAO_CARD" gender="female" layer="bottom" pcbX={0} pcbY={-43} />

      <trace from=".J_POWER > .P12V_A" to="net.P12V" />
      <trace from=".J_POWER > .P12V_B" to="net.P12V" />
      <trace from=".J_POWER > .M12V_A" to="net.M12V" />
      <trace from=".J_POWER > .M12V_B" to="net.M12V" />
      <trace from=".J_POWER > .DGND_A" to="net.DGND" />
      <trace from=".J_POWER > .DGND_B" to="net.DGND" />
      <trace from=".J_POWER > .DGND_C" to="net.DGND" />
      <trace from=".J_POWER > .DGND_D" to="net.DGND" />
      <trace from=".J_POWER > .DGND_E" to="net.DGND" />
      <trace from=".J_POWER > .DGND_F" to="net.DGND" />
      <RackPowerBlock pcbX={0} pcbY={36} />

      <B5819W name="D_SEED_RACK" layer="top" pcbX={13} pcbY={20} />
      <trace from=".D_SEED_RACK > .pin1" to="net.RACK_5V" />
      <trace from=".D_SEED_RACK > .pin2" to="net.SEED_VIN" />
      <trace from=".J_SEED3 > .VIN" to="net.SEED_VIN" />
      <trace from=".J_SEED3 > .DGND" to="net.DGND" />

      <trace from=".J_XIAO_CARD > .RACK_5V_A" to="net.RACK_5V" />
      <trace from=".J_XIAO_CARD > .RACK_5V_B" to="net.RACK_5V" />
      <trace from=".J_XIAO_CARD > .DGND_A" to="net.DGND" />
      <trace from=".J_XIAO_CARD > .DGND_B" to="net.DGND" />
      <trace displayName="XIAO_TX_TO_SEED_D1_USART3_RX" from=".J_XIAO_CARD > .XIAO_TX" to=".J_SEED3 > .D1" />
      <trace displayName="SEED_D2_USART3_TX_TO_XIAO_RX" from=".J_SEED3 > .D2" to=".J_XIAO_CARD > .XIAO_RX" />

      <trace from=".J_SEED3 > .V3V3D" to=".J_MIDI_CARD > .V3V3D" />
      <trace from=".J_MIDI_CARD > .DGND_A" to="net.DGND" />
      <trace from=".J_MIDI_CARD > .DGND_B" to="net.DGND" />
      <trace displayName="PANEL_MIDI_IN_TIP_TO_MIDI_CARD" from=".J_PANEL_male > .MIDI_IN_TIP" to=".J_MIDI_CARD > .MIDI_IN_TIP" />
      <trace from=".J_PANEL_male > .MIDI_IN_RING" to=".J_MIDI_CARD > .MIDI_IN_RING" />
      <trace displayName="PANEL_MIDI_THRU_TIP_TO_MIDI_CARD" from=".J_PANEL_male > .MIDI_THRU_TIP" to=".J_MIDI_CARD > .MIDI_THRU_TIP" />
      <trace from=".J_PANEL_male > .MIDI_THRU_RING" to=".J_MIDI_CARD > .MIDI_THRU_RING" />
      <trace displayName="MIDI_CARD_RX_TO_SEED_USART1_RX" from=".J_MIDI_CARD > .MIDI_RX" to=".J_SEED3 > .USART1_RX" />

      <silkscreentext text="BASIC OSCILLATOR V5 INTERFACE" pcbX={0} pcbY={-52} fontSize={0.8} />
      <silkscreentext text="XIAO CARD 1" pcbX={0} pcbY={-47} fontSize={0.7} />
    </board>
  )
}
