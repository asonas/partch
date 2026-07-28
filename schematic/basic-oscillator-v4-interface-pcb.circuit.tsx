import type { ReactElement } from "react"
import { DaisySeed3Socket } from "./components/basic-oscillator-v4/daisy-seed3-socket"
import { EurorackPowerHeader } from "./components/basic-oscillator-v4/eurorack-power-header"
import { MidiCardSocket } from "./components/basic-oscillator-v4/midi-card-socket"
import { PanelInterfaceConnector } from "./components/basic-oscillator-v4/panel-interface"
import {
  RackPowerBlock,
  SeedVinOring,
} from "./components/basic-oscillator-v4/power-input"
import {
  USB_DEVICE_DATA_OUTPUTS,
  UsbDevicePort,
} from "./components/basic-oscillator-v4/usb-device-port"

type TestPointProps = {
  name: string
  net?: string
  pcbX: number
  pcbY: number
}

const TestPoint = ({ name, net, pcbX, pcbY }: TestPointProps): ReactElement => (
  <>
    <testpoint
      name={name}
      footprintVariant="pad"
      padShape="circle"
      padDiameter="1mm"
      pcbX={pcbX}
      pcbY={pcbY}
      layer="top"
    />
    {net ? <trace from={`.${name} > .pin1`} to={`net.${net}`} /> : null}
  </>
)

export default function BasicOscillatorV4InterfaceBoard(): ReactElement {
  return (
    <board
      width="39mm"
      height="110mm"
      layers={4}
      minTraceWidth="0.15mm"
      minViaHoleDiameter="0.3mm"
      minViaPadDiameter="0.6mm"
    >
      <net name="AGND" />
      <net name="DGND" />
      <net name="V3V3A" />
      <net name="V3V3D" />
      <net name="POT1" />
      <net name="POT2" />
      <net name="POT3" />
      <net name="POT4" />
      <net name="MIDI_IN_TIP" />
      <net name="MIDI_IN_RING" />
      <net name="MIDI_THRU_TIP" />
      <net name="MIDI_THRU_RING" />
      <net name="MIDI_RX" />
      <net name="AUDIO_OUT_L" />
      <net name="AUDIO_OUT_R" />
      <net name="STATUS_LED" />
      <net name={USB_DEVICE_DATA_OUTPUTS.positive.netName} />
      <net name={USB_DEVICE_DATA_OUTPUTS.negative.netName} />
      <net name="USB_D_P_CONN" />
      <net name="USB_D_N_CONN" />
      <net name="USB_SHIELD" />
      <net name="USB_VBUS" />
      <net name="USB_5V" />
      <net name="RACK_5V" />
      <net name="SEED_VIN" />
      <net name="M12V" />
      <net name="M12V_PROTECTED" />
      <net name="P12V" />
      <net name="P12V_PROTECTED" />

      <DaisySeed3Socket name="J_SEED3" layer="bottom" pcbX={0} pcbY={8} />
      <PanelInterfaceConnector
        name="J_PANEL"
        gender="male"
        layer="top"
        pcbX={15}
        pcbY={0}
        pcbRotation={0}
        schX={0}
        schY={0}
      />
      <EurorackPowerHeader name="J_POWER" layer="bottom" pcbX={0} pcbY={48} />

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
      <UsbDevicePort pcbX={-8} pcbY={-40} />
      <SeedVinOring pcbX={8} pcbY={22} />

      {/* USB differential pair: declared before the MIDI block so its fixed
          straight top-layer corridor is routed first and the autorouted MIDI
          traces dodge it (via layer changes) instead of overlapping it. */}
      <TestPoint name="TP_USB_D_P" pcbX={-10.825} pcbY={18} />
      <TestPoint name="TP_USB_D_N" pcbX={-5.9} pcbY={18} />
      <trace
        displayName="USB_MAIN_P_SERIES_TO_PROBE"
        from={USB_DEVICE_DATA_OUTPUTS.positive.selector}
        to=".TP_USB_D_P > .pin1"
        pcbStraightLine
      />
      <trace
        displayName="USB_MAIN_N_SERIES_TO_PROBE"
        from={USB_DEVICE_DATA_OUTPUTS.negative.selector}
        to=".TP_USB_D_N > .pin1"
        pcbStraightLine
      />
      <trace
        displayName="USB_MAIN_P_PROBE_TO_SEED"
        from=".TP_USB_D_P > .pin1"
        to=".J_SEED3 > .D30"
      />
      <trace
        displayName="USB_MAIN_N_PROBE_TO_SEED"
        from=".TP_USB_D_N > .pin1"
        to=".J_SEED3 > .D29"
      />

      {/* MIDI circuit lives on the daughter card; the interface only hosts
          its rear-side 1x8 socket. The row sits south of the Seed socket
          and east of the fixed USB test-point corridors so none of its
          signals cross them (contract pin1 at board x=-3.89, y=-20). */}
      <MidiCardSocket
        name="J_MIDI_CARD"
        layer="bottom"
        pcbX={5}
        pcbY={-20}
        pcbRotation={-90}
        schX={-14}
        schY={-6}
      />

      <trace from=".J_SEED3 > .VIN" to="net.SEED_VIN" />
      <trace
        displayName=".J_SEED3 > .V3V3D to .J_MIDI_CARD > .V3V3D"
        from=".J_SEED3 > .V3V3D"
        to=".J_MIDI_CARD > .V3V3D"
      />
      <trace
        displayName=".J_PANEL_male > .MIDI_IN_TIP to .J_MIDI_CARD > .MIDI_IN_TIP"
        from=".J_PANEL_male > .MIDI_IN_TIP"
        to=".J_MIDI_CARD > .MIDI_IN_TIP"
      />
      <trace
        displayName=".J_PANEL_male > .MIDI_IN_RING to .J_MIDI_CARD > .MIDI_IN_RING"
        from=".J_PANEL_male > .MIDI_IN_RING"
        to=".J_MIDI_CARD > .MIDI_IN_RING"
      />
      <trace
        displayName=".J_PANEL_male > .MIDI_THRU_TIP to .J_MIDI_CARD > .MIDI_THRU_TIP"
        from=".J_PANEL_male > .MIDI_THRU_TIP"
        to=".J_MIDI_CARD > .MIDI_THRU_TIP"
      />
      <trace
        displayName=".J_PANEL_male > .MIDI_THRU_RING to .J_MIDI_CARD > .MIDI_THRU_RING"
        from=".J_PANEL_male > .MIDI_THRU_RING"
        to=".J_MIDI_CARD > .MIDI_THRU_RING"
      />
      <trace
        displayName=".J_MIDI_CARD > .DGND_A to net.DGND"
        from=".J_MIDI_CARD > .DGND_A"
        to="net.DGND"
      />
      <trace
        displayName=".J_MIDI_CARD > .DGND_B to net.DGND"
        from=".J_MIDI_CARD > .DGND_B"
        to="net.DGND"
      />
      <trace
        displayName=".TP_MIDI_RX > .pin1 to .J_MIDI_CARD > .MIDI_RX"
        from=".TP_MIDI_RX > .pin1"
        to=".J_MIDI_CARD > .MIDI_RX"
      />
      <trace
        displayName=".J_SEED3 > .USART1_RX to .J_MIDI_CARD > .MIDI_RX"
        from=".J_SEED3 > .USART1_RX"
        to=".J_MIDI_CARD > .MIDI_RX"
      />
      <trace from=".J_SEED3 > .DGND" to="net.DGND" />

      <TestPoint name="TP_DGND" net="DGND" pcbX={-16} pcbY={50} />
      <TestPoint name="TP_AGND" net="AGND" pcbX={-16} pcbY={46} />
      <TestPoint name="TP_RACK_5V" net="RACK_5V" pcbX={-16} pcbY={42} />
      <TestPoint name="TP_USB_5V" net="USB_5V" pcbX={16} pcbY={-40} />
      <TestPoint name="TP_SEED_VIN" net="SEED_VIN" pcbX={10} pcbY={24} />
      <TestPoint name="TP_V3V3A" net="V3V3A" pcbX={-16} pcbY={30} />
      {/* East of the USB corridors and south of the card socket: the probe
          link never crosses the fixed diff-pair lines, and it stays out of
          the Seed-to-J_PANEL routing channel. */}
      <TestPoint name="TP_MIDI_RX" pcbX={10} pcbY={-24} />
      <TestPoint name="TP_AUDIO_L" net="AUDIO_OUT_L" pcbX={-16} pcbY={22} />
      <TestPoint name="TP_AUDIO_R" net="AUDIO_OUT_R" pcbX={-16} pcbY={18} />

      <copperpour connectsTo="net.DGND" layer="inner1" clearance="0.2mm" />
    </board>
  )
}
