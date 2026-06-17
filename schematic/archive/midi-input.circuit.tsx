// MIDI Input Module - TRS MIDI Type A receiver
// TRS Jack -> Optocoupler (H11L1S) -> 3.3V UART RX
//
// All components are JLCPCB-sourced with verified footprints.

import { H11L1S_TA_ } from "../imports/H11L1S_TA_"
import { A_1N4148WS } from "../imports/A_1N4148WS"
import { PJ_327C_4A } from "../imports/PJ_327C_4A"

export default () => (
  <board width="40mm" height="30mm">
    <net name="VCC_3V3" />
    <net name="GND" />
    <net name="MIDI_RX" />
    <net name="OPTO_IN" />
    <net name="OPTO_OUT" />

    {/* === TRS MIDI Jack (Type A) === */}
    {/* PJ-327C-4A: pin1=Tip(sink), pin2=TipSW, pin3=Ring(source), pin4=Sleeve(GND) */}
    <PJ_327C_4A
      name="J_MIDI"
      schX={-12}
      schY={0}
      pcbX={-12}
      pcbY={0}
    />

    {/* === Input side: current loop === */}

    {/* R1: 220Ω current limiting resistor */}
    {/* Ring (source) -> R1 -> Optocoupler Anode */}
    <resistor
      name="R1"
      resistance="220"
      footprint="0603"
      supplierPartNumbers={{ jlcpcb: ["C23345"] }}
      schX={-4}
      schY={-2}
      pcbX={-4}
      pcbY={-4}
    />

    {/* D1: 1N4148WS reverse protection diode */}
    {/* Connected across optocoupler LED in reverse polarity */}
    {/* D1.K at anode side, D1.A at cathode side */}
    <A_1N4148WS
      name="D1"
      schX={-1}
      schY={3}
      pcbX={-1}
      pcbY={9}
    />

    {/* U1: H11L1S optocoupler with Schmitt trigger output */}
    {/* SOP-6 pin mapping: */}
    {/*   pin1=AN(anode), pin2=CAT(cathode), pin3=NC */}
    {/*   pin4=VO(output), pin5=GND, pin6=VCC */}
    <H11L1S_TA_
      name="U1"
      schX={4}
      schY={0}
      pcbX={4}
      pcbY={0}
    />

    {/* === Output side === */}

    {/* R2: 470Ω pull-up resistor (output to 3.3V) */}
    <resistor
      name="R2"
      resistance="470"
      footprint="0603"
      supplierPartNumbers={{ jlcpcb: ["C23162"] }}
      schX={12}
      schY={-3}
      schRotation="90deg"
      pcbX={10}
      pcbY={-6}
    />

    {/* === Output header: connects to Xiao D7 (GP1 / UART0 RX) === */}
    <chip
      name="J_OUT"
      footprint="pinrow3"
      pinLabels={{
        pin1: "VCC",
        pin2: "MIDI_RX",
        pin3: "GND",
      }}
      schX={18}
      schY={0}
      pcbX={16}
      pcbY={4}
      schPortArrangement={{
        leftSide: {
          direction: "top-to-bottom",
          pins: ["pin1", "pin2", "pin3"],
        },
      }}
    />

    {/* ===== TRACES ===== */}

    {/* Input path: TRS Ring(source) -> 220Ω -> Optocoupler Anode */}
    <trace from=".J_MIDI > .pin3" to=".R1 > .pin1" />
    <trace from=".R1 > .pin2" to=".U1 > .AN" />

    {/* Input path: Optocoupler Cathode -> TRS Tip(sink) */}
    <trace from=".U1 > .CAT" to=".J_MIDI > .pin1" />

    {/* D1: reverse protection across LED (parallel, reverse polarity) */}
    {/* D1.K at R1/AN node, D1.A at CAT/Tip node */}
    <trace from=".R1 > .pin2" to=".D1 > .K" />
    <trace from=".D1 > .A" to=".U1 > .CAT" />

    {/* Output: Optocoupler VCC -> 3.3V */}
    <trace from=".U1 > .VCC" to="net.VCC_3V3" />

    {/* Output: Optocoupler GND -> GND */}
    <trace from=".U1 > .GND" to="net.GND" />

    {/* Output: Optocoupler VO -> pull-up R2 -> 3.3V */}
    <trace from=".U1 > .VO" to=".R2 > .pin1" />
    <trace from=".R2 > .pin2" to="net.VCC_3V3" />

    {/* Output: Optocoupler VO -> MIDI_RX -> output header */}
    <trace from=".U1 > .VO" to="net.MIDI_RX" />
    <trace from="net.MIDI_RX" to=".J_OUT > .pin2" />

    {/* Output header power */}
    <trace from=".J_OUT > .pin1" to="net.VCC_3V3" />
    <trace from=".J_OUT > .pin3" to="net.GND" />
  </board>
)
