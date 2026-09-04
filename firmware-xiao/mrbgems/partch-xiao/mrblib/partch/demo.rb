# frozen_string_literal: true

module Partch
  module Demo
    class << self
      def sine
        Partch.graph do
          osc = oscillator(:sine, frequency_hz: 220.0, level: 0.18)
          output(osc)
        end
      end

      def detune
        Partch.graph do
          osc1 = oscillator(:sine, frequency_hz: 220.0, level: 0.12)
          osc2 = oscillator(:sine, frequency_hz: 221.5, level: 0.12)
          output(mixer(osc1, osc2))
        end
      end

      def electro
        Partch.graph do
          osc1 = oscillator(:saw, frequency_hz: 110.0, level: 0.10)
          osc2 = oscillator(:saw, frequency_hz: 110.7, level: 0.10)
          sub = oscillator(:square, frequency_hz: 55.0, level: 0.04)
          mixed = mixer(osc1, osc2, sub)
          filtered = lowpass(mixed, cutoff_hz: 1200.0)
          output(gain(filtered, level: 0.6))
        end
      end
    end
  end
end
