// 메모리가 적은 노트북에서도 릴리즈 빌드가 멈추지 않게 Gradle 동시 작업을 줄이는 Expo 설정 플러그인.
// android/는 prebuild로 다시 생성되므로 gradle.properties를 직접 고치지 않고 여기서 넣는다.
const { withGradleProperties } = require('expo/config-plugins');

const VALUES = { 'org.gradle.parallel': 'false', 'org.gradle.workers.max': '2' };

module.exports = function withGradleMemory(config) {
  return withGradleProperties(config, (cfg) => {
    cfg.modResults = cfg.modResults.filter((p) => p.type !== 'property' || !(p.key in VALUES));
    for (const [key, value] of Object.entries(VALUES))
      cfg.modResults.push({ type: 'property', key, value });
    return cfg;
  });
};
