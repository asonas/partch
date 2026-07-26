import assert from "node:assert/strict"
import { existsSync, readFileSync } from "node:fs"
import { fileURLToPath } from "node:url"

const defaultUrls = {
  seed3: new URL("../../docs/datasheets/Seed3_pinout.csv", import.meta.url),
  contract: new URL(
    "../contracts/basic-oscillator-v4-panel-interface.json",
    import.meta.url,
  ),
  design: new URL(
    "../../docs/modules/basic-oscillator-v4-panel-interface.md",
    import.meta.url,
  ),
}

export function parseCsv(text) {
  const rows = []
  let row = []
  let field = ""
  let quoted = false

  for (let index = 0; index < text.length; index += 1) {
    const character = text[index]
    if (quoted) {
      if (character === '"' && text[index + 1] === '"') {
        field += '"'
        index += 1
      } else if (character === '"') {
        quoted = false
      } else {
        field += character
      }
    } else if (character === '"') {
      quoted = true
    } else if (character === ",") {
      row.push(field)
      field = ""
    } else if (character === "\n") {
      row.push(field.replace(/\r$/, ""))
      if (row.some((value) => value !== "")) rows.push(row)
      row = []
      field = ""
    } else {
      field += character
    }
  }

  assert.equal(quoted, false, "CSV contains an unterminated quoted field")
  if (field !== "" || row.length > 0) {
    row.push(field.replace(/\r$/, ""))
    rows.push(row)
  }
  return rows
}

function validateSeed3(text) {
  const [header, ...rows] = parseCsv(text)
  const columns = new Map(header.map((name, index) => [name, index]))
  const expected = [
    [18, "NC", "", "AUDIO OUT L"],
    [19, "NC", "", "AUDIO OUT R"],
    [20, "NC", "", "AGND"],
    [21, "NC", "", "+3V3A"],
    [22, "A0, D15", "PC0", "GPIO"],
    [23, "A1, D16", "PA3", "GPIO"],
    [24, "A2, D17", "PB1", "GPIO"],
    [25, "A3, D18", "PA7", "GPIO"],
    [36, "D29", "PB14", "GPIO"],
    [37, "D30", "PB15", "GPIO"],
    [38, "NC", "", "+3V3D"],
    [39, "NC", "", "VIN"],
    [40, "PG3", "", "GND"],
  ]

  for (const [pin, daisyName, stm32Name, primaryFunction] of expected) {
    const row = rows.find(
      (candidate) => candidate[columns.get("PINOUT")] === String(pin),
    )
    assert.ok(row, `Seed3 pin ${pin} is required`)
    for (const [column, value] of [
      ["DAISY PIN NAME*", daisyName],
      ["STM32 PIN NAME", stm32Name],
      ["PRIMARY FUNCTION", primaryFunction],
    ]) {
      assert.equal(
        row[columns.get(column)],
        value,
        `Seed3 pin ${pin} column ${column}`,
      )
    }
  }

  const usbFunctions = [
    [36, "USB_HS_D-"],
    [37, "USB_HS_D+"],
  ]
  for (const [pin, usbFunction] of usbFunctions) {
    const row = rows.find((candidate) => candidate[0] === String(pin))
    assert.equal(
      row[4].split("/")[0],
      usbFunction,
      `Seed3 pin ${pin} column PRIMARY FUNCTION USB polarity`,
    )
  }
}

function validatePhysicalMapping(contract) {
  const mapping = contract.physicalMapping
  assert.ok(mapping, "physicalMapping is required")
  assert.equal(mapping.coordinateSystem, "common-front-view")
  assert.equal(mapping.view, "looking-from-panel-through-tht-toward-smd")
  assert.deepEqual(mapping.datum, { logicalPin: 1, row: 1, column: 1 })
  assert.equal(mapping.pin2Direction, "right")
  assert.equal(mapping.pin3Direction, "down")
  assert.equal(mapping.matrixDirection, "board-pad-to-common-front-view")

  const expectedBoards = {
    tht: { gender: "female-socket", mountingSide: "back" },
    smd: { gender: "male-header", mountingSide: "front" },
  }
  const coordinateOwners = new Set()
  for (const [boardName, expected] of Object.entries(expectedBoards)) {
    const board = mapping.boards[boardName]
    assert.ok(board, `physicalMapping.boards.${boardName} is required`)
    assert.equal(board.gender, expected.gender)
    assert.equal(board.mountingSide, expected.mountingSide)
    assert.deepEqual(board.toCommonFrontView, [[1, 0, 0], [0, 1, 0], [0, 0, 1]])
    assert.equal(board.pads.length, 24)
    const seen = new Set()
    for (let index = 0; index < 24; index += 1) {
      const logicalPin = index + 1
      const pad = board.pads[index]
      const expectedRow = Math.floor(index / 2) + 1
      const expectedColumn = (index % 2) + 1
      assert.deepEqual(
        pad,
        { pad: logicalPin, logicalPin, row: expectedRow, column: expectedColumn },
        `${boardName.toUpperCase()} pad ${logicalPin} must preserve logical pin identity`,
      )
      const coordinate = `${pad.row},${pad.column}`
      assert.ok(!seen.has(coordinate), `${boardName} pad coordinates must be unique`)
      seen.add(coordinate)
      coordinateOwners.add(`${boardName}:${coordinate}`)
    }
  }
  assert.equal(coordinateOwners.size, 48)
  assert.deepEqual(
    mapping.mating,
    Array.from({ length: 24 }, (_, index) => ({
      logicalPin: index + 1,
      thtPad: index + 1,
      smdPad: index + 1,
    })),
  )
}

const expectedSignals = new Map([
  [2, ["POT1", "tht-to-smd", "pot1-wiper", "seed3-a0", "analog"]],
  [4, ["POT2", "tht-to-smd", "pot2-wiper", "seed3-a1", "analog"]],
  [6, ["POT3", "tht-to-smd", "pot3-wiper", "seed3-a2", "analog"]],
  [8, ["POT4", "tht-to-smd", "pot4-wiper", "seed3-a3", "analog"]],
  [10, ["V3V3A", "smd-to-tht", "seed3-3v3a", "pot-reference", "analog-power"]],
  [12, ["MIDI_IN_TIP", "tht-to-smd", "midi-in-tip", "optocoupler-input", "isolated-midi"]],
  [14, ["MIDI_IN_RING", "tht-to-smd", "midi-in-ring", "optocoupler-input", "isolated-midi"]],
  [16, ["MIDI_THRU_TIP", "smd-to-tht", "hardware-thru-driver", "midi-thru-tip", "digital-midi"]],
  [18, ["MIDI_THRU_RING", "smd-to-tht", "hardware-thru-driver", "midi-thru-ring", "digital-midi"]],
  [20, ["AUDIO_OUT_L", "smd-to-tht", "seed3-audio-out-l", "audio-out-tip", "analog-audio"]],
  [22, ["AUDIO_OUT_R", "smd-to-tht", "seed3-audio-out-r", "audio-out-ring", "analog-audio"]],
  [24, ["STATUS_LED", "smd-to-tht", "gpio-led-driver", "status-led-anode", "digital"]],
])

export function validateFiles(urls = defaultUrls) {
  assert.ok(existsSync(urls.design), "design document is required")
  const contract = JSON.parse(readFileSync(urls.contract, "utf8"))
  const pins = contract.pins
  validateSeed3(readFileSync(urls.seed3, "utf8"))

  assert.equal(contract.connector, "2x12-2.54mm")
  assert.equal(contract.orientation, "odd-ground-even-signal")
  assert.equal(pins.length, 24)
  assert.deepEqual(
    pins.map(({ pin }) => pin),
    Array.from({ length: 24 }, (_, index) => index + 1),
  )
  validatePhysicalMapping(contract)

  for (const [pinNumber, expected] of expectedSignals) {
    const pin = pins[pinNumber - 1]
    assert.deepEqual(
      [pin.net, pin.direction, pin.source, pin.sink, pin.domain],
      expected,
      `pin ${pinNumber} signal contract`,
    )
  }
  for (let pinNumber = 1; pinNumber <= 24; pinNumber += 2) {
    const ground = pins[pinNumber - 1]
    const signal = pins[pinNumber]
    const expectedGround = [1, 3, 5, 7, 9, 19, 21].includes(pinNumber)
      ? "AGND"
      : "DGND"
    assert.equal(ground.net, expectedGround, `pin ${pinNumber}`)
    assert.equal(ground.direction, "reference")
    assert.equal(ground.source, "shared-reference")
    assert.equal(ground.sink, "paired-signal-return")
    assert.ok(["analog", "digital"].includes(ground.domain))
    assert.equal(signal.pairedWith, pinNumber)
    assert.equal(ground.pairedWith, pinNumber + 1)
  }

  const design = readFileSync(urls.design, "utf8")
  const block = design.match(
    /<!-- panel-interface-pinout:start -->([\s\S]*?)<!-- panel-interface-pinout:end -->/,
  )
  assert.ok(block, "design document must contain the generated pinout block")
  const documentedPins = [...block[1].matchAll(
    /^\|\s*(\d+)\s*\|\s*`([^`]+)`\s*\|/gm,
  )].map((match) => ({ pin: Number(match[1]), net: match[2] }))
  assert.deepEqual(
    documentedPins,
    pins.map(({ pin, net }) => ({ pin, net })),
    "design document pinout must match the JSON contract",
  )
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  validateFiles()
  console.log("v4 panel interface contract: 24 logical and physical pins valid")
}
