export default () => (
  <board width="80mm" height="60mm">
    {/* Xiao RP2040 */}
    <chip
      name="U1"
      manufacturerPartNumber="Seeed-XIAO-RP2040"
      pinLabels={{
        pin1: "D0/GP26",
        pin2: "D1/GP27",
        pin3: "D2/GP28",
        pin4: "D3/GP29",
        pin5: "D4/GP6",
        pin6: "D5/GP7",
        pin7: "D6/GP0",
        pin8: "D7/GP1",
        pin9: "D8/GP2",
        pin10: "D9/GP4",
        pin11: "D10/GP3",
        pin12: "3V3",
        pin13: "GND",
        pin14: "5V",
      }}
      schX={-20}
      schY={0}
    />

    {/* SparkFun WM8960 Audio Codec Breakout */}
    <chip
      name="U2"
      manufacturerPartNumber="WM8960"
      pinLabels={{
        pin1: "SDA",
        pin2: "SCL",
        pin3: "DDAT",
        pin4: "BCLK",
        pin5: "DLRC",
        pin6: "VIN",
        pin7: "3V3",
        pin8: "GND",
        pin9: "HPL",
        pin10: "HPR",
        pin11: "HPGND",
      }}
      schX={20}
      schY={0}
    />

    {/* 3.5mm Headphone Jack */}
    <chip
      name="J1"
      manufacturerPartNumber="SJ1-3523N"
      pinLabels={{
        pin1: "TIP_L",
        pin2: "RING_R",
        pin3: "SLEEVE_GND",
      }}
      schX={50}
      schY={0}
    />

    {/* I2C: SDA (GP6 = Xiao pin5) -> WM8960 SDA */}
    <trace from=".U1 > .pin5" to=".U2 > .pin1" />
    {/* I2C: SCL (GP7 = Xiao pin6) -> WM8960 SCL */}
    <trace from=".U1 > .pin6" to=".U2 > .pin2" />
    {/* I2S: DDAT (GP0 = Xiao pin7) -> WM8960 DDAT */}
    <trace from=".U1 > .pin7" to=".U2 > .pin3" />
    {/* I2S: BCLK (GP2 = Xiao pin9) -> WM8960 BCLK */}
    <trace from=".U1 > .pin9" to=".U2 > .pin4" />
    {/* I2S: DLRC (GP3 = Xiao pin11) -> WM8960 DLRC */}
    <trace from=".U1 > .pin11" to=".U2 > .pin5" />

    {/* Power: 5V */}
    <trace from=".U1 > .pin14" to=".U2 > .pin6" />
    {/* Power: 3V3 */}
    <trace from=".U1 > .pin12" to=".U2 > .pin7" />
    {/* Power: GND */}
    <trace from=".U1 > .pin13" to=".U2 > .pin8" />

    {/* Headphone output */}
    <trace from=".U2 > .pin9" to=".J1 > .pin1" />
    <trace from=".U2 > .pin10" to=".J1 > .pin2" />
    <trace from=".U2 > .pin11" to=".J1 > .pin3" />
  </board>
)
