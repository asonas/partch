MRuby::Gem::Specification.new('partch-xiao') do |spec|
  spec.license = 'MIT'
  spec.author = 'partch'
  spec.summary = 'XIAO RP2040 control-plane transport for Seed3'

  spec.add_dependency 'picoruby-uart'
  spec.cc.include_paths << "#{dir}/include"
  spec.cc.include_paths << "#{MRUBY_ROOT}/mrbgems/picoruby-uart/include"
  spec.cc.include_paths << "#{MRUBY_ROOT}/mrbgems/picoruby-machine/include"
end
