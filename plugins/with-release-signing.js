// 릴리즈(업로드) 서명 설정을 android/app/build.gradle에 넣는 Expo 설정 플러그인.
// android/는 prebuild로 다시 생성되므로 직접 고치지 않고 여기서 주입한다.
// 키 정보는 저장소 밖 ~/.gradle/gradle.properties의 DAILYPLANNER_UPLOAD_* 값을 읽는다.
// 값이 없으면(다른 PC·CI) 기존처럼 debug 키로 서명해 빌드는 깨지지 않는다.
const { withAppBuildGradle } = require('expo/config-plugins');

const MARK = '// [with-release-signing]';

module.exports = function withReleaseSigning(config) {
  return withAppBuildGradle(config, (cfg) => {
    let src = cfg.modResults.contents;
    if (src.includes(MARK)) return cfg;

    src = src.replace(
      /signingConfigs \{\n/,
      `signingConfigs {
        ${MARK}
        if (project.hasProperty('DAILYPLANNER_UPLOAD_STORE_FILE')) {
            release {
                storeFile file(DAILYPLANNER_UPLOAD_STORE_FILE)
                storePassword DAILYPLANNER_UPLOAD_STORE_PASSWORD
                keyAlias DAILYPLANNER_UPLOAD_KEY_ALIAS
                keyPassword DAILYPLANNER_UPLOAD_KEY_PASSWORD
            }
        }
`,
    );
    // release 빌드 타입의 debug 서명을 release 서명으로 (키가 있을 때만)
    src = src.replace(
      /(release \{[^{}]*?)signingConfig signingConfigs\.debug/,
      `$1signingConfig project.hasProperty('DAILYPLANNER_UPLOAD_STORE_FILE') ? signingConfigs.release : signingConfigs.debug`,
    );
    cfg.modResults.contents = src;
    return cfg;
  });
};
