MRuby::Gem::Specification.new('partch-xiao') do |spec|
  spec.license = 'MIT'
  spec.author = 'partch'
  spec.summary = 'XIAO RP2040 control-plane transport for Seed3'

  spec.rbfiles = [
    File.join(dir, 'mrblib/partch/graph_ir.rb'),
    File.join(dir, 'mrblib/partch/graph.rb'),
    File.join(dir, 'mrblib/partch/demo.rb'),
    File.join(dir, 'mrblib/partch/link.rb'),
    File.join(dir, 'mrblib/partch.rb')
  ]

  spec.add_dependency 'picoruby-uart'
  spec.cc.include_paths << "#{dir}/include"
  spec.cc.include_paths << "#{MRUBY_ROOT}/mrbgems/picoruby-uart/include"
  spec.cc.include_paths << "#{MRUBY_ROOT}/mrbgems/picoruby-machine/include"

  if ENV['PARTCH_XIAO_UART_BAUDRATE']
    baudrate = Integer(ENV.fetch('PARTCH_XIAO_UART_BAUDRATE'), 10)
    spec.cc.defines << "PARTCH_XIAO_UART_BAUDRATE=#{baudrate}u"
  end
end
