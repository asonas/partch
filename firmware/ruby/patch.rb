# patch.rb - Partch DSL demo
# This runs on the RP2040 via mruby/c

osc = Osc.new
osc.freq = 440
osc.play

sleep 2

osc.freq = 880
sleep 2

osc.freq = 330
sleep 2

osc.stop
