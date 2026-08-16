# frozen_string_literal: true

require "partch"

# Seed3 may be absent while the USB CDC REPL remains available. The link task
# only polls nonblocking and records disconnects in Partch.last_error.
Partch.start!

if defined?(Task)
  Task.new(name: "partch-seed3-link") do
    while true
      begin
        Partch.poll
      rescue StandardError
        # Keep the REPL task alive; the next poll retries HELLO after a link
        # error and the error remains available through Partch.last_error.
      end
      sleep_ms(1)
    end
  end
end
