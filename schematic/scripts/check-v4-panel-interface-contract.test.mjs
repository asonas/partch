import assert from "node:assert/strict"
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import test from "node:test"
import {
  parseCsv,
  validateFiles,
} from "./check-v4-panel-interface-contract.mjs"

const fixtureUrls = {
  contract: new URL(
    "../contracts/basic-oscillator-v4-panel-interface.json",
    import.meta.url,
  ),
  design: new URL(
    "../../docs/modules/basic-oscillator-v4-panel-interface.md",
    import.meta.url,
  ),
  seed3: new URL("../../docs/datasheets/Seed3_pinout.csv", import.meta.url),
}

function temporaryFile(name, content) {
  const directory = mkdtempSync(join(tmpdir(), "v4-panel-interface-"))
  const path = join(directory, name)
  writeFileSync(path, content)
  return path
}

test("parseCsv preserves quoted commas", () => {
  assert.deepEqual(parseCsv('22,"A0, D15",PC0\r\n'), [
    ["22", "A0, D15", "PC0"],
  ])
})

test("rejects swapped USB polarity even when both function names remain present", () => {
  const seed3 = readFileSync(fixtureUrls.seed3, "utf8")
    .replace("36,D29,PB14,GPIO,USB_HS_D-", "36,D29,PB14,GPIO,USB_HS_D+")
    .replace("37,D30,PB15,GPIO,USB_HS_D+", "37,D30,PB15,GPIO,USB_HS_D-")

  assert.throws(
    () => validateFiles({ ...fixtureUrls, seed3: temporaryFile("seed3.csv", seed3) }),
    /Seed3 pin 36 column PRIMARY FUNCTION/,
  )
})

test("rejects a missing physical mapping", () => {
  const contract = JSON.parse(readFileSync(fixtureUrls.contract, "utf8"))
  delete contract.physicalMapping

  assert.throws(
    () => validateFiles({
      ...fixtureUrls,
      contract: temporaryFile("contract.json", JSON.stringify(contract)),
    }),
    /physicalMapping/,
  )
})

test("rejects a mirrored SMD mating coordinate", () => {
  const contract = JSON.parse(readFileSync(fixtureUrls.contract, "utf8"))
  contract.physicalMapping.boards.smd.pads[0].column = 2

  assert.throws(
    () => validateFiles({
      ...fixtureUrls,
      contract: temporaryFile("contract.json", JSON.stringify(contract)),
    }),
    /SMD pad 1.*logical pin identity/,
  )
})

test("rejects a missing design document", () => {
  assert.throws(
    () => validateFiles({ ...fixtureUrls, design: "/does/not/exist.md" }),
    /design document is required/,
  )
})
