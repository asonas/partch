# frozen_string_literal: true

require "minitest/autorun"
require "fileutils"
require "tmpdir"
require "zlib"

$LOAD_PATH.unshift File.expand_path("../lib", __dir__)
require "partch_seed3/compiler"
