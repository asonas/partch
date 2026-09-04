# frozen_string_literal: true

require_relative "test_helper"
require "stringio"
require "partch_seed3/cli"

class CliTest < Minitest::Test
  def test_ensure_ok_reports_the_device_error_class
    cli = PartchSeed3::CLI.new(out: StringIO.new, err: StringIO.new)
    response = PartchSeed3::Response.new(
      1,
      PartchSeed3::ResponseStatus::EVALUATION_ERROR,
      "".b
    )

    error = assert_raises(PartchSeed3::DeviceResponseError) do
      cli.send(:ensure_ok!, response, "load volatile")
    end

    assert_match "evaluation_error", error.message
  end

  def test_watch_waits_for_a_stable_changed_signature_and_sends_once
    cli = PartchSeed3::CLI.new(out: StringIO.new, err: StringIO.new)
    initial = [:initial]
    changed = [:changed]

    state = [initial, 0]
    state = cli.send(:watch_state, *state, initial)
    assert_equal [initial, 0, false], state

    state = cli.send(:watch_state, *state.first(2), changed)
    assert_equal [initial, 1, false], state

    state = cli.send(:watch_state, *state.first(2), changed)
    assert_equal [changed, 0, true], state

    state = cli.send(:watch_state, *state.first(2), changed)
    assert_equal [changed, 0, false], state
  end
end
