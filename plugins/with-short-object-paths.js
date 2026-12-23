const { withAppBuildGradle } = require('expo/config-plugins');

// Windows limits paths to 260 characters. CMake hashes object names that pass this limit, but only
// when the limit leaves room after the build folder itself (up to 167 characters in this project).
const argument = 'externalNativeBuild { cmake { arguments "-DCMAKE_OBJECT_PATH_MAX=245" } }';

module.exports = function withShortObjectPaths(config) {
  return withAppBuildGradle(config, (gradle) => {
    if (!gradle.modResults.contents.includes(argument)) {
      const updated = gradle.modResults.contents.replace(/defaultConfig \{\r?\n/, (match) => `${match}        ${argument}\n`);
      if (updated === gradle.modResults.contents) throw new Error('defaultConfig block not found in app/build.gradle');
      gradle.modResults.contents = updated;
    }
    return gradle;
  });
};
