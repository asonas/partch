import { mkdir, writeFile } from "node:fs/promises"
import { cloneElement, isValidElement } from "react"
import { Circuit } from "tscircuit"
import PanelBoard from "../basic-oscillator-v5-panel-pcb.circuit"
import InterfaceBoard from "../basic-oscillator-v5-interface-pcb.circuit"

const target = process.argv[2]
if (target !== "panel" && target !== "interface") {
  throw new Error("Usage: bun scripts/check-v5-routing.ts panel|interface")
}

const timeout = setTimeout(() => {
  console.error(`${target}: routing did not settle within 180 seconds`)
  process.exit(1)
}, 180_000)

try {
  const board = target === "panel" ? PanelBoard() : InterfaceBoard()
  if (!isValidElement<{ routingDisabled?: boolean }>(board)) {
    throw new Error("Board did not return a React element")
  }
  const circuit = new Circuit({ platform: { partsEngineDisabled: true } })
  circuit.add(cloneElement(board, { routingDisabled: false }))
  await circuit.renderUntilSettled()
  const json = circuit.getCircuitJson()
  const errors = json.filter((element) => element.type.endsWith("_error"))
  const traces = json.filter((element) => element.type === "pcb_trace")
  const output = `dist/v5-routing-${target}`
  await mkdir(output, { recursive: true })
  await writeFile(`${output}/circuit.json`, JSON.stringify(json, null, 2))
  await writeFile(`${output}/errors.json`, JSON.stringify(errors, null, 2))
  console.log(JSON.stringify({ target, pcbTraces: traces.length, errors: errors.length, output }))
  if (traces.length === 0 || errors.length > 0) process.exitCode = 1
} finally {
  clearTimeout(timeout)
}
