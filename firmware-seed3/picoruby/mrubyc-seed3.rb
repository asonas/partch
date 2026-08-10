MRuby::CrossBuild.new('partch-seed3-mrubyc') do |conf|
  conf.toolchain('gcc')

  conf.cc.command = 'arm-none-eabi-gcc'
  conf.linker.command = 'arm-none-eabi-ld'
  conf.archiver.command = 'arm-none-eabi-ar'
  conf.cc.host_command = 'gcc'

  conf.cc.flags.flatten!
  conf.cc.flags += %w[
    -mcpu=cortex-m7
    -mthumb
    -mfpu=fpv5-d16
    -mfloat-abi=hard
    -fshort-enums
    -ffunction-sections
    -fdata-sections
    -fno-strict-aliasing
  ]
  conf.cc.defines << 'PICORB_PLATFORM_SEED3'
  conf.cc.defines << 'PICORB_INT64'
  conf.cc.defines << 'MRBC_NO_TIMER'
  conf.cc.include_paths << File.expand_path('mrbgems/partch-seed3/include', __dir__)

  conf.femtoruby(alloc_libc: false, alloc_estalloc: false)
  conf.gem gemdir: File.expand_path('mrbgems/partch-seed3', __dir__)
end
