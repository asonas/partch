MRuby::CrossBuild.new("partch-seed3") do |conf|
  conf.toolchain "gcc"

  conf.cc.command = "arm-none-eabi-gcc"
  conf.linker.command = "arm-none-eabi-ld"
  conf.archiver.command = "arm-none-eabi-ar"
  conf.cc.host_command = "gcc"

  conf.cc.defines << "PICORB_PLATFORM_SEED3"
  conf.cc.defines << "PICORB_ALLOC_ESTALLOC=1"
  conf.cc.defines << "PICORB_ALLOC_ALIGN=8"
  conf.cc.defines << "MRB_INT64"
  conf.cc.defines << "MRB_NO_BOXING"
  conf.cc.defines << "MRB_32BIT"
  conf.cc.defines << "MRB_UTF8_STRING"
  conf.cc.defines << "NO_CLOCK_GETTIME=1"

  conf.cc.flags.flatten!
  conf.cc.flags.concat %w[
    -mcpu=cortex-m7
    -mthumb
    -mfpu=fpv5-d16
    -mfloat-abi=hard
    -fshort-enums
    -ffunction-sections
    -fdata-sections
    -fno-strict-aliasing
    -Wall
    -Wno-unused-function
  ]

  conf.picoruby alloc_align: 8
  conf.gembox "minimum"
  conf.gem core: "picoruby-require"
  conf.gem core: "picoruby-io-console"
  conf.gem core: "picoruby-machine"
  conf.gem core: "picoruby-picorubyvm"
end
