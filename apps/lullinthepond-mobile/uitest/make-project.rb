# Makes a small Xcode project holding only the UI tests. It stays outside ios/,
# which `expo prebuild --clean` deletes. Called by run.sh.
require 'xcodeproj'
dir = File.expand_path(__dir__)
project = Xcodeproj::Project.new("#{dir}/build/LullUITests.xcodeproj")
target = project.new_target(:ui_test_bundle, 'LullUITests', :ios, '18.0')
target.add_file_references([project.new_file("#{dir}/LullUITests.swift")])
target.build_configurations.each do |c|
  c.build_settings.merge!('PRODUCT_BUNDLE_IDENTIFIER' => 'com.famerlo.lulluitests', 'SWIFT_VERSION' => '5.0',
    'GENERATE_INFOPLIST_FILE' => 'YES', 'CODE_SIGNING_ALLOWED' => 'NO', 'TARGETED_DEVICE_FAMILY' => '1,2', 'PRODUCT_NAME' => 'LullUITests')
end
project.save
scheme = Xcodeproj::XCScheme.new
scheme.add_build_target(target); scheme.add_test_target(target)
scheme.save_as(project.path, 'LullUITests', true)
