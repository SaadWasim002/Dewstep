const { withAppBuildGradle } = require("expo/config-plugins");

// Ask CMake to hash long generated object paths before Windows Ninja sees them.
module.exports = function shortPaths(config) {
  return withAppBuildGradle(config, (config) => {
    const gradle = config.modResults;
    if (!gradle.contents.includes("CMAKE_OBJECT_PATH_MAX")) {
      const anchor = "defaultConfig {";
      if (!gradle.contents.includes(anchor))
        throw Error("Could not locate Android defaultConfig");
      gradle.contents = gradle.contents.replace(
        anchor,
        anchor +
          '\n        externalNativeBuild { cmake { arguments "-DCMAKE_OBJECT_PATH_MAX=240" } }',
      );
    }
    return config;
  });
};
