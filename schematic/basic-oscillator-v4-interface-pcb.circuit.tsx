import type { ReactElement } from "react"
import { DaisySeed3Socket } from "./components/basic-oscillator-v4/daisy-seed3-socket"
import { EurorackPowerHeader } from "./components/basic-oscillator-v4/eurorack-power-header"
import { PanelInterfaceConnector } from "./components/basic-oscillator-v4/panel-interface"

type TestPointProps = {
  name: string
  net: string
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
    <trace from={`.${name} > .pin1`} to={`net.${net}`} />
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
      <net name="USB_DPLUS" />
      <net name="USB_DMINUS" />
      <net name="USB_5V" />
      <net name="RACK_5V" />
      <net name="SEED_VIN" />
      <net name="P12V" />
      <net name="M12V" />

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

      <TestPoint name="TP_DGND" net="DGND" pcbX={-16} pcbY={50} />
      <TestPoint name="TP_AGND" net="AGND" pcbX={-16} pcbY={46} />
      <TestPoint name="TP_RACK_5V" net="RACK_5V" pcbX={-16} pcbY={42} />
      <TestPoint name="TP_USB_5V" net="USB_5V" pcbX={-16} pcbY={38} />
      <TestPoint name="TP_SEED_VIN" net="SEED_VIN" pcbX={-16} pcbY={34} />
      <TestPoint name="TP_V3V3A" net="V3V3A" pcbX={-16} pcbY={30} />
      <TestPoint name="TP_MIDI_RX" net="MIDI_RX" pcbX={-16} pcbY={26} />
      <TestPoint name="TP_AUDIO_L" net="AUDIO_OUT_L" pcbX={-16} pcbY={22} />
      <TestPoint name="TP_AUDIO_R" net="AUDIO_OUT_R" pcbX={-16} pcbY={18} />
      <TestPoint name="TP_USB_DPLUS" net="USB_DPLUS" pcbX={-16} pcbY={14} />
      <TestPoint name="TP_USB_DMINUS" net="USB_DMINUS" pcbX={-16} pcbY={10} />
    </board>
  )
}
