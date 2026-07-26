import assert from "node:assert/strict"
import { existsSync, readFileSync } from "node:fs"

const seed3PinoutUrl = new URL(
  "../../docs/datasheets/Seed3_pinout.csv",
  import.meta.url,
)
const contractUrl = new URL(
  "../contracts/basic-oscillator-v4-panel-interface.json",
  import.meta.url,
)
const designUrl = new URL(
  "../../docs/modules/basic-oscillator-v4-panel-interface.md",
  import.meta.url,
)

const contract = JSON.parse(readFileSync(contractUrl, "utf8"))
const pins = contract.pins

const seed3Lines = readFileSync(seed3PinoutUrl, "utf8").split(/\r?\n/)
const expectedSeed3Pins = new Map([
  [18, "AUDIO OUT L"],
  [19, "AUDIO OUT R"],
  [20, "AGND"],
  [21, "+3V3A"],
  [22, "A0, D15"],
  [23, "A1, D16"],
  [24, "A2, D17"],
  [25, "A3, D18"],
  [36, "D29"],
  [37, "D30"],
  [38, "+3V3D"],
  [39, "VIN"],
  [40, "GND"],
])

for (const [pin, token] of expectedSeed3Pins) {
  const line = seed3Lines.find((candidate) => candidate.startsWith(`${pin},`))
  assert.ok(line?.includes(token), `Seed3 pin ${pin} must contain ${token}`)
}

assert.equal(contract.connector, "2x12-2.54mm")
assert.equal(contract.orientation, "odd-ground-even-signal")
assert.equal(pins.length, 24)
assert.deepEqual(
  pins.map(({ pin }) => pin),
  Array.from({ length: 24 }, (_, index) => index + 1),
)

const expectedSignals = new Map([
  [2, "POT1"],
  [4, "POT2"],
  [6, "POT3"],
  [8, "POT4"],
  [10, "V3V3A"],
  [12, "MIDI_IN_TIP"],
  [14, "MIDI_IN_RING"],
  [16, "MIDI_THRU_TIP"],
  [18, "MIDI_THRU_RING"],
  [20, "AUDIO_OUT_L"],
  [22, "AUDIO_OUT_R"],
  [24, "STATUS_LED"],
])
const allowedGroundRoles = new Set(["ground-reference", "ground-guard"])

for (const [pin, net] of expectedSignals) {
  assert.equal(pins[pin - 1].net, net, `pin ${pin}`)
}

for (let pin = 1; pin <= 24; pin += 2) {
  const groundPin = pins[pin - 1]
  const signalPin = pins[pin]

  assert.ok(allowedGroundRoles.has(groundPin.role), `pin ${pin}`)
  assert.equal(signalPin.pairedWith, pin, `pin ${pin + 1}`)
  assert.equal(groundPin.pairedWith, pin + 1, `pin ${pin}`)
}

for (const pin of [1, 3, 5, 7, 9, 19, 21]) {
  assert.equal(pins[pin - 1].net, "AGND", `pin ${pin}`)
}

for (const pin of [11, 13, 15, 17, 23]) {
  assert.equal(pins[pin - 1].net, "DGND", `pin ${pin}`)
}

if (existsSync(designUrl)) {
  const design = readFileSync(designUrl, "utf8")
  const block = design.match(
    /<!-- panel-interface-pinout:start -->([\s\S]*?)<!-- panel-interface-pinout:end -->/,
  )

  assert.ok(block, "design document must contain the generated pinout block")

  const documentedPins = [...block[1].matchAll(
    /^\|\s*(\d+)\s*\|\s*`([^`]+)`\s*\|/gm,
  )].map((match) => ({
    pin: Number(match[1]),
    net: match[2],
  }))

  assert.deepEqual(
    documentedPins,
    pins.map(({ pin, net }) => ({ pin, net })),
    "design document pinout must match the JSON contract",
  )
}

console.log("v4 panel interface contract: 24 pins valid")
