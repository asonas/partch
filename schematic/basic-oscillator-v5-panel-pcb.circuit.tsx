import type { ReactElement } from "react"
import { PanelInterfaceConnector } from "./components/basic-oscillator-v4/panel-interface"
import { PotRK09, StatusLed3mm, Thonkiconn } from "./components/basic-oscillator-v4/panel-parts"

import { Rp2350Control } from "./components/basic-oscillator-v5/rp2350-control"
import { ControlLinkConnector } from "./components/basic-oscillator-v5/control-link"

export default function BasicOscillatorV5PanelBoard(): ReactElement {
  return (
    <board width="39mm" height="110mm" layers={4} routingDisabled>
      <Rp2350Control />
      <ControlLinkConnector layer="bottom" />
      <PotRK09 name="VR1" pcbX={-9} pcbY={40} pcbRotation={90} />
      <PotRK09 name="VR2" pcbX={9} pcbY={40} pcbRotation={90} />
      <PotRK09 name="VR3" pcbX={-9} pcbY={24} pcbRotation={90} />
      <PotRK09 name="VR4" pcbX={9} pcbY={24} pcbRotation={90} />
      <Thonkiconn name="J_MIDI_IN" pcbX={-7.5} pcbY={-12} label="MIDI IN" />
      <Thonkiconn name="J_MIDI_THRU" pcbX={7.5} pcbY={-12} label="MIDI THRU" />
      <Thonkiconn name="J_AUDIO_L" pcbX={-7.5} pcbY={-34} label="AUDIO L" />
      <Thonkiconn name="J_AUDIO_R" pcbX={7.5} pcbY={-34} label="AUDIO R" />
      <StatusLed3mm name="LED_STATUS" pcbX={10} pcbY={-48} />
      <hole diameter="3.2mm" pcbX={-16} pcbY={50} />
      <hole diameter="3.2mm" pcbX={16} pcbY={50} />
      <hole diameter="3.2mm" pcbX={-16} pcbY={-52} />
      <hole diameter="3.2mm" pcbX={16} pcbY={-52} />
      <PanelInterfaceConnector name="J_PANEL" gender="female" layer="bottom" pcbX={15} pcbY={0} pcbRotation={0} schX={0} schY={0} />
      <silkscreentext text="BASIC OSCILLATOR V5 PANEL" pcbX={0} pcbY={52} fontSize={0.8} layer="top" />
      <silkscreentext text="STATUS" pcbX={10} pcbY={-44.5} fontSize={1.2} layer="top" />
      <trace from=".J_PANEL_female > .DGND" to="net.DGND" />
      <trace from=".VR1 > .WIPER" to=".J_PANEL_female > .POT1" />
      <trace from=".VR2 > .WIPER" to=".J_PANEL_female > .POT2" />
      <trace from=".VR3 > .WIPER" to=".J_PANEL_female > .POT3" />
      <trace from=".VR4 > .WIPER" to=".J_PANEL_female > .POT4" />
      <trace from=".J_PANEL_female > .V3V3A" to=".VR1 > .CW" />
      <trace from=".J_PANEL_female > .V3V3A" to=".VR2 > .CW" />
      <trace from=".J_PANEL_female > .V3V3A" to=".VR3 > .CW" />
      <trace from=".J_PANEL_female > .V3V3A" to=".VR4 > .CW" />
      <trace from=".J_PANEL_female > .pin1" to=".VR1 > .CCW" />
      <trace from=".J_PANEL_female > .pin3" to=".VR2 > .CCW" />
      <trace from=".J_PANEL_female > .pin5" to=".VR3 > .CCW" />
      <trace from=".J_PANEL_female > .pin7" to=".VR4 > .CCW" />
      <trace from=".J_PANEL_female > .MIDI_IN_TIP" to=".J_MIDI_IN > .T" />
      <trace from=".J_PANEL_female > .MIDI_IN_RING" to=".J_MIDI_IN > .R" />
      <trace from=".J_PANEL_female > .MIDI_THRU_TIP" to=".J_MIDI_THRU > .T" />
      <trace from=".J_PANEL_female > .MIDI_THRU_RING" to=".J_MIDI_THRU > .R" />
      <trace from=".J_PANEL_female > .AUDIO_OUT_L" to=".J_AUDIO_L > .T" />
      <trace from=".J_PANEL_female > .AUDIO_OUT_R" to=".J_AUDIO_R > .T" />
      <trace from=".J_PANEL_female > .STATUS_LED" to=".LED_STATUS > .ANODE" />
      <trace from=".J_PANEL_female > .pin11" to=".J_MIDI_THRU > .S" />
      <trace from=".J_PANEL_female > .pin13" to=".LED_STATUS > .CATHODE" />
      <trace from=".J_PANEL_female > .pin19" to=".J_AUDIO_L > .S" />
      <trace from=".J_PANEL_female > .pin21" to=".J_AUDIO_R > .S" />
    </board>
  )
}
