import type { ReactElement } from "react"
import { B5819W } from "./imports/B5819W"
import { DaisySeed3Socket } from "./components/basic-oscillator-v4/daisy-seed3-socket"
import { EurorackPowerHeader } from "./components/basic-oscillator-v4/eurorack-power-header"
import { MidiCardSocket } from "./components/basic-oscillator-v4/midi-card-socket"
import { PanelInterfaceConnector } from "./components/basic-oscillator-v4/panel-interface"
import { RackPowerBlock } from "./components/basic-oscillator-v4/power-input"
import { ControlLinkConnector } from "./components/basic-oscillator-v5/control-link"

export default function BasicOscillatorV5InterfaceBoard(): ReactElement {
  return (
    <board width="39mm" height="110mm" layers={4} routingDisabled minTraceWidth="0.15mm" minViaHoleDiameter="0.3mm" minViaPadDiameter="0.6mm">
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
      <net name="MIDI_IN_TIP" />
      <net name="MIDI_IN_RING" />
      <net name="MIDI_THRU_TIP" />
      <net name="MIDI_THRU_RING" />
      <net name="MIDI_RX" />

      <DaisySeed3Socket name="J_SEED3" schX={-30} schY={0} layer="bottom" pcbX={0} pcbY={8} />
      <PanelInterfaceConnector name="J_PANEL" gender="male" layer="top" pcbX={15} pcbY={0} pcbRotation={0} schX={-55} schY={0} />
      <EurorackPowerHeader name="J_POWER" schX={-70} schY={40} layer="bottom" pcbX={0} pcbY={48} />
      <MidiCardSocket name="J_MIDI_CARD" layer="bottom" pcbX={5} pcbY={-20} pcbRotation={-90} schX={-55} schY={-25} />
      <ControlLinkConnector layer="top" />
      <hole name="H1" diameter="3.2mm" pcbX={-16} pcbY={50} />
      <hole name="H2" diameter="3.2mm" pcbX={16} pcbY={50} />
      <hole name="H3" diameter="3.2mm" pcbX={-16} pcbY={-52} />
      <hole name="H4" diameter="3.2mm" pcbX={16} pcbY={-52} />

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
      <RackPowerBlock pcbX={0} pcbY={36} schX={-35} schY={40} />

      <B5819W name="D_SEED_RACK" schX={-30} schY={22} layer="top" pcbX={13} pcbY={20} />
      <trace from=".D_SEED_RACK > .anode" to="net.RACK_5V" />
      <trace from=".D_SEED_RACK > .cathode" to="net.SEED_VIN" />
      <trace from=".J_SEED3 > .VIN" to="net.SEED_VIN" />
      <trace from=".J_SEED3 > .DGND" to="net.DGND" />

      <trace from="net.SEED_RX" to=".J_SEED3 > .D1" />
      <trace from=".J_SEED3 > .D2" to="net.SEED_TX" />

      <trace from=".J_SEED3 > .V3V3D" to=".J_MIDI_CARD > .V3V3D" />
      <trace from=".J_SEED3 > .V3V3D" to="net.V3V3D" />
      <trace from=".J_MIDI_CARD > .DGND_A" to="net.DGND" />
      <trace from=".J_MIDI_CARD > .DGND_B" to="net.DGND" />
      <trace displayName="PANEL_MIDI_IN_TIP_TO_MIDI_CARD" from=".J_PANEL_male > .MIDI_IN_TIP" to=".J_MIDI_CARD > .MIDI_IN_TIP" />
      <trace from=".J_PANEL_male > .MIDI_IN_RING" to=".J_MIDI_CARD > .MIDI_IN_RING" />
      <trace displayName="PANEL_MIDI_THRU_TIP_TO_MIDI_CARD" from=".J_PANEL_male > .MIDI_THRU_TIP" to=".J_MIDI_CARD > .MIDI_THRU_TIP" />
      <trace from=".J_PANEL_male > .MIDI_THRU_RING" to=".J_MIDI_CARD > .MIDI_THRU_RING" />
      <trace displayName="MIDI_CARD_RX_TO_SEED_USART1_RX" from=".J_MIDI_CARD > .MIDI_RX" to=".J_SEED3 > .USART1_RX" />

      <silkscreentext text="BASIC OSCILLATOR V5 INTERFACE" pcbX={0} pcbY={-52} fontSize={0.8} />
      <silkscreentext text="MIDI / UNROUTED" pcbX={0} pcbY={-55 + 0.6} fontSize={0.7} />
    </board>
  )
}
