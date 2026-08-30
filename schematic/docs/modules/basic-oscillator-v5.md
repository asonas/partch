# Basic Oscillator v5

Basic Oscillator v5 separates the control plane from the Seed3 DSP plane. A removable XIAO RP2350 control card runs PicoRuby/R2P2, builds Graph IR, and sends it to the removable Seed3 over a 1 Mbps 8N1 UART.

## Board set

- `basic-oscillator-v5-panel-pcb.circuit.tsx`: 39 mm front panel PCB derived from v4. Its USB opening belongs only to the XIAO RP2350.
- `basic-oscillator-v5-interface-pcb.circuit.tsx`: rack power, Seed3, v4 MIDI card, panel connector, and the female XIAO-card socket.
- `basic-oscillator-v5-xiao-control-card-pcb.circuit.tsx`: removable XIAO RP2350 socket, BAT supply, UART, and test points.

v4 files and contracts remain unchanged.

## Fixed interfaces

The keyed 2x3, 2.54 mm control-card connector has two `RACK_5V` pins, two `DGND` pins, `XIAO_TX`, and `XIAO_RX`. The interface board uses a female socket; the card uses a male header. Pin 1 and the panel direction are marked on both boards.

XIAO D6/GPIO0 TX connects to Seed3 D1/USART3 RX. Seed3 D2/USART3 TX connects to XIAO D7/GPIO1 RX. Both endpoints use 3.3 V logic and share DGND.

## Power and USB

Rack 5 V is regulated to 3.6 V by `TLV75536PDBVR`, then passed through the reverse-current-blocking `LM66100DCKR` to the XIAO BAT contact. The XIAO VBUS/5V header is deliberately unconnected, so USB VBUS cannot feed the rack rail. USB insertion may reboot the XIAO, but does not power or reset the Seed3.

There is no battery and the XIAO module must not be modified. Seed3 firmware updates use the Seed3 USB connector after removing its module.

## First-build boundary

This implementation fixes the card, rack/BAT power, UART, USB opening, removable connectors, and board outlines. Analog pot filtering, AGND/V3V3A treatment, audio output refinement, and the status LED drive remain a later electrical pass after 3D placement confirms the USB opening and spacer position.

## Fabrication gate

The current files are electrical and placement prototypes, not fabrication release files. Do not order the boards until both mechanical items below are closed:

- replace the electrical 2x3 footprint with the selected physically polarized right-angle male/female connector pair and add the spacer fixing feature;
- select a spring contact whose working height matches the chosen 1x7 XIAO sockets, then replace the rear BAT/GND landing pads with that part's footprint.

The BAT/GND centers already follow Seeed's official `XIAO-RP2350-DIP` footprint in the USB-up frame. The front USB cutout must still be checked against the connector stack in 3D and moved if required.
