import type { ReactElement } from "react"
import { DaisySeed3Socket } from "./components/basic-oscillator-v4/daisy-seed3-socket"
import { EurorackPowerHeader } from "./components/basic-oscillator-v4/eurorack-power-header"
import { MidiInAndHardwareThru } from "./components/basic-oscillator-v4/midi"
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
      <UsbDevicePort pcbX={0} pcbY={-40} />
      <SeedVinOring pcbX={8} pcbY={22} />
      <MidiInAndHardwareThru pcbX={-14.3} pcbY={-8} />

      <trace from=".J_SEED3 > .VIN" to="net.SEED_VIN" />
      <trace
        displayName=".J_SEED3 > .V3V3D to .R_MIDI_THRU_SOURCE_1 > .pin1"
        from=".J_SEED3 > .V3V3D"
        to=".R_MIDI_THRU_SOURCE_1 > .pin1"
      />
      <trace
        displayName=".R_MIDI_THRU_SOURCE_1 > .pin1 to .R_MIDI_THRU_SOURCE_2 > .pin1"
        from=".R_MIDI_THRU_SOURCE_1 > .pin1"
        to=".R_MIDI_THRU_SOURCE_2 > .pin1"
      />
      <trace
        displayName=".J_PANEL_male > .MIDI_IN_TIP to .U_MIDI_OPTO > .CAT"
        from=".J_PANEL_male > .MIDI_IN_TIP"
        to=".U_MIDI_OPTO > .CAT"
        pcbPath={[
          {
            x: -3,
            y: -14.8,
            via: true,
            fromLayer: "top",
            toLayer: "bottom",
          },
          {
            x: -26.8,
            y: -14.8,
            via: true,
            fromLayer: "bottom",
            toLayer: "top",
          },
        ]}
      />
      <trace
        displayName=".J_PANEL_male > .MIDI_IN_RING to .R_MIDI_IN > .pin1"
        from=".J_PANEL_male > .MIDI_IN_RING"
        to=".R_MIDI_IN > .pin1"
        pcbPath={[
          {
            x: -3,
            y: -17.325,
            via: true,
            fromLayer: "top",
            toLayer: "bottom",
          },
          {
            x: -27,
            y: -17.325,
            via: true,
            fromLayer: "bottom",
            toLayer: "top",
          },
        ]}
      />
      <trace
        from=".J_PANEL_male > .MIDI_THRU_TIP"
        to="net.MIDI_THRU_TIP"
      />
      <trace
        from=".J_PANEL_male > .MIDI_THRU_RING"
        to="net.MIDI_THRU_RING"
      />
      <trace
        displayName=".TP_MIDI_RX > .pin1 to .U_MIDI_OPTO > .VO"
        from=".TP_MIDI_RX > .pin1"
        to=".U_MIDI_OPTO > .VO"
        pcbPath={[
          { x: -2, y: -2 },
          { x: -2, y: -26 },
          { x: 3.5, y: -26 },
          { x: 3.5, y: -29.62 },
        ]}
      />
      <trace
        displayName=".J_SEED3 > .USART1_RX to .U_MIDI_THRU > .1A"
        from=".J_SEED3 > .USART1_RX"
        to=".U_MIDI_THRU > .1A"
      />
      <trace
        displayName="USB_MAIN_N_PROBE_TO_SEED"
        from=".TP_USB_D_N > .pin1"
        to=".J_SEED3 > .D29"
        pcbPath={[{ x: -0.85, y: 3.97 }]}
      />
      <trace
        displayName="USB_MAIN_P_PROBE_TO_SEED"
        from=".TP_USB_D_P > .pin1"
        to=".J_SEED3 > .D30"
        pcbPath={[{ x: 0.65, y: 6.51 }]}
      />
      <trace
        displayName="USB_MAIN_P_SERIES_TO_PROBE"
        from={USB_DEVICE_DATA_OUTPUTS.positive.selector}
        to=".TP_USB_D_P > .pin1"
        pcbPath={[
          { x: 0.825, y: -3 },
          { x: 9, y: -5 },
          { x: 10.65, y: -6 },
          { x: 9, y: -7 },
        ]}
      />
      <trace
        displayName="USB_MAIN_N_SERIES_TO_PROBE"
        from={USB_DEVICE_DATA_OUTPUTS.negative.selector}
        to=".TP_USB_D_N > .pin1"
        pcbPath={[
          { x: 0.825, y: 3 },
          { x: -11.8, y: 5 },
        ]}
      />
      <trace from=".J_SEED3 > .DGND" to="net.DGND" />

      <TestPoint name="TP_DGND" net="DGND" pcbX={-16} pcbY={50} />
      <TestPoint name="TP_AGND" net="AGND" pcbX={-16} pcbY={46} />
      <TestPoint name="TP_RACK_5V" net="RACK_5V" pcbX={-16} pcbY={42} />
      <TestPoint name="TP_USB_5V" net="USB_5V" pcbX={10} pcbY={20} />
      <TestPoint name="TP_SEED_VIN" net="SEED_VIN" pcbX={10} pcbY={24} />
      <TestPoint name="TP_V3V3A" net="V3V3A" pcbX={-16} pcbY={30} />
      <TestPoint name="TP_MIDI_RX" pcbX={-16} pcbY={26} />
      <TestPoint name="TP_AUDIO_L" net="AUDIO_OUT_L" pcbX={-16} pcbY={22} />
      <TestPoint name="TP_AUDIO_R" net="AUDIO_OUT_R" pcbX={-16} pcbY={18} />
      <TestPoint name="TP_USB_D_P" pcbX={-11.15} pcbY={18} />
      <TestPoint name="TP_USB_D_N" pcbX={-9.65} pcbY={18} />

      <silkscreenline
        x1={-19}
        y1={-8}
        x2={-9.5}
        y2={-8}
        strokeWidth="0.2mm"
        layer="top"
      />
      <silkscreentext
        text="MIDI ISOLATION"
        pcbX={-14.25}
        pcbY={-17}
        fontSize={0.7}
        layer="top"
      />

      <copperpour connectsTo="net.DGND" layer="inner1" clearance="0.2mm" />
    </board>
  )
}
