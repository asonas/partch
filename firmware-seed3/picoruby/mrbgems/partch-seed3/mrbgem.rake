MRuby::Gem::Specification.new('picoruby-partch-seed3') do |spec|
  spec.license = 'MIT'
  spec.author = 'partch'
  spec.summary = 'Seed3 transactional DSP bindings for mruby/c'

  mrubyc_dir = File.expand_path(
    '../../../../lib/picoruby/mrbgems/picoruby-mrubyc/lib/mrubyc', dir)
  spec.cc.include_paths << "#{mrubyc_dir}/src"
  spec.cc.include_paths << "#{dir}/include"

  Dir.glob("#{mrubyc_dir}/src/*.c").each do |source|
    object = objfile("#{build_dir}/mrubyc/#{File.basename(source, '.c')}")
    file object => source do |task|
      spec.cc.run task.name, task.prerequisites.first
    end
    spec.objs << object
  end

  Dir.glob("#{dir}/src/**/*.c").each do |source|
    object = objfile(source.relative_path_from(dir).to_s.pathmap("#{build_dir}/%X"))
    file object => source do |task|
      spec.cc.run task.name, task.prerequisites.first
    end
    spec.objs << object
  end

end
