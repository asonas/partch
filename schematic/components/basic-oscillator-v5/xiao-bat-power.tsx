import type { ReactElement } from "react"

export const LM66100_PIN_LABELS = {
  pin1: "VIN",
  pin2: "GND",
  pin3: "CE",
  pin4: "NC",
  pin5: "ST",
  pin6: "VOUT",
} as const

export function XiaoBatPower(): ReactElement {
  return (
    <group>
      <chip
        name="U_BAT_LDO"
        manufacturerPartNumber="TLV75536PDBVR"
        pinLabels={{ pin1: "IN", pin2: "GND", pin3: "EN", pin4: "NC", pin5: "OUT" }}
        footprint="sot23_5"
        pcbX={-5}
        pcbY={0}
      />
      <chip
        name="U_BAT_REVERSE_BLOCK"
        manufacturerPartNumber="LM66100DCKR"
        pinLabels={LM66100_PIN_LABELS}
        footprint={
          <footprint>
            {[1, 2, 3].map((pin, index) => (
              <smtpad
                // @ts-ignore tscircuit's custom JSX types omit React's key prop.
                key={pin}
                shape="rect"
                width="1mm"
                height="0.4mm"
                pcbX={-1}
                pcbY={(1 - index) * 0.65}
                portHints={[`pin${pin}`]}
              />
            ))}
            {[6, 5, 4].map((pin, index) => (
              <smtpad
                // @ts-ignore tscircuit's custom JSX types omit React's key prop.
                key={pin}
                shape="rect"
                width="1mm"
                height="0.4mm"
                pcbX={1}
                pcbY={(1 - index) * 0.65}
                portHints={[`pin${pin}`]}
              />
            ))}
            <silkscreenrect width="2.1mm" height="1.4mm" />
            <silkscreencircle pcbX={-1.5} pcbY={0.65} radius={0.2} isFilled />
          </footprint>
        }
        pcbX={4}
        pcbY={0}
      />
      <capacitor name="C_BAT_LDO_IN" capacitance="1uF" footprint="0603" pcbX={-8} pcbY={-3} />
      <capacitor name="C_BAT_LDO_OUT" capacitance="1uF" footprint="0603" pcbX={0} pcbY={-3} />
      <trace from=".U_BAT_LDO > .IN" to="net.RACK_5V" />
      <trace from=".U_BAT_LDO > .EN" to="net.RACK_5V" />
      <trace from=".U_BAT_LDO > .GND" to="net.DGND" />
      <trace from=".C_BAT_LDO_IN > .pin1" to="net.RACK_5V" />
      <trace from=".C_BAT_LDO_IN > .pin2" to="net.DGND" />
      <trace from=".U_BAT_LDO > .OUT" to="net.BAT_3V6" />
      <trace from=".C_BAT_LDO_OUT > .pin1" to="net.BAT_3V6" />
      <trace from=".C_BAT_LDO_OUT > .pin2" to="net.DGND" />
      <trace from=".U_BAT_REVERSE_BLOCK > .VIN" to="net.BAT_3V6" />
      <trace
        displayName="RACK_POWER_TO_XIAO_BAT"
        from=".U_BAT_REVERSE_BLOCK > .VOUT"
        to="net.XIAO_BAT"
      />
      <trace from=".U_BAT_REVERSE_BLOCK > .CE" to="net.XIAO_BAT" />
      <trace from=".U_BAT_REVERSE_BLOCK > .GND" to="net.DGND" />
      <trace from=".U_BAT_REVERSE_BLOCK > .ST" to="net.DGND" />
    </group>
  )
}
