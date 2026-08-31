# Partch v1.1 Ruby control demo.
# VR1: 220-660 Hz, VR2: 2-8x harmonic ratio,
# VR3: 0-40% harmonic mix, VR4: 5-35% output level.

osc = Osc.new
osc.play

while true
  osc.freq = 220 + Pot.read(0) * 440 / 4095.0
  osc.harmonic_ratio = 2 + Pot.read(1) * 6 / 4095
  osc.harmonic_mix = Pot.read(2) * 0.40 / 4095.0
  osc.level = 0.05 + Pot.read(3) * 0.30 / 4095.0
  sleep_ms 50
end
