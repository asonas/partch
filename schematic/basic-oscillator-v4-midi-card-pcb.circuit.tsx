import type { ReactElement } from "react"
import { MidiInAndHardwareThru } from "./components/basic-oscillator-v4/midi"
import contract from "./contracts/basic-oscillator-v4-midi-card.json"

/**
 * MIDI daughter card: isolated MIDI input + hardware thru, plugged into the
 * interface board from the rear through a 1x8 2.54mm header. Pin mapping is
 * defined by contracts/basic-oscillator-v4-midi-card.json.
 */
export default function BasicOscillatorV4MidiCard(): ReactElement {
  return (
    <board
      width={`${contract.card.widthMm}mm`}
      height={`${contract.card.heightMm}mm`}
      layers={contract.card.layers}
    >
      <net name="MIDI_IN_TIP" />
      <net name="MIDI_IN_RING" />
      <net name="MIDI_THRU_TIP" />
      <net name="MIDI_THRU_RING" />
      <net name="MIDI_RX" />
      <net name="DGND" />

      <MidiInAndHardwareThru pcbX={0} pcbY={0} />

      <pinheader
        name="J_CARD"
        pinCount={contract.pins.length}
        gender={contract.card.headerGender as "male"}
        pitch="2.54mm"
        footprint={`pinrow${contract.pins.length}`}
        pcbX={0}
        pcbY={-7.5}
        schX={-14}
        schY={0}
      />

      <trace
        displayName=".J_CARD > .pin1 to net.MIDI_IN_RING"
        from=".J_CARD > .pin1"
        to="net.MIDI_IN_RING"
      />
      <trace
        displayName=".R_MIDI_IN > .pin1 to net.MIDI_IN_RING"
        from=".R_MIDI_IN > .pin1"
        to="net.MIDI_IN_RING"
      />
      <trace
        displayName=".J_CARD > .pin2 to net.MIDI_IN_TIP"
        from=".J_CARD > .pin2"
        to="net.MIDI_IN_TIP"
      />
      <trace
        displayName=".U_MIDI_OPTO > .CAT to net.MIDI_IN_TIP"
        from=".U_MIDI_OPTO > .CAT"
        to="net.MIDI_IN_TIP"
      />
      <trace
        displayName=".J_CARD > .pin3 to net.MIDI_THRU_RING"
        from=".J_CARD > .pin3"
        to="net.MIDI_THRU_RING"
      />
      <trace
        displayName=".J_CARD > .pin4 to net.MIDI_THRU_TIP"
        from=".J_CARD > .pin4"
        to="net.MIDI_THRU_TIP"
      />
      <trace
        displayName=".J_CARD > .pin5 to net.DGND"
        from=".J_CARD > .pin5"
        to="net.DGND"
      />
      <trace
        displayName=".J_CARD > .pin6 to net.MIDI_RX"
        from=".J_CARD > .pin6"
        to="net.MIDI_RX"
      />
      <trace
        displayName=".R_MIDI_RX_PULLUP > .pin1 to net.MIDI_RX"
        from=".R_MIDI_RX_PULLUP > .pin1"
        to="net.MIDI_RX"
      />
      <trace
        displayName=".J_CARD > .pin7 to net.DGND"
        from=".J_CARD > .pin7"
        to="net.DGND"
      />
      <trace
        displayName=".J_CARD > .pin8 to .R_MIDI_THRU_SOURCE_1 > .pin1"
        from=".J_CARD > .pin8"
        to=".R_MIDI_THRU_SOURCE_1 > .pin1"
      />

      <silkscreenline
        x1={-5}
        y1={-8.8}
        x2={-5}
        y2={8.8}
        strokeWidth="0.2mm"
        layer="top"
      />
      <silkscreentext
        text="MIDI ISOLATION"
        pcbX={-11.5}
        pcbY={7.6}
        fontSize={0.7}
        layer="top"
      />
    </board>
  )
}
