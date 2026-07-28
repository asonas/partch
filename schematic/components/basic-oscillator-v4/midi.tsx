import type { ReactElement } from "react"
import { A_1N4148WS } from "../../imports/A_1N4148WS"
import { A_74HC04D } from "../../imports/A_74HC04D"
import { AO3400A } from "../../imports/AO3400A"
import { H11L1S_TA_ } from "../../imports/H11L1S_TA_"

export type MidiInAndHardwareThruProps = {
  pcbX: number
  pcbY: number
}

const PASSIVE_PARTS = {
  c100n: { jlcpcb: ["C14663"] },
  r10_1206: { jlcpcb: ["C108080"] },
  r100k: { jlcpcb: ["C25803"] },
  r130_0805: { jlcpcb: ["C273821"] },
  r220: { jlcpcb: ["C23345"] },
  r470: { jlcpcb: ["C23162"] },
}

/**
 * Isolated MIDI input (H11L1) + hardware thru (74HC04 buffer, MOSFET sink,
 * 3.3V Type A source resistors). Laid out for the dedicated MIDI daughter
 * card: isolated input parts sit at the west end near card pins 1-2, logic
 * and the thru driver spread east. No buried-lane pcbPaths are needed here
 * because the card has no fixed hole fields to cross.
 */
export function MidiInAndHardwareThru({
  pcbX,
  pcbY,
}: MidiInAndHardwareThruProps): ReactElement {
  return (
    <group pcbX={pcbX} pcbY={pcbY}>
      <H11L1S_TA_
        name="U_MIDI_OPTO"
        layer="top"
        pcbX={-8}
        pcbY={2}
        schX={0}
        schY={0}
      />
      <resistor
        name="R_MIDI_IN"
        resistance="220ohm"
        footprint="0603"
        supplierPartNumbers={PASSIVE_PARTS.r220}
        layer="top"
        pcbX={-13.9}
        pcbY={-2}
        schX={-6}
        schY={-1}
      />
      <A_1N4148WS
        name="D_MIDI_IN_REVERSE"
        layer="top"
        pcbX={-14.3}
        pcbY={2}
        pcbRotation={0}
        schX={-3}
        schY={-3}
      />
      <resistor
        name="R_MIDI_RX_PULLUP"
        resistance="470ohm"
        footprint="0603"
        supplierPartNumbers={PASSIVE_PARTS.r470}
        layer="top"
        pcbX={-2.3}
        pcbY={6}
        schX={4}
        schY={-1}
      />
      <capacitor
        name="C_MIDI_OPTO_DECOUPLE"
        capacitance="100nF"
        footprint="0603"
        supplierPartNumbers={PASSIVE_PARTS.c100n}
        layer="top"
        pcbX={-2.3}
        pcbY={3}
        schX={1}
        schY={-4}
      />
      <A_74HC04D
        name="U_MIDI_THRU"
        layer="top"
        pcbX={4.5}
        pcbY={4}
        schX={10}
        schY={0}
      />
      <capacitor
        name="C_MIDI_THRU_DECOUPLE"
        capacitance="100nF"
        footprint="0603"
        supplierPartNumbers={PASSIVE_PARTS.c100n}
        layer="top"
        pcbX={3.5}
        pcbY={-2}
        schX={12}
        schY={-4}
      />
      {([1, 2, 3, 4] as const).map((index) => (
        <resistor
          // @ts-ignore tscircuit's custom JSX types omit React's key prop.
          key={index}
          name={`R_MIDI_THRU_SOURCE_${index}`}
          resistance="130ohm"
          footprint="0805"
          supplierPartNumbers={PASSIVE_PARTS.r130_0805}
          layer="top"
          pcbX={12.5 + ((index - 1) % 2) * 3.5}
          pcbY={2.5 + Math.floor((index - 1) / 2) * 4}
          pcbRotation={90}
          schX={18}
          schY={4 + index}
        />
      ))}
      <resistor
        name="R_MIDI_THRU_SINK"
        resistance="10ohm"
        footprint="1206"
        supplierPartNumbers={PASSIVE_PARTS.r10_1206}
        layer="top"
        pcbX={13.2}
        pcbY={-3}
        schX={18}
        schY={0}
      />
      <AO3400A
        name="Q_MIDI_THRU_SINK"
        layer="top"
        pcbX={9}
        pcbY={-2}
        schX={14}
        schY={0}
      />
      <resistor
        name="R_MIDI_THRU_GATE_PULLDOWN"
        resistance="100kohm"
        footprint="0603"
        supplierPartNumbers={PASSIVE_PARTS.r100k}
        layer="top"
        pcbX={9}
        pcbY={-4.6}
        schX={14}
        schY={-4}
      />

      <trace from=".R_MIDI_IN > .pin2" to=".U_MIDI_OPTO > .AN" />
      <trace
        from=".D_MIDI_IN_REVERSE > .K"
        to=".U_MIDI_OPTO > .AN"
      />
      <trace
        from=".D_MIDI_IN_REVERSE > .A"
        to=".U_MIDI_OPTO > .CAT"
      />

      <trace
        displayName=".U_MIDI_OPTO > .VCC to .U_MIDI_THRU > .VCC"
        from=".U_MIDI_OPTO > .VCC"
        to=".U_MIDI_THRU > .VCC"
      />
      <trace
        displayName=".U_MIDI_THRU > .VCC to .R_MIDI_THRU_SOURCE_1 > .pin1"
        from=".U_MIDI_THRU > .VCC"
        to=".R_MIDI_THRU_SOURCE_1 > .pin1"
      />
      <trace
        displayName=".U_MIDI_OPTO > .GND to .U_MIDI_THRU > .GND"
        from=".U_MIDI_OPTO > .GND"
        to=".U_MIDI_THRU > .GND"
      />
      <trace
        displayName=".U_MIDI_THRU > .GND to .C_MIDI_THRU_DECOUPLE > .pin2"
        from=".U_MIDI_THRU > .GND"
        to=".C_MIDI_THRU_DECOUPLE > .pin2"
      />
      <trace
        from=".C_MIDI_OPTO_DECOUPLE > .pin1"
        to=".U_MIDI_OPTO > .VCC"
      />
      <trace
        displayName=".C_MIDI_OPTO_DECOUPLE > .pin2 to .U_MIDI_OPTO > .GND"
        from=".C_MIDI_OPTO_DECOUPLE > .pin2"
        to=".U_MIDI_OPTO > .GND"
      />
      <trace from=".U_MIDI_OPTO > .VO" to=".R_MIDI_RX_PULLUP > .pin1" />
      <trace
        displayName=".R_MIDI_RX_PULLUP > .pin2 to .U_MIDI_OPTO > .VCC"
        from=".R_MIDI_RX_PULLUP > .pin2"
        to=".U_MIDI_OPTO > .VCC"
      />
      <trace
        displayName=".U_MIDI_OPTO > .VO to .U_MIDI_THRU > .1A"
        from=".U_MIDI_OPTO > .VO"
        to=".U_MIDI_THRU > .1A"
      />

      <trace from=".U_MIDI_THRU > .1Y" to=".U_MIDI_THRU > .2A" />
      <trace from=".U_MIDI_THRU > .2Y" to=".U_MIDI_THRU > .3A" />
      <trace from=".U_MIDI_THRU > .3Y" to=".Q_MIDI_THRU_SINK > .G" />
      <trace
        from=".R_MIDI_THRU_GATE_PULLDOWN > .pin1"
        to=".Q_MIDI_THRU_SINK > .G"
      />
      <trace from=".R_MIDI_THRU_GATE_PULLDOWN > .pin2" to="net.DGND" />
      <trace from=".Q_MIDI_THRU_SINK > .S" to="net.DGND" />
      <trace
        from=".Q_MIDI_THRU_SINK > .D"
        to=".R_MIDI_THRU_SINK > .pin1"
      />
      <trace from=".R_MIDI_THRU_SINK > .pin2" to="net.MIDI_THRU_TIP" />
      <trace
        from=".R_MIDI_THRU_SOURCE_1 > .pin2"
        to="net.MIDI_THRU_RING"
      />
      {/* The 3.3V feed is daisy-chained with direct traces instead of a
          net so the supply topology stays explicit and testable. */}
      <trace
        displayName=".R_MIDI_THRU_SOURCE_1 > .pin1 to .R_MIDI_THRU_SOURCE_2 > .pin1"
        from=".R_MIDI_THRU_SOURCE_1 > .pin1"
        to=".R_MIDI_THRU_SOURCE_2 > .pin1"
      />
      <trace
        from=".R_MIDI_THRU_SOURCE_2 > .pin2"
        to="net.MIDI_THRU_RING"
      />
      <trace
        displayName=".R_MIDI_THRU_SOURCE_3 > .pin1 to .R_MIDI_THRU_SOURCE_1 > .pin1"
        from=".R_MIDI_THRU_SOURCE_3 > .pin1"
        to=".R_MIDI_THRU_SOURCE_1 > .pin1"
      />
      <trace
        from=".R_MIDI_THRU_SOURCE_3 > .pin2"
        to="net.MIDI_THRU_RING"
      />
      <trace
        displayName=".R_MIDI_THRU_SOURCE_4 > .pin1 to .R_MIDI_THRU_SOURCE_2 > .pin1"
        from=".R_MIDI_THRU_SOURCE_4 > .pin1"
        to=".R_MIDI_THRU_SOURCE_2 > .pin1"
      />
      <trace
        from=".R_MIDI_THRU_SOURCE_4 > .pin2"
        to="net.MIDI_THRU_RING"
      />
      <trace
        from=".C_MIDI_THRU_DECOUPLE > .pin1"
        to=".U_MIDI_THRU > .VCC"
      />
      <trace from=".C_MIDI_THRU_DECOUPLE > .pin2" to="net.DGND" />
      <trace from=".U_MIDI_THRU > .4A" to="net.DGND" />
      <trace from=".U_MIDI_THRU > .5A" to="net.DGND" />
      <trace from=".U_MIDI_THRU > .6A" to="net.DGND" />
    </group>
  )
}
